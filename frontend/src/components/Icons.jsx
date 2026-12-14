export function ArrowUpRight({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M4.5 11.5L11.5 4.5M11.5 4.5H5.5M11.5 4.5V10.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ArrowRight({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3 8H13M13 8L8.5 3.5M13 8L8.5 12.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function InstagramIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.5" cy="6.5" r="1.15" fill="currentColor" />
    </svg>
  );
}

export function ReelCreatorIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3 9H21M8.5 4L10.5 9M14.5 4L16.5 9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M10.5 12.2L15.2 14.8L10.5 17.4V12.2Z" fill="currentColor" />
    </svg>
  );
}

export function LinkedInIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 10.5V16.5M8 7.5V7.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 16.5V12.8C12 11.4 13 10.5 14.3 10.5C15.6 10.5 16.5 11.4 16.5 12.8V16.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function YouTubeIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="2.5" y="5" width="19" height="14" rx="4.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M10.2 9.2L15.6 12L10.2 14.8V9.2Z" fill="currentColor" />
    </svg>
  );
}

export function GitHubIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2.5C6.75 2.5 2.5 6.75 2.5 12C2.5 16.2 5.22 19.76 9 21.02C9.48 21.1 9.65 20.82 9.65 20.57V18.8C7 19.38 6.44 17.68 6.44 17.68C6 16.58 5.37 16.28 5.37 16.28C4.5 15.68 5.44 15.7 5.44 15.7C6.4 15.76 6.91 16.68 6.91 16.68C7.76 18.14 9.15 17.72 9.7 17.48C9.78 16.86 10.03 16.44 10.31 16.2C8.19 15.96 5.96 15.14 5.96 11.48C5.96 10.44 6.33 9.58 6.94 8.92C6.84 8.68 6.51 7.7 7.03 6.38C7.03 6.38 7.83 6.12 9.65 7.35C10.41 7.14 11.21 7.03 12 7.03C12.79 7.03 13.59 7.14 14.35 7.35C16.17 6.12 16.97 6.38 16.97 6.38C17.49 7.7 17.16 8.68 17.06 8.92C17.67 9.58 18.04 10.44 18.04 11.48C18.04 15.15 15.81 15.96 13.68 16.19C14.03 16.49 14.34 17.09 14.34 18V20.57C14.34 20.82 14.51 21.11 15 21.02C18.78 19.76 21.5 16.2 21.5 12C21.5 6.75 17.25 2.5 12 2.5Z"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SocialGlyph({ id, size = 20 }) {
  if (id === 'medeology') return <ReelCreatorIcon size={size} />;
  if (id === 'instagram-personal') return <InstagramIcon size={size} />;
  if (id === 'youtube') return <YouTubeIcon size={size} />;
  if (id === 'linkedin') return <LinkedInIcon size={size} />;
  return <GitHubIcon size={size} />;
}

/**
 * Two stacked arrows inside a clipped circle: on hover, the first exits right
 * while the second enters from the left.
 */
export function SwapArrowCircle({ variant = 'right' }) {
  const Icon = variant === 'up-right' ? ArrowUpRight : ArrowRight;
  return (
    <span className="pill-btn-circle" aria-hidden="true">
      <span className="swap-arrow-track">
        <span className="swap-arrow-a">
          <Icon size={15} />
        </span>
        <span className="swap-arrow-b">
          <Icon size={15} />
        </span>
      </span>
    </span>
  );
}

/**
 * Custom illustrated poster artwork of Omkar Mede with subtle pointer-driven 3D tilt
 * and CTA hover lift.
 */
export function StudioPortraitIllustration({
  className = '',
  lookOffset = { x: 0, y: 0 },
  isGrin = false,
}) {
  const rotateY = (lookOffset.x * 6).toFixed(2);
  const rotateX = (-lookOffset.y * 5).toFixed(2);
  const shiftX = (lookOffset.x * 6).toFixed(2);
  const shiftY = (lookOffset.y * 4).toFixed(2);

  return (
    <div
      className={`hero-art-card ${isGrin ? 'is-active' : ''} ${className}`}
      style={{
        transform: `perspective(900px) translate3d(${shiftX}px, ${shiftY}px, 0) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${isGrin ? 1.03 : 1})`,
      }}
    >
      <img
        src="/images/omkar-hero-art.jpg"
        alt="Illustrated portrait artwork of Omkar Mede"
        className="hero-art-img"
      />
    </div>
  );
}
