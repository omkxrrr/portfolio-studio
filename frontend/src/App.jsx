import { useEffect, useRef, useState } from 'react';
import { PORTFOLIO_DATA } from './data/portfolioData';
import { SocialGlyph, StudioPortraitIllustration, SwapArrowCircle } from './components/Icons';
import { ProjectMockup } from './components/ProjectMockup';
import { NavDrawer } from './components/NavDrawer';
import { ContactSection } from './components/ContactSection';
import { ResumeModal } from './components/ResumeModal';
import { Preloader } from './components/Preloader';
import { CustomCursor } from './components/CustomCursor';
import { WorksDeck } from './components/WorksDeck';
import { ServicesSection } from './components/ServicesSection';
import { ReelsShowcaseSection } from './components/ReelsShowcaseSection';
import { SocialHubSection } from './components/SocialHubSection';
import { FooterSection } from './components/FooterSection';

export default function App() {
  const [data, setData] = useState(PORTFOLIO_DATA);
  const [backendConnected, setBackendConnected] = useState(false);
  const [heroRevealed, setHeroRevealed] = useState(false);
  const [route, setRoute] = useState({ view: 'home', slug: null, platform: 'All' });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [showFloatingHeader, setShowFloatingHeader] = useState(false);
  const [lookOffset, setLookOffset] = useState({ x: 0, y: 0 });
  const [latticeOffset, setLatticeOffset] = useState({ x: 0, y: 0 });
  const [statementVisible, setStatementVisible] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const statementRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetch('/api/portfolio')
      .then((res) => (res.ok ? res.json() : null))
      .then((remote) => {
        if (!active || !remote) return;
        setData((prev) => ({
          ...prev,
          profile: { ...prev.profile, ...remote.profile },
          projects: Array.isArray(remote.projects) && remote.projects.length ? remote.projects : prev.projects,
        }));
        setBackendConnected(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setShowFloatingHeader(window.scrollY > 260);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const el = statementRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setStatementVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [route.view]);

  function handleHeroPointerMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setLookOffset({ x: Math.max(-1, Math.min(1, nx)), y: Math.max(-1, Math.min(1, ny)) });
  }

  function handleStatementPointerMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 38;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 24;
    setLatticeOffset({ x, y });
  }

  function navigateTo(view, options = {}) {
    setRoute({
      view,
      slug: options.slug || null,
      platform: options.platform || 'All',
    });

    if (options.scrollTarget) {
      requestAnimationFrame(() => {
        document.getElementById(options.scrollTarget)?.scrollIntoView({ behavior: 'smooth' });
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  const { profile, platforms, summaryColumns, projects, services, process, faqs } = data;
  const featuredProjects = projects.filter((p) => p.featured);
  const filteredProjects =
    route.platform === 'All'
      ? projects
      : projects.filter(
          (p) =>
            p.platform.toLowerCase() === route.platform.toLowerCase() ||
            p.category.toLowerCase() === route.platform.toLowerCase()
        );
  const activeProject = projects.find((p) => p.slug === route.slug);

  const heroLetters = profile.brandWordmark.toUpperCase().split('');
  const leadWords = profile.statementHeadlineLead.split(' ');
  const accentWords = profile.statementHeadlineAccent.split(' ');

  return (
    <>
      <CustomCursor />
      <Preloader brandWordmark={profile.brandWordmark} onReveal={() => setHeroRevealed(true)} />

      {/* Sticky Floating Header (hidden when modals/drawer are open) */}
      <header className={`floating-header ${showFloatingHeader && !drawerOpen && !resumeOpen ? 'is-visible' : ''}`}>
        <div className="container floating-header-inner">
          <button
            type="button"
            className="floating-pill"
            onClick={() => navigateTo('home')}
            aria-label="Go to homepage"
          >
            <span className="brand-mark">{profile.brandWordmark}</span>
            {backendConnected && (
              <span className="status-dot" title="Java API connected" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            className="floating-pill"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
          >
            <span>Menu</span>
            <span aria-hidden="true">≡</span>
          </button>
        </div>
      </header>

      <NavDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onNavigate={(target) => {
          if (target === 'works') navigateTo('works');
          else if (target === 'services') navigateTo('home', { scrollTarget: 'services-section' });
          else if (target === 'about') navigateTo('home', { scrollTarget: 'about-section' });
          else if (target === 'contact') navigateTo('home', { scrollTarget: 'contact-section' });
          else navigateTo('home');
        }}
        profile={profile}
      />

      <ResumeModal open={resumeOpen} onClose={() => setResumeOpen(false)} profile={profile} />

      <main className="container">
        {route.view === 'project' && activeProject ? (
          <article style={{ paddingBlock: '2rem 4rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
              <button type="button" className="pill-btn pill-btn--outline" onClick={() => navigateTo('works')}>
                ← Back to all works
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
                <span className="mono-label">
                  {activeProject.platform} · {activeProject.year} · {activeProject.location}
                </span>
                {activeProject.repoUrl && (
                  <a
                    href={activeProject.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="pill-btn pill-btn--primary"
                  >
                    <span>Open GitHub / Live</span>
                    <SwapArrowCircle variant="up-right" />
                  </a>
                )}
              </div>
            </div>

            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2.4rem, 5vw, 4rem)', margin: '0 0 0.75rem', letterSpacing: '-0.03em' }}>
              {activeProject.title}
            </h1>
            <p style={{ fontSize: '1.25rem', color: 'var(--ink-secondary)', maxWidth: '58ch', marginBottom: '2rem' }}>
              {activeProject.subtitle}
            </p>

            <ProjectMockup project={activeProject} />

            <div className="summary-grid" style={{ marginTop: '2.5rem' }}>
              <div className="summary-col">
                <h3>Overview</h3>
                <p>{activeProject.summary}</p>
              </div>
              <div className="summary-col">
                <h3>Deliverables</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {activeProject.deliverables.map((item) => (
                    <span key={item} className="tag-chip">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
              <div className="summary-col">
                <h3>Measured Outcome</h3>
                <p>{activeProject.outcome}</p>
              </div>
            </div>

            <ContactSection profile={profile} />
          </article>
        ) : route.view === 'works' ? (
          <section style={{ paddingBlock: '2rem 4rem' }}>
            <div className="section-header-row">
              <div>
                <button type="button" className="pill-btn pill-btn--outline" onClick={() => navigateTo('home')} style={{ marginBottom: '1.25rem' }}>
                  ← Back home
                </button>
                <div className="mono-label">Portfolio Archive · {projects.length} Builds &amp; Studios</div>
                <h1 className="section-title">Selected &amp; GitHub Works</h1>
              </div>

              <div className="platform-pills" style={{ marginBottom: 0 }}>
                {['All', ...platforms.map((p) => p.name)].map((plat) => (
                  <button
                    key={plat}
                    type="button"
                    className={`platform-pill ${route.platform === plat ? 'is-active' : ''}`}
                    onClick={() => setRoute((prev) => ({ ...prev, platform: plat }))}
                  >
                    {plat}
                  </button>
                ))}
              </div>
            </div>

            <div className="projects-stack">
              {filteredProjects.map((project) => (
                <article key={project.slug} className="project-card reveal-on-scroll">
                  <div className="wkc-img" data-cursor="case" onClick={() => navigateTo('project', { slug: project.slug })}>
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
                    <h2 className="project-title">{project.title}</h2>
                    <p className="project-subtitle">{project.subtitle}</p>
                    <div className="project-metric-row">
                      <span className="project-metric-num">{project.metric}</span>
                      <span className="project-metric-unit">{project.metricUnit}</span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
                      <button
                        type="button"
                        className="pill-btn pill-btn--dark"
                        onClick={() => navigateTo('project', { slug: project.slug })}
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
                </article>
              ))}
            </div>
          </section>
        ) : (
          <>
            {/* 1. HERO SECTION */}
            <section
              className={`hero-wrap ahw ${heroRevealed ? 'is-in' : ''}`}
              aria-label="Introduction"
              onPointerMove={handleHeroPointerMove}
              onPointerLeave={() => setLookOffset({ x: 0, y: 0 })}
            >
              <div className="hero-frame">
                <div className="hero-visual-panel">
                  <div className="ah-glow" aria-hidden="true" />
                  <div className="hero-sheen" aria-hidden="true" />

                  <div className="ah-name" aria-hidden="true">
                    {heroLetters.map((char, idx) => (
                      <span key={`${char}-${idx}`} className="ah-clip">
                        <span style={{ transitionDelay: `${idx * 45}ms` }}>{char}</span>
                      </span>
                    ))}
                  </div>

                  <div className="hero-portrait-box ah-cut">
                    <div className="hero-orbit-ring" aria-hidden="true" />
                    <StudioPortraitIllustration lookOffset={lookOffset} />
                  </div>

                  <div className="hero-visual-footer">
                    <div className="hero-role ah-stagger-3">{profile.role}</div>
                    <div className="hero-cta-row ah-stagger-4">
                      <button
                        type="button"
                        className="pill-btn pill-btn--dark"
                        onClick={() =>
                          document.getElementById('works-section')?.scrollIntoView({ behavior: 'smooth' })
                        }
                      >
                        <span>View my work</span>
                        <SwapArrowCircle variant="right" />
                      </button>

                      <button
                        type="button"
                        className="pill-btn pill-btn--ghost-light"
                        onClick={() =>
                          document.getElementById('contact-section')?.scrollIntoView({ behavior: 'smooth' })
                        }
                      >
                        <span>Get in touch</span>
                      </button>
                    </div>

                    <div className="hero-proof ah-stagger-5">
                      <span className="hero-proof-badge">{profile.socialProofCount}</span>
                      <span>{profile.socialProofText}</span>
                    </div>

                    <div className="hero-social-strip ah-stagger-5" aria-label="Social channels">
                      {(profile.socials || []).map((soc, idx) => (
                        <a
                          key={soc.id}
                          href={soc.url}
                          target="_blank"
                          rel="noreferrer"
                          className="hero-social-chip"
                          style={{ '--sibling-index': idx + 1 }}
                          aria-label={`${soc.platform}: ${soc.title}`}
                          title={`${soc.platform} (${soc.title})`}
                        >
                          <SocialGlyph id={soc.id} size={15} />
                          <span>{soc.id === 'linkedin' ? 'LinkedIn' : soc.title}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="hero-info-card ah-panel">
                  <nav className="top-nav ah-stagger-2" aria-label="Primary navigation">
                    <span className="brand-mark">{profile.brandFull}</span>
                    <div className="top-nav-links">
                      <button type="button" className="nav-link-btn wipe-link" onClick={() => navigateTo('works')}>
                        Work
                      </button>
                      <button
                        type="button"
                        className="nav-link-btn wipe-link"
                        onClick={() =>
                          document.getElementById('services-section')?.scrollIntoView({ behavior: 'smooth' })
                        }
                      >
                        Services
                      </button>
                      <button
                        type="button"
                        className="nav-link-btn wipe-link"
                        onClick={() =>
                          document.getElementById('about-section')?.scrollIntoView({ behavior: 'smooth' })
                        }
                      >
                        Experience
                      </button>
                      <button
                        type="button"
                        className="nav-link-btn wipe-link"
                        onClick={() =>
                          document.getElementById('contact-section')?.scrollIntoView({ behavior: 'smooth' })
                        }
                      >
                        Contact
                      </button>
                    </div>
                  </nav>

                  <div className="ah-stagger-3">
                    <h1 className="hero-pitch-title">
                      {profile.heroHeadline.split(' ').map((word, idx) => (
                        <span key={`${word}-${idx}`} className="hero-word-clip">
                          <span style={{ '--sibling-index': idx + 1 }}>{word}&nbsp;</span>
                        </span>
                      ))}
                    </h1>
                    <p className="hero-pitch-desc">{profile.heroIntro}</p>

                    <ul className="highlight-list">
                      {profile.highlights.map((item, idx) => (
                        <li key={item} style={{ '--sibling-index': idx + 1 }}>
                          <span className="highlight-dot" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="cv-mini-card ah-stagger-4">
                    <div>
                      <div className="availability-pill">
                        <span className="status-dot ah-ping" aria-hidden="true" />
                        <span>
                          {profile.location} ·{' '}
                          <span className="no-wrap">{profile.phone}</span>
                        </span>
                      </div>
                      <div style={{ fontWeight: 700, marginTop: '0.25rem' }}>
                        Software &amp; Marketing Résumé
                      </div>
                      <div className="mono-label">B.Tech CSE · JSPM University</div>
                    </div>

                    <button
                      type="button"
                      className="pill-btn pill-btn--primary"
                      onClick={() => setResumeOpen(true)}
                    >
                      <span>View CV</span>
                      <SwapArrowCircle variant="up-right" />
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. STATEMENT & PLATFORMS */}
            <section
              ref={statementRef}
              className={`section-block ${statementVisible ? 'stmt-in' : ''}`}
              aria-labelledby="statement-heading"
            >
              <div className="statement-box" onPointerMove={handleStatementPointerMove}>
                <div
                  className="statement-lattice"
                  style={{
                    transform: `translate3d(${latticeOffset.x}px, ${latticeOffset.y}px, 0)`,
                  }}
                  aria-hidden="true"
                />

                <h2 id="statement-heading" className="statement-headline">
                  {leadWords.map((word, idx) => (
                    <span key={`lead-${idx}`} className="wd-clip">
                      <span className="wd" style={{ transitionDelay: `${idx * 42}ms` }}>
                        {word}&nbsp;
                      </span>
                    </span>
                  ))}
                  <span className="stmt-accent">
                    {accentWords.map((word, idx) => (
                      <span key={`acc-${idx}`} className="wd-clip">
                        <span
                          className="wd"
                          style={{ transitionDelay: `${(leadWords.length + idx) * 42}ms` }}
                        >
                          {word}&nbsp;
                        </span>
                      </span>
                    ))}
                  </span>
                </h2>

                <div className="platform-pills" role="list" aria-label="Platforms and stacks">
                  {platforms.map((item) => (
                    <button
                      key={item.name}
                      type="button"
                      className="platform-pill"
                      onClick={() => navigateTo('works', { platform: item.name })}
                    >
                      <span>{item.name}</span>
                      <span className="platform-count">{item.count}</span>
                    </button>
                  ))}
                </div>

                <div className="summary-grid">
                  {summaryColumns.map((col) => (
                    <div key={col.label} className="summary-col">
                      <h3>{col.label}</h3>
                      <p>{col.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 3. STICKY STACKING SELECTED WORK DECK */}
            <WorksDeck
              projects={featuredProjects}
              onOpenProject={(slug) => navigateTo('project', { slug })}
              onOpenAll={() => navigateTo('works')}
            />

            {/* 4. SERVICES */}
            <ServicesSection
              services={services}
              onBook={() =>
                document.getElementById('contact-section')?.scrollIntoView({ behavior: 'smooth' })
              }
            />

            {/* 5. PROCESS */}
            <section className="section-block reveal-on-scroll" aria-labelledby="process-heading">
              <div className="section-header-row">
                <div>
                  <span className="mono-label">Workflow</span>
                  <h2 id="process-heading" className="section-title">
                    From kickoff to production
                  </h2>
                </div>
              </div>

              <div className="process-grid">
                {process.map((item) => (
                  <article
                    key={item.step}
                    className="process-card"
                    style={{ backgroundColor: item.tone }}
                  >
                    {item.image && (
                      <img
                        src={item.image}
                        alt=""
                        className="process-bg-img"
                        loading="lazy"
                        aria-hidden="true"
                      />
                    )}
                    <div className="process-scrim" aria-hidden="true" />
                    <div className="process-content">
                      <div className="process-step-meta">
                        <span>{item.step}</span>
                        <span>{item.duration}</span>
                      </div>
                      <div>
                        <h3>{item.title}</h3>
                        <p>{item.description}</p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* 6. EXPERIENCE, ABOUT & RÉSUMÉ */}
            <section id="about-section" className="section-block reveal-on-scroll" aria-labelledby="about-heading">
              <div className="about-grid">
                <div className="about-portrait-card" style={{ paddingBottom: avatarFailed ? 0 : '1.75rem' }}>
                  {!avatarFailed ? (
                    <img
                      src={profile.avatarUrl}
                      alt={profile.fullName}
                      onError={() => setAvatarFailed(true)}
                      style={{
                        width: '100%',
                        aspectRatio: '1 / 1',
                        objectFit: 'cover',
                        objectPosition: 'center top',
                        borderRadius: '18px',
                        backgroundColor: '#ffffff',
                      }}
                    />
                  ) : (
                    <StudioPortraitIllustration />
                  )}
                </div>

                <div>
                  <span className="mono-label">About · {profile.location} · {profile.handle}</span>
                  <h2 id="about-heading" className="about-quote">
                    &ldquo;{profile.aboutQuote}&rdquo;
                  </h2>
                  <p style={{ color: 'var(--ink-secondary)', fontSize: '1.05rem', maxWidth: '54ch' }}>
                    {profile.aboutBio}
                  </p>

                  <div style={{ display: 'grid', gap: '0.85rem', marginTop: '1.5rem' }}>
                    {profile.experience.map((exp) => (
                      <div
                        key={exp.role}
                        style={{
                          padding: '1rem 1.2rem',
                          borderRadius: 'var(--radius-md)',
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                          <strong>{exp.role} · {exp.company}</strong>
                          <span className="mono-label">{exp.period}</span>
                        </div>
                        <p style={{ margin: '0.4rem 0 0', fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                          {exp.highlights[0]}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="resume-dark-card">
                <div>
                  <span className="mono-label" style={{ color: 'var(--accent-soft)' }}>
                    Education &amp; Hackathons
                  </span>
                  <h3 className="resume-degree-title">
                    {profile.education.degree}
                  </h3>
                  <p style={{ color: 'var(--ink-on-dark-muted)', margin: '0 0 0.35rem' }}>
                    {profile.education.institution} · {profile.education.years}
                  </p>
                  <p style={{ color: 'var(--ink-on-dark-muted)', margin: '0 0 1.15rem', fontSize: '0.9rem' }}>
                    Top 10 Finalist: HackOverFlow (Mumbai) &amp; Techathon (Pune)
                  </p>
                  <div className="tool-pills">
                    {profile.tools.map((tool) => (
                      <span key={tool} className="tool-pill">
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="pill-btn pill-btn--primary"
                    onClick={() => setResumeOpen(true)}
                  >
                    <span>Open full CV</span>
                    <SwapArrowCircle variant="up-right" />
                  </button>
                  <a
                    href={profile.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="pill-btn pill-btn--ghost-light"
                  >
                    <span>GitHub @omkxrrr</span>
                  </a>
                </div>
              </div>
            </section>

            {/* 7. SOCIAL & CONTENT HUB */}
            <SocialHubSection socials={profile.socials} />

            {/* 8. SHOT & EDITED REELS + LONG VIDEOS SHOWCASE */}
            <ReelsShowcaseSection
              longVideos={profile.longVideos}
              reels={profile.reels}
              driveUrl={profile.reelsDriveUrl}
              youtubeUrl={profile.youtubeUrl}
            />

            {/* 8. FAQ ACCORDION */}
            <section className="section-block reveal-on-scroll" aria-labelledby="faq-heading">
              <div className="section-header-row">
                <div>
                  <span className="mono-label">FAQ</span>
                  <h2 id="faq-heading" className="section-title">
                    Questions, answered
                  </h2>
                </div>
                <a href={profile.whatsappUrl} target="_blank" rel="noreferrer" className="pill-btn pill-btn--outline">
                  <span>WhatsApp {profile.phone}</span>
                  <SwapArrowCircle variant="right" />
                </a>
              </div>

              <div className="accordion">
                {faqs.map((item) => (
                  <details key={item.question}>
                    <summary>{item.question}</summary>
                    <p className="faq-answer">{item.answer}</p>
                  </details>
                ))}
              </div>
            </section>

            {/* 8. BOTTOM CTA */}
            <section className="section-block reveal-on-scroll" style={{ paddingBottom: '1rem' }}>
              <div className="cta-banner">
                <div className="cta-zigzag" aria-hidden="true" />
                <div>
                  <h2>
                    Let&apos;s build something <span>fast &amp; unforgettable.</span>
                  </h2>
                  <button
                    type="button"
                    className="pill-btn pill-btn--primary"
                    onClick={() =>
                      document.getElementById('contact-section')?.scrollIntoView({ behavior: 'smooth' })
                    }
                  >
                    <span>Start a project</span>
                    <SwapArrowCircle variant="right" />
                  </button>
                </div>

                <div className="cta-meta">
                  <div className="availability-pill" style={{ color: '#ffffff' }}>
                    <span className="status-dot ah-ping" aria-hidden="true" />
                    {profile.availability}
                  </div>
                  <a
                    href={`mailto:${profile.email}`}
                    className="wipe-link"
                    style={{ fontSize: '1.1rem', fontWeight: 700 }}
                  >
                    {profile.email}
                  </a>
                  <span style={{ color: 'var(--accent-soft)', fontFamily: 'var(--font-mono)', fontSize: '0.88rem' }}>
                    {profile.phone} · {profile.location}
                  </span>
                </div>
              </div>
            </section>

            {/* 9. CONTACT FORM SECTION */}
            <ContactSection profile={profile} />
          </>
        )}
      </main>

      <FooterSection profile={profile} services={services} onNavigate={navigateTo} />
    </>
  );
}
