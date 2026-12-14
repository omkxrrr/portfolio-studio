import { useEffect, useRef, useState } from 'react';
import { ReelCreatorIcon, SwapArrowCircle } from './Icons';

export function ReelsShowcaseSection({ longVideos = [], reels = [], driveUrl, youtubeUrl }) {
  const [showAll, setShowAll] = useState(false);
  const [activeMedia, setActiveMedia] = useState(null); // { type: 'youtube' | 'reel', index: number }
  const [thumbStage, setThumbStage] = useState({}); // 0/undefined = primary, 1 = fallback, 2 = failed
  const dialogRef = useRef(null);

  function resolveThumb(item) {
    const stage = thumbStage[item.id] || 0;
    if (stage === 1 && item.fallbackThumbnail) return item.fallbackThumbnail;
    return item.thumbnail || `https://drive.google.com/thumbnail?id=${item.id}&sz=w1000`;
  }

  function handleThumbError(item) {
    setThumbStage((prev) => {
      const current = prev[item.id] || 0;
      const next = current === 0 && item.fallbackThumbnail ? 1 : 2;
      return { ...prev, [item.id]: next };
    });
  }

  const visibleReels = showAll ? reels : reels.slice(0, 8);
  const activeItem =
    activeMedia?.type === 'youtube'
      ? longVideos[activeMedia.index]
      : activeMedia?.type === 'reel'
      ? reels[activeMedia.index]
      : null;

  const isYouTubeActive =
    activeMedia?.type === 'youtube' || activeItem?.source === 'youtube';
  const isWidePlayer = activeMedia?.type === 'youtube';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (activeItem && !dialog.open) {
      dialog.showModal();
    } else if (!activeItem && dialog.open) {
      dialog.close();
    }
  }, [activeItem]);

  function closeModal() {
    setActiveMedia(null);
  }

  function stepModal(delta) {
    if (!activeMedia) return;
    const list = activeMedia.type === 'youtube' ? longVideos : reels;
    if (!list.length) return;
    setActiveMedia({
      type: activeMedia.type,
      index: (activeMedia.index + delta + list.length) % list.length,
    });
  }

  return (
    <section id="reels-section" className="section-block reveal-on-scroll" aria-labelledby="reels-heading">
      <div className="section-header-row">
        <div>
          <span className="mono-label">
            Video Editing &amp; Production · {longVideos.length} Long-Form + {reels.length} Shorts &amp; Reels
          </span>
          <h2 id="reels-heading" className="section-title">
            Edited videos &amp; short reels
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
          {youtubeUrl && (
            <a
              href={youtubeUrl}
              target="_blank"
              rel="noreferrer"
              className="pill-btn pill-btn--primary"
            >
              <span>YouTube @omkarmede</span>
              <SwapArrowCircle variant="up-right" />
            </a>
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

      {/* 16:9 Long-Form YouTube Edits */}
      {longVideos.length > 0 && (
        <div style={{ marginBottom: '2.25rem' }}>
          <div className="mono-label" style={{ marginBottom: '0.85rem', color: 'var(--accent)' }}>
            Long-Form YouTube Edits ({longVideos.length})
          </div>
          <div className="long-videos-grid">
            {longVideos.map((video, idx) => (
              <button
                key={video.id}
                type="button"
                className="long-video-card"
                onClick={() => setActiveMedia({ type: 'youtube', index: idx })}
                aria-label={`Watch YouTube edit: ${video.title}`}
              >
                <div className="long-video-thumb-wrap">
                  {(thumbStage[video.id] || 0) < 2 ? (
                    <img
                      src={resolveThumb(video)}
                      alt={video.title}
                      className="long-video-thumb"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() => handleThumbError(video)}
                    />
                  ) : (
                    <div className="reel-thumb-fallback" aria-hidden="true">
                      <ReelCreatorIcon size={34} />
                    </div>
                  )}
                  <div className="reel-scrim reel-scrim--top-only" aria-hidden="true" />
                  <div className="reel-top-row" style={{ position: 'relative', zIndex: 2 }}>
                    <span className="reel-badge">{video.channel}</span>
                    <span className="reel-meta-chip">YouTube · Long Edit</span>
                  </div>
                  <div className="reel-play-btn" aria-hidden="true">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M8 5.5v13l11-6.5-11-6.5z" />
                    </svg>
                  </div>
                </div>
                <div className="long-video-meta">
                  <h3 className="long-video-title">{video.title}</h3>
                  <span className="mono-label">{video.format} · Click to watch</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 9:16 Short-Form Reels & YouTube Shorts */}
      <div className="mono-label" style={{ marginBottom: '0.85rem' }}>
        Short-Form Reels &amp; YouTube Shorts ({reels.length})
      </div>
      <div className="reels-grid">
        {visibleReels.map((reel, idx) => {
          const thumbFailed = (thumbStage[reel.id] || 0) >= 2;
          const thumbSrc = resolveThumb(reel);

          return (
            <button
              key={reel.id}
              type="button"
              className="reel-card"
              onClick={() => setActiveMedia({ type: 'reel', index: idx })}
              aria-label={`Play ${reel.label}: ${reel.filename}`}
            >
              {!thumbFailed ? (
                <img
                  src={thumbSrc}
                  alt={`${reel.label} preview frame`}
                  className="reel-thumb-img"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => handleThumbError(reel)}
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
                  {reel.date} · Watch {reel.source === 'youtube' ? 'short' : 'reel'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Inline Theater Modal (supports YouTube Long 16:9, YouTube Shorts 9:16, and Drive Reels 9:16) */}
      <dialog
        ref={dialogRef}
        className="reel-dialog"
        aria-labelledby="reel-modal-title"
        onCancel={(e) => {
          e.preventDefault();
          closeModal();
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) closeModal();
        }}
      >
        {activeItem && (
          <div className="reel-modal-card">
            <div className="reel-modal-header">
              <div>
                <span className="mono-label" style={{ color: 'var(--accent-soft)' }}>
                  {activeMedia.type === 'youtube'
                    ? `${activeItem.channel} · ${activeItem.format}`
                    : `${activeItem.label} · ${activeItem.date} · ${activeItem.size}`}
                </span>
                <h3 id="reel-modal-title" style={{ margin: '0.2rem 0 0', fontFamily: 'var(--font-display)' }}>
                  {activeMedia.type === 'youtube' ? activeItem.title : activeItem.filename}
                </h3>
              </div>

              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="pill-btn pill-btn--ghost-light"
                  onClick={() => stepModal(-1)}
                  aria-label="Previous video"
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  className="pill-btn pill-btn--ghost-light"
                  onClick={() => stepModal(1)}
                  aria-label="Next video"
                >
                  Next →
                </button>
                <a
                  href={
                    isYouTubeActive
                      ? activeItem.url
                      : `https://drive.google.com/file/d/${activeItem.id}/view`
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="pill-btn pill-btn--primary"
                >
                  <span>{isYouTubeActive ? 'YouTube' : 'Drive'}</span>
                  <SwapArrowCircle variant="up-right" />
                </a>
                <button
                  type="button"
                  className="pill-btn pill-btn--outline"
                  style={{ color: '#ffffff', borderColor: 'rgba(255,255,255,0.35)' }}
                  onClick={closeModal}
                  autoFocus
                >
                  Close
                </button>
              </div>
            </div>

            <div
              className={`reel-iframe-shell ${
                isWidePlayer ? 'reel-iframe-shell--wide' : ''
              }`}
            >
              <iframe
                key={`${activeMedia.type}-${activeItem.id}`}
                src={
                  isYouTubeActive
                    ? `https://www.youtube.com/embed/${activeItem.id}?autoplay=1`
                    : `https://drive.google.com/file/d/${activeItem.id}/preview`
                }
                title={
                  activeMedia.type === 'youtube'
                    ? `${activeItem.title} YouTube player`
                    : `${activeItem.label} video player`
                }
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              />
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
