import { useEffect, useRef } from 'react';
import { SocialGlyph } from './Icons';

export function NavDrawer({ open, onClose, onNavigate, profile }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleDialogClick(e) {
    if (e.target === dialogRef.current) {
      onClose();
    }
  }

  function go(target) {
    onClose();
    onNavigate(target);
  }

  const navItems = [
    { label: 'Home', target: 'home' },
    { label: 'All Works', target: 'works' },
    { label: 'Services', target: 'services' },
    { label: 'About & Résumé', target: 'about' },
    { label: 'Start a Project', target: 'contact' },
  ];

  return (
    <dialog
      ref={dialogRef}
      className="nav-dialog"
      aria-label="Site navigation menu"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={handleDialogClick}
    >
      <nav className="nav-dialog-sheet">
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="brand-mark">{profile.brandFull}</span>
            <button
              type="button"
              className="pill-btn pill-btn--ghost-light drawer-close-btn"
              onClick={onClose}
              aria-label="Close navigation menu"
              autoFocus
            >
              Close
            </button>
          </div>

          <ul className="drawer-nav-list">
            {navItems.map((item, idx) => (
              <li key={item.target} className="mn-item">
                <button
                  type="button"
                  className="drawer-nav-btn"
                  style={{ '--i': idx }}
                  onClick={() => go(item.target)}
                >
                  <span className="mn-num">0{idx + 1}</span>
                  <span className="mn-clip">
                    <span className="mn-label">{item.label}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="mn-foot">
          <div className="availability-pill" style={{ color: 'var(--ink-on-dark)', marginBottom: '0.5rem' }}>
            <span className="status-dot" aria-hidden="true" />
            {profile.availability}
          </div>
          <a href={`mailto:${profile.email}`} className="wipe-link drawer-email-link" style={{ color: 'var(--accent-soft)', fontSize: '0.95rem' }}>
            {profile.email}
          </a>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginTop: '0.9rem' }}>
            {(profile.socials || []).map((soc) => (
              <a
                key={soc.id}
                href={soc.url}
                target="_blank"
                rel="noreferrer"
                className="drawer-social-pill"
                aria-label={`${soc.platform}: ${soc.title}`}
                title={`${soc.platform} (${soc.title})`}
              >
                <SocialGlyph id={soc.id} size={15} />
                <span>{soc.id === 'linkedin' ? 'LinkedIn' : soc.title}</span>
              </a>
            ))}
          </div>
        </div>
      </nav>
    </dialog>
  );
}
