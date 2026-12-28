package com.studio;

import com.sun.net.httpserver.Headers;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;
import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Properties;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Lightweight Java 21 REST API, Gmail SMTP notifier, and static asset server
 * for Omkar Mede's Portfolio & Freelance Studio.
 */
public class PortfolioServer {

    private static final int DEFAULT_PORT = 8080;
    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");
    private static final Pattern JSON_STRING_PAIR =
            Pattern.compile("\"([a-zA-Z0-9_]+)\"\\s*:\\s*\"((?:\\\\.|[^\"\\\\])*)\"");
    private static final Pattern INQ_ID_PATTERN = Pattern.compile("\"INQ-(\\d+)\"");

    private static final Path DATA_DIR = Paths.get("backend", "data").toAbsolutePath().normalize();
    private static final Path INQUIRIES_FILE = DATA_DIR.resolve("inquiries.json");
    private static final Path SMTP_CONFIG_FILE = Paths.get("backend", "smtp.properties").toAbsolutePath().normalize();
    private static final Path DIST_DIR = Paths.get("frontend", "dist").toAbsolutePath().normalize();

    private static final AtomicInteger INQUIRY_SEQ = new AtomicInteger(1000);
    private static final Object FILE_LOCK = new Object();
    private static final Object SOCIALS_CACHE_LOCK = new Object();
    private static final long SOCIALS_CACHE_TTL_MS = 15L * 60L * 1000L;
    private static volatile String cachedSocialsJson = null;
    private static volatile long cachedSocialsAt = 0L;

    private static final HttpClient HTTP_CLIENT = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(6))
            .followRedirects(HttpClient.Redirect.NORMAL)
            .build();

    private static final Pattern OG_TITLE_PATTERN =
            Pattern.compile("property=\"og:title\"\\s+content=\"([^\"]*)\"", Pattern.CASE_INSENSITIVE);
    private static final Pattern OG_DESC_PATTERN =
            Pattern.compile("property=\"og:description\"\\s+content=\"([^\"]*)\"", Pattern.CASE_INSENSITIVE);
    private static final Pattern OG_IMAGE_PATTERN =
            Pattern.compile("property=\"og:image\"\\s+content=\"([^\"]*)\"", Pattern.CASE_INSENSITIVE);
    private static final Pattern IG_STATS_PATTERN =
            Pattern.compile("([\\d.,]+[KMB]?)\\s+Followers?,\\s+([\\d.,]+[KMB]?)\\s+Following,\\s+([\\d.,]+[KMB]?)\\s+Posts?", Pattern.CASE_INSENSITIVE);
    private static final Pattern IG_SHORTCODE_PATTERN =
            Pattern.compile("shortcode[\"'\\\\\\s:]+([A-Za-z0-9_-]{8,14})");
    private static final Pattern IG_EMBED_IMG_PATTERN =
            Pattern.compile("class=\"EmbeddedMediaImage\"[^>]*src=\"([^\"]+)\"");
    private static final Pattern YT_STATS_PATTERN =
            Pattern.compile("\"accessibilityLabel\":\"([^\"]*subscribers?,\\s*[^\"]*videos?)\"", Pattern.CASE_INSENSITIVE);
    private static final Pattern YT_STATS_NUM_PATTERN =
            Pattern.compile("([\\d.,]+[KMB]?)\\s+subscribers?,\\s*([\\d.,]+[KMB]?)\\s+videos?", Pattern.CASE_INSENSITIVE);
    private static final Pattern YT_VIDEO_ID_PATTERN =
            Pattern.compile("\"videoId\":\"([a-zA-Z0-9_-]{11})\"");
    private static final Pattern GH_NUM_FIELD =
            Pattern.compile("\"(public_repos|followers|following)\"\\s*:\\s*(\\d+)");
    private static final Pattern GH_AVATAR_PATTERN =
            Pattern.compile("\"avatar_url\"\\s*:\\s*\"([^\"]+)\"");
    private static final Pattern HTML_ENTITY_HEX = Pattern.compile("&#x([0-9a-fA-F]+);");
    private static final Pattern HTML_ENTITY_DEC = Pattern.compile("&#(\\d+);");

    private static final Map<String, String> MIME_TYPES = Map.ofEntries(
            Map.entry(".html", "text/html; charset=utf-8"),
            Map.entry(".js", "application/javascript; charset=utf-8"),
            Map.entry(".css", "text/css; charset=utf-8"),
            Map.entry(".json", "application/json; charset=utf-8"),
            Map.entry(".svg", "image/svg+xml"),
            Map.entry(".png", "image/png"),
            Map.entry(".jpg", "image/jpeg"),
            Map.entry(".webp", "image/webp"),
            Map.entry(".ico", "image/x-icon"),
            Map.entry(".pdf", "application/pdf")
    );

    public static void main(String[] args) throws IOException {
        int port = Integer.parseInt(System.getProperty("studio.port", String.valueOf(DEFAULT_PORT)));
        Files.createDirectories(DATA_DIR);
        if (!Files.exists(INQUIRIES_FILE)) {
            Files.writeString(INQUIRIES_FILE, "[]\n", StandardCharsets.UTF_8);
        }
        seedInquirySequence();

        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);
        server.createContext("/api/health", PortfolioServer::handleHealth);
        server.createContext("/api/portfolio", PortfolioServer::handlePortfolio);
        server.createContext("/api/socials", PortfolioServer::handleSocials);
        server.createContext("/api/contact", PortfolioServer::handleContact);
        server.createContext("/api/inquiries", PortfolioServer::handleInquiries);
        server.createContext("/", PortfolioServer::handleStatic);
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        server.start();

        System.out.println("Portfolio Studio Java 21 Server listening on http://localhost:" + port);
        System.out.println("Inquiries stored in: " + INQUIRIES_FILE);
        SmtpSettings smtp = loadSmtpSettings();
        if (smtp.isConfigured()) {
            System.out.println("Gmail SMTP alerts enabled -> " + smtp.notifyTo);
        } else {
            System.out.println("Gmail SMTP not configured yet (set smtp.pass in " + SMTP_CONFIG_FILE + " for live emails).");
        }
    }

    private static void seedInquirySequence() throws IOException {
        String existing = Files.readString(INQUIRIES_FILE, StandardCharsets.UTF_8);
        Matcher m = INQ_ID_PATTERN.matcher(existing);
        int maxId = 1000;
        while (m.find()) {
            int val = Integer.parseInt(m.group(1));
            if (val > maxId) maxId = val;
        }
        INQUIRY_SEQ.set(maxId);
    }

    private static void handleHealth(HttpExchange exchange) throws IOException {
        if (handleCorsPreflight(exchange)) return;
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, "{\"ok\":false,\"error\":\"Method not allowed\"}");
            return;
        }
        SmtpSettings smtp = loadSmtpSettings();
        String body = "{\"ok\":true,\"service\":\"portfolio-studio-java-api\",\"javaVersion\":\""
                + escapeJson(System.getProperty("java.version"))
                + "\",\"emailConfigured\":" + smtp.isConfigured()
                + ",\"timestamp\":\"" + Instant.now() + "\"}";
        sendJson(exchange, 200, body);
    }

    private static void handlePortfolio(HttpExchange exchange) throws IOException {
        if (handleCorsPreflight(exchange)) return;
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, "{\"ok\":false,\"error\":\"Method not allowed\"}");
            return;
        }

        Path customPortfolio = DATA_DIR.resolve("portfolio.json");
        if (Files.exists(customPortfolio)) {
            String json = Files.readString(customPortfolio, StandardCharsets.UTF_8);
            sendJson(exchange, 200, json);
            return;
        }

        String defaultPayload = """
                {
                  "profile": {
                    "brandWordmark": "Omkar",
                    "brandFull": "Omkar Mede",
                    "fullName": "Omkar Mede",
                    "availability": "Available for freelance & full-time roles",
                    "email": "omkarmedhe50@gmail.com",
                    "phone": "+91 9168505043",
                    "location": "Pune, Maharashtra, India"
                  },
                  "projects": []
                }
                """;
        sendJson(exchange, 200, defaultPayload);
    }

    private static void handleSocials(HttpExchange exchange) throws IOException {
        if (handleCorsPreflight(exchange)) return;
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, "{\"ok\":false,\"error\":\"Method not allowed\"}");
            return;
        }

        String query = exchange.getRequestURI().getQuery();
        boolean forceRefresh = query != null && (query.contains("refresh=1") || query.contains("refresh=true"));
        long now = System.currentTimeMillis();

        if (!forceRefresh && cachedSocialsJson != null && (now - cachedSocialsAt) < SOCIALS_CACHE_TTL_MS) {
            exchange.getResponseHeaders().set("Cache-Control", "public, max-age=300");
            sendJson(exchange, 200, cachedSocialsJson);
            return;
        }

        try (var exec = Executors.newVirtualThreadPerTaskExecutor()) {
            CompletableFuture<String> medeologyF = CompletableFuture.supplyAsync(() -> fetchInstagramAccountJson("medeology_"), exec);
            CompletableFuture<String> personalF = CompletableFuture.supplyAsync(() -> fetchInstagramAccountJson("omkar.mede"), exec);
            CompletableFuture<String> youtubeF = CompletableFuture.supplyAsync(() -> fetchYouTubeAccountJson("omkarmede"), exec);
            CompletableFuture<String> githubF = CompletableFuture.supplyAsync(() -> fetchGitHubAccountJson("omkxrrr"), exec);

            Map<String, String> entries = new LinkedHashMap<>();
            String medeology = medeologyF.join();
            String personal = personalF.join();
            String youtube = youtubeF.join();
            String github = githubF.join();
            if (medeology != null) entries.put("medeology", medeology);
            if (personal != null) entries.put("instagram-personal", personal);
            if (youtube != null) entries.put("youtube", youtube);
            if (github != null) entries.put("github", github);

            StringBuilder accountsJson = new StringBuilder("{");
            boolean first = true;
            for (var e : entries.entrySet()) {
                if (!first) accountsJson.append(",");
                first = false;
                accountsJson.append("\"").append(e.getKey()).append("\":").append(e.getValue());
            }
            accountsJson.append("}");

            String payload = "{\"ok\":true,\"updatedAt\":\"" + Instant.now() + "\",\"accounts\":" + accountsJson + "}";
            if (!entries.isEmpty()) {
                synchronized (SOCIALS_CACHE_LOCK) {
                    cachedSocialsJson = payload;
                    cachedSocialsAt = now;
                }
            }
            exchange.getResponseHeaders().set("Cache-Control", forceRefresh ? "no-store" : "public, max-age=300");
            sendJson(exchange, 200, payload);
        }
    }

    private static String fetchRemoteText(String url) {
        try {
            HttpRequest req = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(10))
                    .header("User-Agent", "Mozilla/5.0 (compatible; PortfolioStudioBot/1.0)")
                    .header("Accept", "text/html,application/json;q=0.9,*/*;q=0.8")
                    .GET()
                    .build();
            HttpResponse<String> resp = HTTP_CLIENT.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            return resp.statusCode() >= 200 && resp.statusCode() < 300 ? resp.body() : null;
        } catch (Exception ignored) {
            return null;
        }
    }

    private static String fetchInstagramAccountJson(String username) {
        String html = fetchRemoteText("https://www.instagram.com/" + username + "/");
        if (html == null) return null;

        String ogTitle = decodeHtmlEntities(firstGroup(OG_TITLE_PATTERN, html));
        String ogDesc = decodeHtmlEntities(firstGroup(OG_DESC_PATTERN, html));
        String ogImg = decodeHtmlEntities(firstGroup(OG_IMAGE_PATTERN, html)).trim();
        Matcher m = IG_STATS_PATTERN.matcher(ogDesc);
        if (!m.find()) return null;

        String followers = m.group(1);
        String following = m.group(2);
        String posts = m.group(3);
        String displayName = ogTitle.replaceFirst("\\s*\\(@[^)]+\\).*$", "").trim();

        // Fetch latest 3 public posts from Instagram's official embed pages
        List<String> shortcodes = fetchInstagramLatestShortcodes(username, 3);
        List<String> previewObjs = new ArrayList<>();
        if (!shortcodes.isEmpty()) {
            try (var exec = Executors.newVirtualThreadPerTaskExecutor()) {
                List<CompletableFuture<String>> futures = new ArrayList<>();
                for (String sc : shortcodes) {
                    futures.add(CompletableFuture.supplyAsync(() -> fetchInstagramPostThumb(sc), exec));
                }
                for (int i = 0; i < shortcodes.size(); i++) {
                    String imgUrl = futures.get(i).join();
                    if (imgUrl != null && !imgUrl.isEmpty()) {
                        previewObjs.add("{\"src\":\"" + escapeJson(imgUrl) + "\",\"alt\":\"Recent Instagram post " + escapeJson(shortcodes.get(i)) + "\"}");
                    }
                }
            }
        }

        StringBuilder sb = new StringBuilder("{");
        if (!displayName.isEmpty()) {
            sb.append("\"displayName\":\"").append(escapeJson(displayName)).append("\",");
        }
        if (!ogImg.isEmpty()) {
            sb.append("\"avatarUrl\":\"").append(escapeJson(ogImg)).append("\",");
        }
        sb.append("\"stats\":[")
                .append("{\"value\":\"").append(escapeJson(posts)).append("\",\"label\":\"posts\"},")
                .append("{\"value\":\"").append(escapeJson(followers)).append("\",\"label\":\"followers\"},")
                .append("{\"value\":\"").append(escapeJson(following)).append("\",\"label\":\"following\"}")
                .append("]");
        if (!previewObjs.isEmpty()) {
            sb.append(",\"previews\":[").append(String.join(",", previewObjs)).append("]");
        }
        sb.append("}");
        return sb.toString();
    }

    private static List<String> fetchInstagramLatestShortcodes(String username, int limit) {
        String embedHtml = fetchRemoteText("https://www.instagram.com/" + username + "/embed/");
        List<String> codes = new ArrayList<>();
        if (embedHtml == null) return codes;
        Matcher m = IG_SHORTCODE_PATTERN.matcher(embedHtml);
        while (m.find() && codes.size() < limit) {
            String sc = m.group(1);
            if (!codes.contains(sc)) codes.add(sc);
        }
        return codes;
    }

    private static String fetchInstagramPostThumb(String shortcode) {
        String postHtml = fetchRemoteText("https://www.instagram.com/p/" + shortcode + "/embed/");
        if (postHtml == null) return null;
        String raw = firstGroup(IG_EMBED_IMG_PATTERN, postHtml);
        if (raw.isEmpty()) return null;
        return decodeHtmlEntities(raw).trim();
    }

    private static String fetchYouTubeAccountJson(String handle) {
        String html = fetchRemoteText("https://www.youtube.com/@" + handle + "/videos");
        if (html == null) return null;

        String displayName = decodeHtmlEntities(firstGroup(OG_TITLE_PATTERN, html)).trim();
        String avatar = decodeHtmlEntities(firstGroup(OG_IMAGE_PATTERN, html)).trim();
        String statsLabel = firstGroup(YT_STATS_PATTERN, html);
        Matcher sm = YT_STATS_NUM_PATTERN.matcher(statsLabel);

        List<String> videoIds = new ArrayList<>();
        Matcher vm = YT_VIDEO_ID_PATTERN.matcher(html);
        while (vm.find() && videoIds.size() < 3) {
            String vid = vm.group(1);
            if (!videoIds.contains(vid)) videoIds.add(vid);
        }

        List<String> parts = new ArrayList<>();
        if (!displayName.isEmpty()) {
            parts.add("\"displayName\":\"" + escapeJson(displayName) + "\"");
        }
        if (!avatar.isEmpty()) {
            parts.add("\"avatarUrl\":\"" + escapeJson(avatar) + "\"");
        }
        if (sm.find()) {
            String subs = sm.group(1);
            String vids = sm.group(2);
            parts.add("\"stats\":[{\"value\":\"" + escapeJson(vids) + "\",\"label\":\"videos\"},{\"value\":\"" + escapeJson(subs) + "\",\"label\":\"subscribers\"}]");
        }
        if (!videoIds.isEmpty()) {
            StringBuilder previews = new StringBuilder("\"previews\":[");
            for (int i = 0; i < videoIds.size(); i++) {
                if (i > 0) previews.append(",");
                String id = videoIds.get(i);
                previews.append("{\"src\":\"https://i.ytimg.com/vi/").append(id)
                        .append("/mqdefault.jpg\",\"fallbackSrc\":\"https://i.ytimg.com/vi/").append(id)
                        .append("/hqdefault.jpg\",\"objectPosition\":\"center center\",\"alt\":\"Latest YouTube video ").append(id).append("\"}");
            }
            previews.append("]");
            parts.add(previews.toString());
        }
        return parts.isEmpty() ? null : "{" + String.join(",", parts) + "}";
    }

    private static String fetchGitHubAccountJson(String username) {
        String userBody = fetchRemoteText("https://api.github.com/users/" + username);
        String reposBody = fetchRemoteText("https://api.github.com/users/" + username + "/repos?per_page=100&sort=pushed");
        if (userBody == null && reposBody == null) return null;

        Map<String, String> nums = new LinkedHashMap<>();
        if (userBody != null) {
            Matcher nm = GH_NUM_FIELD.matcher(userBody);
            while (nm.find()) {
                nums.put(nm.group(1), nm.group(2));
            }
        }
        String avatar = userBody != null ? firstGroup(GH_AVATAR_PATTERN, userBody) : "";

        int repoCount = Integer.parseInt(nums.getOrDefault("public_repos", "0"));
        int totalStars = 0;
        List<String> languages = new ArrayList<>();
        List<String> repoTiles = new ArrayList<>();

        if (reposBody != null) {
            String[] chunks = reposBody.split("\\{\\s*\"id\"\\s*:");
            int parsedCount = 0;
            for (int i = 1; i < chunks.length; i++) {
                String chunk = chunks[i];
                if (!chunk.contains("\"full_name\"")) continue;
                parsedCount++;
                String name = firstGroup(Pattern.compile("\"name\"\\s*:\\s*\"([^\"]+)\""), chunk);
                String lang = firstGroup(Pattern.compile("\"language\"\\s*:\\s*\"([^\"]+)\""), chunk);
                String starsStr = firstGroup(Pattern.compile("\"stargazers_count\"\\s*:\\s*(\\d+)"), chunk);
                int stars = starsStr.isEmpty() ? 0 : Integer.parseInt(starsStr);
                totalStars += stars;
                if (!lang.isEmpty() && !languages.contains(lang)) {
                    languages.add(lang);
                }
                if (repoTiles.size() < 3 && !name.isEmpty()) {
                    repoTiles.add("{\"type\":\"repo\",\"name\":\"" + escapeJson(name)
                            + "\",\"language\":\"" + escapeJson(lang.isEmpty() ? "Code" : lang)
                            + "\",\"stars\":" + stars + "}");
                }
            }
            if (repoCount == 0 && parsedCount > 0) repoCount = parsedCount;
        }
        if (repoCount == 0) return null;

        StringBuilder sb = new StringBuilder("{");
        if (!avatar.isEmpty()) {
            sb.append("\"avatarUrl\":\"").append(escapeJson(avatar)).append("\",");
        }
        sb.append("\"stats\":[")
                .append("{\"value\":\"").append(repoCount).append("\",\"label\":\"repos\"},")
                .append("{\"value\":\"").append(totalStars).append("\",\"label\":\"stars\"},")
                .append("{\"value\":\"").append(languages.size()).append("\",\"label\":\"languages\"}")
                .append("]");
        if (!repoTiles.isEmpty()) {
            sb.append(",\"previews\":[").append(String.join(",", repoTiles)).append("]");
        }
        sb.append("}");
        return sb.toString();
    }

    private static String firstGroup(Pattern pattern, String input) {
        if (input == null || input.isEmpty()) return "";
        Matcher m = pattern.matcher(input);
        return m.find() ? m.group(1) : "";
    }

    private static String decodeHtmlEntities(String input) {
        if (input == null || input.isEmpty()) return "";
        String s = input
                .replace("&amp;", "&")
                .replace("&quot;", "\"")
                .replace("&#39;", "'")
                .replace("&#064;", "@");
        Matcher hm = HTML_ENTITY_HEX.matcher(s);
        StringBuilder hb = new StringBuilder();
        while (hm.find()) {
            int cp = Integer.parseInt(hm.group(1), 16);
            hm.appendReplacement(hb, Matcher.quoteReplacement(new String(Character.toChars(cp))));
        }
        hm.appendTail(hb);
        Matcher dm = HTML_ENTITY_DEC.matcher(hb.toString());
        StringBuilder db = new StringBuilder();
        while (dm.find()) {
            int cp = Integer.parseInt(dm.group(1), 10);
            dm.appendReplacement(db, Matcher.quoteReplacement(new String(Character.toChars(cp))));
        }
        dm.appendTail(db);
        return db.toString();
    }

    private static void handleContact(HttpExchange exchange) throws IOException {
        if (handleCorsPreflight(exchange)) return;
        if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, "{\"ok\":false,\"error\":\"Method not allowed\"}");
            return;
        }

        String rawBody = readRequestBody(exchange.getRequestBody(), 32_768);
        Map<String, String> fields = parseFlatJson(rawBody);

        String name = fields.getOrDefault("name", "").trim();
        String email = fields.getOrDefault("email", "").trim();
        String service = fields.getOrDefault("service", "General").trim();
        String budget = fields.getOrDefault("budget", "Not specified").trim();
        String message = fields.getOrDefault("message", "").trim();

        if (name.length() < 2) {
            sendJson(exchange, 400, "{\"ok\":false,\"error\":\"Please enter your full name (at least 2 characters).\"}");
            return;
        }
        if (!EMAIL_PATTERN.matcher(email).matches()) {
            sendJson(exchange, 400, "{\"ok\":false,\"error\":\"Please enter a valid email address.\"}");
            return;
        }
        if (message.length() < 15) {
            sendJson(exchange, 400, "{\"ok\":false,\"error\":\"Please enter a brief project description (at least 15 characters).\"}");
            return;
        }

        String inquiryId = "INQ-" + INQUIRY_SEQ.incrementAndGet();
        String timestamp = Instant.now().toString();
        String recordJson = String.format(
                "  {\"id\":\"%s\",\"name\":\"%s\",\"email\":\"%s\",\"service\":\"%s\",\"budget\":\"%s\",\"message\":\"%s\",\"createdAt\":\"%s\"}",
                escapeJson(inquiryId),
                escapeJson(name),
                escapeJson(email),
                escapeJson(service),
                escapeJson(budget),
                escapeJson(message),
                escapeJson(timestamp)
        );

        appendInquiryRecord(recordJson);

        boolean emailSent = false;
        String emailNote = "Saved locally in inquiries.json (add Gmail App Password in backend/smtp.properties to receive live emails).";
        SmtpSettings smtp = loadSmtpSettings();
        if (smtp.isConfigured()) {
            try {
                sendGmailSsl(smtp, inquiryId, name, email, service, budget, message, timestamp);
                emailSent = true;
                emailNote = "Email notification sent to " + smtp.notifyTo + ".";
            } catch (Exception ex) {
                System.err.println("SMTP send failed for " + inquiryId + ": " + ex.getMessage());
                emailNote = "Saved locally, but Gmail SMTP failed: " + ex.getMessage();
            }
        }

        String responseJson = String.format(
                "{\"ok\":true,\"id\":\"%s\",\"emailSent\":%s,\"timestamp\":\"%s\",\"message\":\"%s\"}",
                escapeJson(inquiryId),
                emailSent ? "true" : "false",
                escapeJson(timestamp),
                escapeJson(emailNote)
        );
        sendJson(exchange, 201, responseJson);
    }

    private static void handleInquiries(HttpExchange exchange) throws IOException {
        if (handleCorsPreflight(exchange)) return;
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, "{\"ok\":false,\"error\":\"Method not allowed\"}");
            return;
        }
        synchronized (FILE_LOCK) {
            String json = Files.readString(INQUIRIES_FILE, StandardCharsets.UTF_8);
            sendJson(exchange, 200, json);
        }
    }

    private static void handleStatic(HttpExchange exchange) throws IOException {
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod()) && !"HEAD".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendText(exchange, 405, "Method Not Allowed");
            return;
        }

        if (!Files.exists(DIST_DIR)) {
            sendText(exchange, 200,
                    "Java API is running. Build the React frontend with 'npm run build' inside frontend/ to serve static assets here.");
            return;
        }

        String requestPath = exchange.getRequestURI().getPath();
        if (requestPath == null || "/".equals(requestPath)) {
            requestPath = "/index.html";
        }

        String cleanRelative = requestPath.startsWith("/") ? requestPath.substring(1) : requestPath;
        Path target = DIST_DIR.resolve(cleanRelative).normalize();

        if (!target.startsWith(DIST_DIR) || !Files.exists(target) || Files.isDirectory(target)) {
            target = DIST_DIR.resolve("index.html");
        }

        byte[] content = Files.readAllBytes(target);
        String contentType = detectContentType(target.getFileName().toString());
        exchange.getResponseHeaders().set("Content-Type", contentType);
        exchange.sendResponseHeaders(200, "HEAD".equalsIgnoreCase(exchange.getRequestMethod()) ? -1 : content.length);
        if (!"HEAD".equalsIgnoreCase(exchange.getRequestMethod())) {
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(content);
            }
        }
        exchange.close();
    }

    /**
     * Zero-dependency Gmail SMTP over SSL (port 465) using JDK 21 SSLSocket.
     */
    private static void sendGmailSsl(
            SmtpSettings smtp,
            String inquiryId,
            String senderName,
            String senderEmail,
            String service,
            String budget,
            String message,
            String timestamp
    ) throws IOException {
        SSLSocketFactory factory = (SSLSocketFactory) SSLSocketFactory.getDefault();
        try (SSLSocket socket = (SSLSocket) factory.createSocket("smtp.gmail.com", 465)) {
            socket.setSoTimeout(10_000);
            BufferedReader in = new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8));
            BufferedWriter out = new BufferedWriter(new OutputStreamWriter(socket.getOutputStream(), StandardCharsets.UTF_8));

            expectSmtp(in, "220");
            sendSmtp(out, "EHLO localhost");
            expectSmtp(in, "250");

            sendSmtp(out, "AUTH LOGIN");
            expectSmtp(in, "334");
            sendSmtp(out, Base64.getEncoder().encodeToString(smtp.user.getBytes(StandardCharsets.UTF_8)));
            expectSmtp(in, "334");
            sendSmtp(out, Base64.getEncoder().encodeToString(smtp.pass.getBytes(StandardCharsets.UTF_8)));
            expectSmtp(in, "235");

            sendSmtp(out, "MAIL FROM:<" + sanitizeHeader(smtp.user) + ">");
            expectSmtp(in, "250");
            sendSmtp(out, "RCPT TO:<" + sanitizeHeader(smtp.notifyTo) + ">");
            expectSmtp(in, "250");

            sendSmtp(out, "DATA");
            expectSmtp(in, "354");

            String subject = "New Portfolio Inquiry [" + inquiryId + "] from " + sanitizeHeader(senderName);
            String body = "New inquiry received on your Portfolio & Studio website:\r\n\r\n"
                    + "Reference ID: " + inquiryId + "\r\n"
                    + "Timestamp:    " + timestamp + "\r\n"
                    + "Name:         " + senderName + "\r\n"
                    + "Email:        " + senderEmail + "\r\n"
                    + "Service:      " + service + "\r\n"
                    + "Budget:       " + budget + "\r\n\r\n"
                    + "Message:\r\n" + message + "\r\n";

            String payload = "From: Portfolio Studio <" + sanitizeHeader(smtp.user) + ">\r\n"
                    + "To: <" + sanitizeHeader(smtp.notifyTo) + ">\r\n"
                    + "Reply-To: " + sanitizeHeader(senderName) + " <" + sanitizeHeader(senderEmail) + ">\r\n"
                    + "Subject: " + subject + "\r\n"
                    + "Content-Type: text/plain; charset=UTF-8\r\n"
                    + "\r\n"
                    + body.replaceAll("(?m)^\\.", "..")
                    + "\r\n.";

            sendSmtp(out, payload);
            expectSmtp(in, "250");

            sendSmtp(out, "QUIT");
        }
    }

    private static void sendSmtp(BufferedWriter out, String line) throws IOException {
        out.write(line);
        out.write("\r\n");
        out.flush();
    }

    private static void expectSmtp(BufferedReader in, String code) throws IOException {
        String line;
        while ((line = in.readLine()) != null) {
            if (line.length() >= 4 && line.charAt(3) == ' ') {
                if (!line.startsWith(code)) {
                    throw new IOException("SMTP error: " + line);
                }
                return;
            }
        }
        throw new IOException("Unexpected end of SMTP stream");
    }

    private static String sanitizeHeader(String val) {
        return val == null ? "" : val.replace("\r", "").replace("\n", "").trim();
    }

    private static SmtpSettings loadSmtpSettings() {
        Properties props = new Properties();
        if (Files.exists(SMTP_CONFIG_FILE)) {
            try (InputStream is = Files.newInputStream(SMTP_CONFIG_FILE)) {
                props.load(is);
            } catch (IOException ignored) {}
        }
        String user = System.getenv("SMTP_USER");
        if (user == null || user.isBlank()) user = props.getProperty("smtp.user", "omkarmedhe50@gmail.com");

        String pass = System.getenv("SMTP_PASS");
        if (pass == null || pass.isBlank()) pass = props.getProperty("smtp.pass", "");

        String notifyTo = System.getenv("NOTIFY_TO");
        if (notifyTo == null || notifyTo.isBlank()) notifyTo = props.getProperty("notify.to", "omkarmedhe50@gmail.com");

        return new SmtpSettings(user.trim(), pass.replace(" ", "").trim(), notifyTo.trim());
    }

    private record SmtpSettings(String user, String pass, String notifyTo) {
        boolean isConfigured() {
            return !user.isBlank() && !pass.isBlank() && !notifyTo.isBlank();
        }
    }

    private static void appendInquiryRecord(String recordJson) throws IOException {
        synchronized (FILE_LOCK) {
            String current = Files.readString(INQUIRIES_FILE, StandardCharsets.UTF_8).trim();
            String updated;
            if (current.equals("[]") || current.isEmpty()) {
                updated = "[\n" + recordJson + "\n]\n";
            } else if (current.endsWith("]")) {
                String withoutClosingBracket = current.substring(0, current.length() - 1).trim();
                updated = withoutClosingBracket + ",\n" + recordJson + "\n]\n";
            } else {
                updated = "[\n" + recordJson + "\n]\n";
            }
            Files.writeString(INQUIRIES_FILE, updated, StandardCharsets.UTF_8);
        }
    }

    private static Map<String, String> parseFlatJson(String json) {
        Map<String, String> map = new LinkedHashMap<>();
        if (json == null || json.isBlank()) return map;
        Matcher matcher = JSON_STRING_PAIR.matcher(json);
        while (matcher.find()) {
            map.put(matcher.group(1), unescapeJson(matcher.group(2)));
        }
        return map;
    }

    private static String readRequestBody(InputStream is, int maxBytes) throws IOException {
        byte[] buffer = is.readNBytes(maxBytes);
        return new String(buffer, StandardCharsets.UTF_8);
    }

    private static boolean handleCorsPreflight(HttpExchange exchange) throws IOException {
        Headers headers = exchange.getResponseHeaders();
        headers.set("Access-Control-Allow-Origin", "*");
        headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        headers.set("Access-Control-Allow-Headers", "Content-Type");
        if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(204, -1);
            exchange.close();
            return true;
        }
        return false;
    }

    private static void sendJson(HttpExchange exchange, int status, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
        exchange.close();
    }

    private static void sendText(HttpExchange exchange, int status, String text) throws IOException {
        byte[] bytes = text.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "text/plain; charset=utf-8");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
        exchange.close();
    }

    private static String detectContentType(String filename) {
        int dot = filename.lastIndexOf('.');
        if (dot >= 0) {
            String ext = filename.substring(dot).toLowerCase();
            return MIME_TYPES.getOrDefault(ext, "application/octet-stream");
        }
        return "application/octet-stream";
    }

    private static String escapeJson(String value) {
        if (value == null) return "";
        return value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
    }

    private static String unescapeJson(String value) {
        if (value == null) return "";
        return value
                .replace("\\n", "\n")
                .replace("\\r", "\r")
                .replace("\\t", "\t")
                .replace("\\\"", "\"")
                .replace("\\\\", "\\");
    }
}
