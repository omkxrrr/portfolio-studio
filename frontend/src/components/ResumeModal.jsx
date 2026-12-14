import { useEffect, useRef, useState } from 'react';
import { SwapArrowCircle } from './Icons';

export function ResumeModal({ open, onClose, profile }) {
  const dialogRef = useRef(null);
  const [selectedResume, setSelectedResume] = useState(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setSelectedResume(null);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const resumes = profile.resumes || [];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="resume-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      style={{
        width: selectedResume ? 'min(960px, 95vw)' : 'min(720px, 94vw)',
        maxHeight: '92vh',
        overflowY: 'auto',
        borderRadius: '24px',
        border: '1px solid rgba(17,17,17,0.14)',
        padding: '2rem',
        background: '#ffffff',
        color: '#111111',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <span className="mono-label">
            {selectedResume ? selectedResume.badge : 'Choose Resume Track'}
          </span>
          <h2
            id="resume-modal-title"
            style={{ fontFamily: 'var(--font-display)', margin: '0.25rem 0 0', fontSize: '1.75rem' }}
          >
            {selectedResume ? `${profile.fullName} — ${selectedResume.title}` : `${profile.fullName} · Résumés`}
          </h2>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {selectedResume && (
            <>
              <button
                type="button"
                className="pill-btn pill-btn--outline"
                onClick={() => setSelectedResume(null)}
              >
                ← All options
              </button>
              <a
                href={selectedResume.url}
                target="_blank"
                rel="noreferrer"
                className="pill-btn pill-btn--dark"
              >
                <span>Open in new tab</span>
                <SwapArrowCircle variant="up-right" />
              </a>
              <a
                href={selectedResume.url}
                download={selectedResume.filename}
                className="pill-btn pill-btn--primary"
              >
                <span>Download PDF</span>
                <SwapArrowCircle variant="right" />
              </a>
            </>
          )}
          <button type="button" className="pill-btn pill-btn--outline" onClick={onClose} autoFocus>
            Close
          </button>
        </div>
      </div>

      {!selectedResume ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '1rem',
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: '1.5rem',
          }}
        >
          {resumes.map((cv, idx) => (
            <div
              key={cv.id}
              style={{
                padding: '1.5rem',
                borderRadius: '20px',
                background: idx === 0 ? '#111111' : 'var(--bg-cream)',
                color: idx === 0 ? '#ffffff' : '#111111',
                border: '1px solid rgba(17,17,17,0.14)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '1.25rem',
              }}
            >
              <div>
                <span
                  className="mono-label"
                  style={{ color: idx === 0 ? 'var(--accent-soft)' : 'var(--accent)' }}
                >
                  0{idx + 1} · {cv.badge}
                </span>
                <h3
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.45rem',
                    margin: '0.5rem 0 0.4rem',
                  }}
                >
                  {cv.title}
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.9rem',
                    color: idx === 0 ? 'rgba(255,255,255,0.75)' : 'var(--ink-secondary)',
                  }}
                >
                  {cv.subtitle}
                </p>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                <button
                  type="button"
                  className={`pill-btn ${idx === 0 ? 'pill-btn--primary' : 'pill-btn--dark'}`}
                  onClick={() => setSelectedResume(cv)}
                >
                  <span>Open {cv.title} CV</span>
                  <SwapArrowCircle variant="up-right" />
                </button>
                <a
                  href={cv.url}
                  target="_blank"
                  rel="noreferrer"
                  className={`pill-btn ${idx === 0 ? 'pill-btn--ghost-light' : 'pill-btn--outline'}`}
                >
                  <span>New tab</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div
          style={{
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: '1rem',
          }}
        >
          <iframe
            src={selectedResume.url}
            title={`${profile.fullName} ${selectedResume.title} Original Resume`}
            style={{
              width: '100%',
              height: '68vh',
              border: '1px solid var(--border-subtle)',
              borderRadius: '14px',
              background: '#f3f2ee',
            }}
          />
        </div>
      )}
    </dialog>
  );
}
