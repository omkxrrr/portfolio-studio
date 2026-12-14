import { useEffect, useRef } from 'react';
import { ProjectMockup } from './ProjectMockup';
import { SwapArrowCircle } from './Icons';

export function WorksDeck({ projects, onOpenProject, onOpenAll }) {
  const cardRefs = useRef([]);

  useEffect(() => {
    const motionOk = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
    if (!motionOk) return;

    let rafId = 0;
    function updateStack() {
      const isDesktop = window.innerWidth > 1000;
      const cards = cardRefs.current.filter(Boolean);

      cards.forEach((card, idx) => {
        const inner = card.querySelector('.wkc-in');
        const dim = card.querySelector('.wkc-dim');
        if (!inner || !dim) return;

        if (!isDesktop || idx === cards.length - 1) {
          inner.style.transform = '';
          dim.style.opacity = '0';
          return;
        }

        const nextCard = cards[idx + 1];
        if (!nextCard) return;

        const rect = card.getBoundingClientRect();
        const nextRect = nextCard.getBoundingClientRect();
        const overlap = Math.max(
          0,
          Math.min(1, (rect.bottom - nextRect.top) / Math.max(1, rect.height * 0.85))
        );

        const scale = 1 - overlap * 0.055;
        inner.style.transform = `scale(${scale.toFixed(4)})`;
        dim.style.opacity = (overlap * 0.28).toFixed(3);
      });
    }

    function onScroll() {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateStack);
    }

    updateStack();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [projects.length]);

  return (
    <section id="works-section" className="section-block" aria-labelledby="works-heading">
      <div className="section-header-row">
        <div>
          <span className="mono-label">Selected Work · Production &amp; Open Source</span>
          <h2 id="works-heading" className="section-title">
            Featured builds
          </h2>
        </div>
        <button type="button" className="pill-btn pill-btn--outline" onClick={onOpenAll}>
          <span>All {projects.length} featured</span>
          <SwapArrowCircle variant="right" />
        </button>
      </div>

      <div className="wkc-stack">
        {projects.map((project, idx) => (
          <article
            key={project.slug}
            ref={(el) => {
              cardRefs.current[idx] = el;
            }}
            className="wkc"
            style={{ zIndex: idx + 1 }}
          >
            <div className="wkc-in project-card">
              <div className="wkc-dim" aria-hidden="true" />
              <div
                className="wkc-img"
                data-cursor="case"
                onClick={() => onOpenProject(project.slug)}
              >
                <ProjectMockup project={project} />
              </div>

              <div>
                <div className="project-meta-top">
                  <span className="mono-label">{project.indexLabel}</span>
                  <div className="project-tags">
                    <span className="tag-chip">{project.category}</span>
                    <span className="tag-chip">{project.platform}</span>
                  </div>
                </div>
                <h3 className="project-title">{project.title}</h3>
                <p className="project-subtitle">
                  {project.subtitle} · {project.location}
                </p>
                <div className="project-metric-row">
                  <span className="project-metric-num">{project.metric}</span>
                  <span className="project-metric-unit">{project.metricUnit}</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
                  <button
                    type="button"
                    className="pill-btn pill-btn--dark"
                    onClick={() => onOpenProject(project.slug)}
                  >
                    <span>View case study</span>
                    <SwapArrowCircle variant="up-right" />
                  </button>
                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="pill-btn pill-btn--outline"
                    >
                      <span>GitHub / Link</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
