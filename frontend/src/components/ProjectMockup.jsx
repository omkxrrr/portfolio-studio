export function ProjectMockup({ project }) {
  const { bg, accent } = project.palette;

  return (
    <div className="project-mockup-wrap" style={{ background: bg }}>
      <div className="project-mockup-inner">
        {project.image ? (
          <img
            src={project.image}
            alt={`${project.title} showcase mockup`}
            className="project-mockup-photo"
            loading="lazy"
          />
        ) : null}

        <div className="mockup-browser-overlay">
          <div className="mockup-browser-bar">
            <div className="mockup-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <span className="mockup-domain">{project.slug}.studio</span>
            <span className="mockup-platform" style={{ color: accent }}>{project.platform}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
