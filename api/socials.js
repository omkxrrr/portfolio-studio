// Vercel Serverless Function (CommonJS) — Live public social stats & latest posts/videos/repos
const CACHE_TTL_MS = 10 * 60 * 1000;
let cachedPayload = null;
let cachedAt = 0;

function decodeHtml(str = '') {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#0*64;/g, '@')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

async function fetchText(url, timeoutMs = 7000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; PortfolioStudioBot/1.0)',
        Accept: 'text/html,application/json;q=0.9,*/*;q=0.8',
      },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function matchGroup(text, regex) {
  const m = regex.exec(text);
  return m ? m[1] : '';
}

async function fetchInstagramLatestPreviews(username, limit = 3) {
  const embedHtml = await fetchText(`https://www.instagram.com/${username}/embed/`);
  if (!embedHtml) return [];
  const codes = [];
  const scRegex = /shortcode["'\\\s:]+([A-Za-z0-9_-]{8,14})/g;
  let sm;
  while ((sm = scRegex.exec(embedHtml)) !== null && codes.length < limit) {
    if (!codes.includes(sm[1])) codes.push(sm[1]);
  }
  if (!codes.length) return [];

  const thumbs = await Promise.all(
    codes.map(async (sc) => {
      const postHtml = await fetchText(`https://www.instagram.com/p/${sc}/embed/`);
      if (!postHtml) return null;
      const src = decodeHtml(matchGroup(postHtml, /class="EmbeddedMediaImage"[^>]*src="([^"]+)"/i)).trim();
      return src ? { src, alt: `Recent Instagram post ${sc}` } : null;
    })
  );
  return thumbs.filter(Boolean);
}

async function fetchInstagram(username) {
  const [html, previews] = await Promise.all([
    fetchText(`https://www.instagram.com/${username}/`),
    fetchInstagramLatestPreviews(username, 3),
  ]);
  if (!html) return null;
  const ogTitle = decodeHtml(matchGroup(html, /property="og:title"\s+content="([^"]*)"/i));
  const ogDesc = decodeHtml(matchGroup(html, /property="og:description"\s+content="([^"]*)"/i));
  const ogImg = decodeHtml(matchGroup(html, /property="og:image"\s+content="([^"]*)"/i)).trim();
  const m = /([\d.,]+[KMB]?)\s+Followers?,\s+([\d.,]+[KMB]?)\s+Following,\s+([\d.,]+[KMB]?)\s+Posts?/i.exec(ogDesc);
  if (!m) return null;
  const displayName = ogTitle.replace(/\s*\(@[^)]+\).*$/i, '').trim();
  const result = {
    stats: [
      { value: m[3], label: 'posts' },
      { value: m[1], label: 'followers' },
      { value: m[2], label: 'following' },
    ],
  };
  if (displayName) result.displayName = displayName;
  if (ogImg) result.avatarUrl = ogImg;
  if (previews.length) result.previews = previews;
  return result;
}

async function fetchYouTube(handle) {
  const html = await fetchText(`https://www.youtube.com/@${handle}/videos`);
  if (!html) return null;

  const avatar = decodeHtml(matchGroup(html, /property="og:image"\s+content="([^"]*)"/i));
  const title = decodeHtml(matchGroup(html, /property="og:title"\s+content="([^"]*)"/i)).trim();
  const label = matchGroup(html, /"accessibilityLabel":"([^"]*subscribers?,\s*[^"]*videos?)"/i);
  const lm = /([\d.,]+[KMB]?)\s+subscribers?,\s+([\d.,]+[KMB]?)\s+videos?/i.exec(label);

  const ids = [];
  const vidRegex = /"videoId":"([a-zA-Z0-9_-]{11})"/g;
  let vm;
  while ((vm = vidRegex.exec(html)) !== null && ids.length < 3) {
    if (!ids.includes(vm[1])) ids.push(vm[1]);
  }

  const out = {};
  if (title) out.displayName = title;
  if (avatar) out.avatarUrl = avatar;
  if (lm) {
    out.stats = [
      { value: lm[2], label: 'videos' },
      { value: lm[1], label: 'subscribers' },
    ];
  }
  if (ids.length > 0) {
    out.previews = ids.map((id) => ({
      src: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
      fallbackSrc: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      objectPosition: 'center center',
      alt: `Latest YouTube video ${id}`,
    }));
  }
  return Object.keys(out).length ? out : null;
}

async function fetchGitHub(username) {
  const [text, reposText] = await Promise.all([
    fetchText(`https://api.github.com/users/${username}`),
    fetchText(`https://api.github.com/users/${username}/repos?sort=pushed&per_page=100`),
  ]);
  if (!text && !reposText) return null;
  try {
    const data = text ? JSON.parse(text) : {};
    const repos = reposText ? JSON.parse(reposText) : [];
    const repoList = Array.isArray(repos) ? repos : [];
    const repoCount = typeof data.public_repos === 'number' ? data.public_repos : repoList.length;
    if (!repoCount) return null;
    const totalStars = repoList.reduce((acc, r) => acc + (r.stargazers_count || 0), 0);
    const langs = new Set(repoList.map((r) => r.language).filter(Boolean));
    const out = {
      stats: [
        { value: String(repoCount), label: 'repos' },
        { value: String(totalStars), label: 'stars' },
        { value: String(langs.size), label: 'languages' },
      ],
    };
    if (data.avatar_url) out.avatarUrl = data.avatar_url;
    if (repoList.length) {
      out.previews = repoList.slice(0, 3).map((r) => ({
        type: 'repo',
        name: r.name,
        language: r.language || 'Code',
        stars: typeof r.stargazers_count === 'number' ? r.stargazers_count : 0,
      }));
    }
    return out;
  } catch {
    return null;
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const force = req.query && (req.query.refresh === '1' || req.query.refresh === 'true');
  const now = Date.now();
  if (!force && cachedPayload && now - cachedAt < CACHE_TTL_MS) {
    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
    return res.status(200).json(cachedPayload);
  }

  const [medeology, omkarMede, youtube, github] = await Promise.all([
    fetchInstagram('medeology_'),
    fetchInstagram('omkar.mede'),
    fetchYouTube('omkarmede'),
    fetchGitHub('omkxrrr'),
  ]);

  const accounts = {};
  if (medeology) accounts.medeology = medeology;
  if (omkarMede) accounts['instagram-personal'] = omkarMede;
  if (youtube) accounts.youtube = youtube;
  if (github) accounts.github = github;

  const payload = {
    ok: true,
    updatedAt: new Date().toISOString(),
    accounts,
  };
  if (Object.keys(accounts).length > 0) {
    cachedPayload = payload;
    cachedAt = now;
  }

  res.setHeader('Cache-Control', force ? 'no-store' : 's-maxage=600, stale-while-revalidate=3600');
  return res.status(200).json(payload);
};
