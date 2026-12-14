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
