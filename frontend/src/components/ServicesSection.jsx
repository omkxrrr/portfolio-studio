import { useEffect, useRef, useState } from 'react';
import { SwapArrowCircle } from './Icons';

export function ServicesSection({ services, onBook }) {
  const listRef = useRef(null);
  const rowRefs = useRef([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [highlightStyle, setHighlightStyle] = useState({ top: 0, height: 0, visible: false });

  useEffect(() => {
    const row = rowRefs.current[activeIdx];
    const list = listRef.current;
    if (!row || !list) return;

    setHighlightStyle({
      top: row.offsetTop,
      height: row.offsetHeight,
      visible: true,
    });
  }, [activeIdx, services.length]);

  const activeService = services[activeIdx] || services[0];

  return (
    <section id="services-section" className="section-block" aria-labelledby="services-heading">
      <div className="section-header-row">
        <div>
          <span className="mono-label">Services</span>
          <h2 id="services-heading" className="section-title">
            Five things I do well
          </h2>
        </div>
      </div>

      <div className="services-dock-layout">
        <div
          ref={listRef}
          className="ix-list"
          onMouseLeave={() => setHighlightStyle((prev) => ({ ...prev, visible: false }))}
        >
          <div
            className={`ix-hl ${highlightStyle.visible ? 'is-on' : ''}`}
            style={{
              transform: `translate3d(0, ${highlightStyle.top}px, 0)`,
              height: `${highlightStyle.height}px`,
            }}
            aria-hidden="true"
          />

          {services.map((service, idx) => {
            const isHovered = highlightStyle.visible && activeIdx === idx;
            return (
              <div
                key={service.id}
                ref={(el) => {
                  rowRefs.current[idx] = el;
                }}
                className={`ix-r ${isHovered ? 'act' : ''}`}
                onMouseEnter={() => {
                  setActiveIdx(idx);
                  const row = rowRefs.current[idx];
                  if (row) {
                    setHighlightStyle({ top: row.offsetTop, height: row.offsetHeight, visible: true });
                  }
                }}
                onFocus={() => setActiveIdx(idx)}
              >
                <div className="service-thumb" aria-hidden="true">
                  {service.image ? (
                    <img src={service.image} alt="" className="service-thumb-img" loading="lazy" />
                  ) : (
                    <span>{service.number}</span>
                  )}
                </div>
                <div className="ix-title-col">
                  <h3 className="service-name">{service.title}</h3>
                  <span className="mono-label">{service.timeline}</span>
                </div>
                <p className="service-desc">{service.description}</p>
                <button
                  type="button"
                  className={`pill-btn ${isHovered ? 'pill-btn--primary' : 'pill-btn--outline'}`}
                  onClick={onBook}
                >
                  <span>Book</span>
                  <SwapArrowCircle variant="right" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Sticky Preview Dock with full visual & blur-scale crossfade */}
        <aside className="dock" aria-label="Service preview">
          <div key={activeService.id} className="dock-card dock-in">
            {activeService.image && (
              <img
                src={activeService.image}
                alt={`${activeService.title} preview`}
                className="dock-bg-img"
              />
            )}
            <div className="dock-scrim" aria-hidden="true" />
            <div className="dock-content">
              <div className="dock-top">
                <span className="mono-label" style={{ color: 'var(--accent-soft)' }}>
                  {activeService.number} · {activeService.timeline}
                </span>
                <span className="status-dot" aria-hidden="true" />
              </div>
              <div>
                <h3 className="dock-title">{activeService.title}</h3>
                <p className="dock-tagline">{activeService.tagline}</p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
