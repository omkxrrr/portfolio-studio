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
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Properties;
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
