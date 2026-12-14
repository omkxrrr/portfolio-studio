import { useEffect, useRef } from 'react';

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
              className="pill-btn pill-btn--ghost-light"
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
          <a href={`mailto:${profile.email}`} className="wipe-link" style={{ color: 'var(--accent-soft)', fontSize: '0.95rem' }}>
            {profile.email}
          </a>
        </div>
      </nav>
    </dialog>
  );
}
