import { useEffect, useRef, useState } from 'react';
import { ReelCreatorIcon, SwapArrowCircle } from './Icons';

export function ReelsShowcaseSection({ reels = [], driveUrl }) {
  const [showAll, setShowAll] = useState(false);
  const [activeIdx, setActiveIdx] = useState(null);
  const [failedThumbs, setFailedThumbs] = useState({});
  const dialogRef = useRef(null);

  const visibleReels = showAll ? reels : reels.slice(0, 8);
  const activeReel = activeIdx !== null ? reels[activeIdx] : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (activeReel && !dialog.open) {
      dialog.showModal();
    } else if (!activeReel && dialog.open) {
      dialog.close();
    }
  }, [activeReel]);

  function openReel(idx) {
    setActiveIdx(idx);
  }

  function closeReel() {
    setActiveIdx(null);
  }

  function stepReel(delta) {
    if (activeIdx === null || !reels.length) return;
    setActiveIdx((activeIdx + delta + reels.length) % reels.length);
  }

  return (
    <section id="reels-section" className="section-block reveal-on-scroll" aria-labelledby="reels-heading">
      <div className="section-header-row">
        <div>
          <span className="mono-label">Reel Shoot &amp; Editing · {reels.length} Productions</span>
          <h2 id="reels-heading" className="section-title">
            Shot &amp; edited reels
          </h2>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
          {reels.length > 8 && (
            <button
              type="button"
              className="pill-btn pill-btn--outline"
              onClick={() => setShowAll((prev) => !prev)}
            >
              <span>{showAll ? 'Show top 8 reels' : `View all ${reels.length} reels`}</span>
            </button>
          )}
          <a
            href={driveUrl}
            target="_blank"
            rel="noreferrer"
            className="pill-btn pill-btn--dark"
          >
            <span>Open Drive Folder</span>
            <SwapArrowCircle variant="up-right" />
          </a>
        </div>
      </div>

      <div className="reels-grid">
        {visibleReels.map((reel, idx) => {
          const thumbFailed = Boolean(failedThumbs[reel.id]);
          const thumbSrc = `https://drive.google.com/thumbnail?id=${reel.id}&sz=w600`;

          return (
            <button
              key={reel.id}
              type="button"
              className="reel-card"
              onClick={() => openReel(idx)}
              aria-label={`Play ${reel.label} (${reel.filename})`}
            >
              {!thumbFailed ? (
                <img
                  src={thumbSrc}
                  alt={`${reel.label} preview frame`}
                  className="reel-thumb-img"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedThumbs((prev) => ({
                      ...prev,
                      [reel.id]: true,
                    }))
                  }
                />
              ) : (
                <div className="reel-thumb-fallback" aria-hidden="true">
                  <ReelCreatorIcon size={34} />
                </div>
              )}

              <div className="reel-scrim" aria-hidden="true" />

              <div className="reel-top-row">
                <span className="reel-badge">{reel.label}</span>
                <span className="reel-meta-chip">{reel.size}</span>
              </div>

              <div className="reel-play-btn" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5.5v13l11-6.5-11-6.5z" />
                </svg>
              </div>

              <div className="reel-bottom-row">
                <span className="reel-filename">{reel.filename}</span>
                <span className="mono-label" style={{ color: 'rgba(255,255,255,0.72)' }}>
                  {reel.date} · Watch reel
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Inline 9:16 Google Drive Reel Theater Modal */}
      <dialog
        ref={dialogRef}
        className="reel-dialog"
        aria-labelledby="reel-modal-title"
        onCancel={(e) => {
          e.preventDefault();
          closeReel();
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) closeReel();
        }}
      >
        {activeReel && (
          <div className="reel-modal-card">
            <div className="reel-modal-header">
              <div>
                <span className="mono-label" style={{ color: 'var(--accent-soft)' }}>
                  {activeReel.label} · {activeReel.date} · {activeReel.size}
                </span>
                <h3 id="reel-modal-title" style={{ margin: '0.2rem 0 0', fontFamily: 'var(--font-display)' }}>
                  {activeReel.filename}
                </h3>
              </div>

              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="pill-btn pill-btn--ghost-light"
                  onClick={() => stepReel(-1)}
                  aria-label="Previous reel"
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  className="pill-btn pill-btn--ghost-light"
                  onClick={() => stepReel(1)}
                  aria-label="Next reel"
                >
                  Next →
                </button>
                <a
                  href={`https://drive.google.com/file/d/${activeReel.id}/view`}
                  target="_blank"
                  rel="noreferrer"
                  className="pill-btn pill-btn--primary"
                >
                  <span>Drive</span>
                  <SwapArrowCircle variant="up-right" />
                </a>
                <button
                  type="button"
                  className="pill-btn pill-btn--outline"
                  style={{ color: '#ffffff', borderColor: 'rgba(255,255,255,0.35)' }}
                  onClick={closeReel}
                  autoFocus
                >
                  Close
                </button>
              </div>
            </div>

            <div className="reel-iframe-shell">
              <iframe
                key={activeReel.id}
                src={`https://drive.google.com/file/d/${activeReel.id}/preview`}
                title={`${activeReel.label} video player`}
                allow="autoplay; fullscreen"
                allowFullScreen
              />
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
