import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, SocialGlyph } from './Icons';

export function FooterSection({ profile, services, onNavigate }) {
  const footerRef = useRef(null);
  const innerRef = useRef(null);
  const [hoveredCharIdx, setHoveredCharIdx] = useState(null);

  useEffect(() => {
    const motionOk = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
    if (!motionOk) return;

    let rafId = 0;
    function updateParallax() {
      const footer = footerRef.current;
      const inner = innerRef.current;
      if (!footer || !inner) return;

      const rect = footer.getBoundingClientRect();
      const vh = window.innerHeight;
      if (rect.top < vh && rect.bottom > 0) {
        const progress = Math.min(1, Math.max(0, (vh - rect.top) / Math.min(vh, rect.height)));
        const shiftPct = (1 - progress) * -18;
        inner.style.transform = `translate3d(0, ${shiftPct.toFixed(2)}%, 0)`;
      }
    }

    function onScroll() {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateParallax);
    }

    updateParallax();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const wordChars = profile.brandWordmark.split('');

  function getCharWeight(idx) {
    if (hoveredCharIdx === null) return 600;
    const dist = Math.abs(idx - hoveredCharIdx);
    if (dist === 0) return 800;
    if (dist === 1) return 620;
    if (dist === 2) return 420;
    return 240;
  }

  return (
    <footer ref={footerRef} className="site-footer ft">
      <div ref={innerRef} className="container ft-in">
        <div className="footer-grid">
          <div style={{ display: 'grid', gap: '0.45rem', alignContent: 'start' }}>
            <div className="availability-pill" style={{ color: 'var(--ink-on-dark)', marginBottom: '0.25rem' }}>
              <span className="status-dot ah-ping" aria-hidden="true" />
              {profile.availability}
            </div>
            <a href={`mailto:${profile.email}`} className="ft-big">
              <span>{profile.email}</span>
              <span className="ft-big-arrow" aria-hidden="true">
                <ArrowUpRight size={20} />
              </span>
            </a>
            <a
              href={profile.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="wipe-link"
              style={{ color: 'var(--accent-soft)', fontSize: '0.98rem', width: 'fit-content' }}
            >
              {profile.phone} · {profile.location}
            </a>
          </div>

          <div className="footer-col">
            <h3>Site</h3>
            <ul className="footer-links">
              <li>
                <button type="button" className="wipe-link" onClick={() => onNavigate('works')}>
                  Works
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="wipe-link"
                  onClick={() => onNavigate('home', { scrollTarget: 'about-section' })}
                >
                  About &amp; Experience
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="wipe-link"
                  onClick={() => onNavigate('home', { scrollTarget: 'contact-section' })}
                >
                  Contact
                </button>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h3>Services</h3>
            <ul className="footer-links">
              {services.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    className="wipe-link"
                    onClick={() => onNavigate('home', { scrollTarget: 'services-section' })}
                  >
                    {s.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h3>Connect</h3>
            <ul className="footer-links">
              {(profile.socials || []).map((soc) => (
                <li key={soc.id}>
                  <a
                    className="wipe-link footer-social-link"
                    href={soc.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <SocialGlyph id={soc.id} size={15} />
                    <span>
                      {soc.id === 'medeology'
                        ? 'Medeology (@medeology_)'
                        : soc.id === 'instagram-personal'
                        ? 'Instagram (@omkar.mede)'
                        : soc.id === 'youtube'
                        ? 'YouTube (@omkarmede)'
                        : soc.id === 'linkedin'
                        ? 'LinkedIn'
                        : 'GitHub (@omkxrrr)'}
                    </span>
                  </a>
                </li>
              ))}
              <li>
                <a className="wipe-link" href={profile.whatsappUrl} target="_blank" rel="noreferrer">
                  WhatsApp ({profile.phone})
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Interactive variable-font weight wave wordmark */}
        <div
          className="ft-word"
          onMouseLeave={() => setHoveredCharIdx(null)}
          aria-hidden="true"
        >
          {wordChars.map((ch, idx) => (
            <span
              key={`${ch}-${idx}`}
              className="fwc"
              onMouseEnter={() => setHoveredCharIdx(idx)}
              style={{ fontVariationSettings: `"wght" ${getCharWeight(idx)}` }}
            >
              {ch}
            </span>
          ))}
        </div>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} {profile.fullName} ({profile.handle}). Built with React + Java 21.
          </span>
          <button
            type="button"
            className="pill-btn pill-btn--ghost-light"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <span>Back to top ↑</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
