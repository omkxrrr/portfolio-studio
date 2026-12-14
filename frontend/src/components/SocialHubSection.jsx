import { SocialGlyph, SwapArrowCircle } from './Icons';

export function SocialHubSection({ socials = [] }) {
  function handleCardMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty('--mx', `${x}px`);
    e.currentTarget.style.setProperty('--my', `${y}px`);
  }

  return (
    <section id="socials-section" className="section-block reveal-on-scroll" aria-labelledby="socials-heading">
      <div className="section-header-row">
        <div>
          <span className="mono-label">Socials &amp; Content Studio</span>
          <h2 id="socials-heading" className="section-title">
            Follow the code &amp; content
          </h2>
        </div>
        <span className="mono-label" style={{ color: 'var(--accent)' }}>
          @medeology_ · @omkar.mede · @omkarmede · @omkxrrr
        </span>
      </div>

      <div className="social-bento-grid">
        {socials.map((item, idx) => (
          <a
            key={item.id}
            href={item.url}
            target="_blank"
            rel="noreferrer"
            className={`social-card ${item.featured ? 'social-card--featured' : ''}`}
            style={{ '--card-accent': item.accent, '--delay': `${idx * 70}ms` }}
            onPointerMove={handleCardMove}
          >
            <div className="social-card-glow" aria-hidden="true" />

            <div className="social-card-top">
              <div className="social-icon-badge">
                <SocialGlyph id={item.id} size={22} />
              </div>

              <span className="social-pill-tag">
                {item.featured && <span className="status-dot ah-ping" aria-hidden="true" />}
                {item.badge}
              </span>
            </div>

            <div className="social-card-body">
              <div className="mono-label social-platform-label">{item.platform}</div>
              <h3 className="social-card-title">{item.title}</h3>
              <p className="social-card-desc">{item.description}</p>
            </div>

            <div className="social-card-footer">
              <span className="social-cta-text">{item.cta}</span>
              <SwapArrowCircle variant="up-right" />
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
