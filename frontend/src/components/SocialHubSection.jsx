import { useCallback, useEffect, useState } from 'react';
import { SocialGlyph } from './Icons';

function ProfilePreviewCard({ item, liveAccount }) {
  const [avatarStage, setAvatarStage] = useState(0);
  const [failedThumbs, setFailedThumbs] = useState({});

  const liveAvatar = liveAccount?.avatarUrl;
  const primaryAvatar = liveAvatar || item.avatarUrl || '/images/omkar-portrait.jpg';
  const fallbackAvatar = item.fallbackAvatarUrl || '/images/omkar-portrait.jpg';
  const avatarSrc = avatarStage === 0 ? primaryAvatar : fallbackAvatar;

  const stats =
    Array.isArray(liveAccount?.stats) && liveAccount.stats.length > 0
      ? liveAccount.stats
      : item.stats || [];

  const handle = item.handle || item.title.replace(/^@/, '');
  const rawDisplayName = liveAccount?.displayName || item.displayName || item.platform;
  const displayName = String(rawDisplayName).replace(/\uF8FF/g, '').trim() || item.displayName || item.platform;
  const basePreviews = item.previews || [];
  const previews = (
    Array.isArray(liveAccount?.previews) && liveAccount.previews.length >= 3
      ? liveAccount.previews.map((p, idx) => ({
          ...p,
          fallbackSrc: p.fallbackSrc || basePreviews[idx]?.fallbackSrc || basePreviews[idx]?.src,
        }))
      : basePreviews
  ).slice(0, 3);

  function handleAvatarError() {
    if (avatarStage === 0 && fallbackAvatar !== primaryAvatar) {
      setAvatarStage(1);
    } else {
      setAvatarStage(2);
    }
  }

  return (
    <a
      href={item.url}
      target="_blank"
      rel="noreferrer"
      className="spc-link"
      aria-label={`${item.platform}: ${item.title} — ${item.cta}`}
      style={{ '--card-accent': item.accent || '#4a5df9' }}
    >
      <article className="spc-card">
        <header className="spc-header">
          <div className="spc-avatar-wrap">
            {avatarStage < 2 ? (
              <img
                src={avatarSrc}
                alt=""
                className="spc-avatar"
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={handleAvatarError}
              />
            ) : (
              <span className="spc-avatar spc-avatar--fallback" aria-hidden="true">
                <SocialGlyph id={item.id} size={24} />
              </span>
            )}
            <span className="spc-platform-dot" aria-hidden="true" title={item.platform}>
              <SocialGlyph id={item.id} size={12} />
            </span>
          </div>

          <hgroup className="spc-identity">
            <h3 className="spc-handle">{handle}</h3>
            <p className="spc-display">{displayName}</p>
          </hgroup>
        </header>

        <dl className="spc-stats">
          {stats.map((stat) => (
            <div key={stat.label} className="spc-stat">
              <dt className="spc-stat-label">{stat.label}</dt>
              <dd className="spc-stat-value">{stat.value}</dd>
            </div>
          ))}
        </dl>

        <div className="spc-gallery" aria-hidden="true">
          {previews.map((preview, idx) => {
            if (preview.type === 'repo') {
              return (
                <div
                  key={`${item.id}-repo-${preview.name}-${idx}`}
                  className="spc-repo-tile"
                  style={preview.accent ? { borderTopColor: preview.accent } : undefined}
                >
                  <span className="spc-repo-name">{preview.name}</span>
                  <span className="spc-repo-meta">
                    <span className="spc-repo-lang">{preview.language || 'Code'}</span>
                    {typeof preview.stars === 'number' && preview.stars > 0 && (
                      <span>★ {preview.stars}</span>
                    )}
                  </span>
                </div>
              );
            }
            const imgSrc =
              failedThumbs[idx] && preview.fallbackSrc ? preview.fallbackSrc : preview.src;
            return (
              <img
                key={`${item.id}-${imgSrc}-${idx}`}
                src={imgSrc}
                alt=""
                className="spc-thumb"
                style={preview.objectPosition ? { objectPosition: preview.objectPosition } : undefined}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => {
                  if (!failedThumbs[idx] && preview.fallbackSrc && preview.fallbackSrc !== preview.src) {
                    setFailedThumbs((prev) => ({ ...prev, [idx]: true }));
                  }
                }}
              />
            );
          })}
        </div>

        <footer className="spc-footer">
          <span className="spc-follow-btn">{item.cta || 'Follow'}</span>
        </footer>
      </article>
    </a>
  );
}

export function SocialHubSection({ socials = [] }) {
  const [liveAccounts, setLiveAccounts] = useState({});
  const [updatedAt, setUpdatedAt] = useState(null);
  const [syncing, setSyncing] = useState(false);

  const syncLive = useCallback(
    async (forceRefresh = false) => {
      setSyncing(true);
      try {
        const url = forceRefresh ? '/api/socials?refresh=1' : '/api/socials';
        const res = await fetch(url, { cache: forceRefresh ? 'no-store' : 'default' });
        if (res.ok) {
          const payload = await res.json();
          if (payload?.accounts && Object.keys(payload.accounts).length > 0) {
            setLiveAccounts(payload.accounts);
            setUpdatedAt(payload.updatedAt || new Date().toISOString());
            setSyncing(false);
            return;
          }
        }
      } catch {
        // Fallback below if /api/socials is unreachable
      }

      const githubItem = socials.find((s) => s.githubUser);
      if (githubItem) {
        try {
          const [ghRes, reposRes] = await Promise.all([
            fetch(`https://api.github.com/users/${encodeURIComponent(githubItem.githubUser)}`),
            fetch(`https://api.github.com/users/${encodeURIComponent(githubItem.githubUser)}/repos?sort=pushed&per_page=100`),
          ]);
          const profile = ghRes.ok ? await ghRes.json() : {};
          const repos = reposRes.ok ? await reposRes.json() : [];
          const repoList = Array.isArray(repos) ? repos : [];
          const repoCount = typeof profile.public_repos === 'number' ? profile.public_repos : repoList.length;
          if (repoCount > 0) {
            const totalStars = repoList.reduce((acc, r) => acc + (r.stargazers_count || 0), 0);
            const langs = new Set(repoList.map((r) => r.language).filter(Boolean));
            setLiveAccounts((prev) => ({
              ...prev,
              github: {
                avatarUrl: profile.avatar_url,
                stats: [
                  { value: String(repoCount), label: 'repos' },
                  { value: String(totalStars), label: 'stars' },
                  { value: String(langs.size), label: 'languages' },
                ],
                previews: repoList.slice(0, 3).map((r) => ({
                  type: 'repo',
                  name: r.name,
                  language: r.language || 'Code',
                  stars: typeof r.stargazers_count === 'number' ? r.stargazers_count : 0,
                })),
              },
            }));
            setUpdatedAt(new Date().toISOString());
          }
        } catch {
          // Keep verified defaults
        }
      }
      setSyncing(false);
    },
    [socials]
  );

  useEffect(() => {
    syncLive(false);
  }, [syncLive]);

  const syncedTimeLabel = updatedAt
    ? new Date(updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <section id="socials-section" className="section-block reveal-on-scroll" aria-labelledby="socials-heading">
      <div className="section-header-row">
        <div>
          <span className="mono-label">Socials &amp; Content Studio</span>
          <h2 id="socials-heading" className="section-title">
            Follow the code &amp; content
          </h2>
        </div>
        <div className="social-sync-bar">
          <span className="social-sync-status">
            <span className="status-dot ah-ping" aria-hidden="true" />
            <span>
              {syncing
                ? 'Syncing live…'
                : syncedTimeLabel
                ? `Live synced · ${syncedTimeLabel}`
                : 'Auto-synced profile data'}
            </span>
          </span>
          <button
            type="button"
            className="social-refresh-btn"
            onClick={() => syncLive(true)}
            disabled={syncing}
            aria-label="Refresh live social stats"
          >
            {syncing ? 'Refreshing' : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="social-profile-grid">
        {socials.map((item) => (
          <ProfilePreviewCard key={item.id} item={item} liveAccount={liveAccounts[item.id]} />
        ))}
      </div>
    </section>
  );
}
