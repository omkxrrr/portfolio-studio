import { useEffect, useState } from 'react';

const SCRAMBLE_CHARS = 'OMKARXDEV';

export function Preloader({ brandWordmark = 'OMKAR', onReveal }) {
  const [progress, setProgress] = useState(0);
  const [scramble, setScramble] = useState('OMKXR');
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (gone) {
      onReveal?.();
      return;
    }

    const target = 'OMKAR';
    const durationMs = 1120;
    const startTime = performance.now();
    let rafId = 0;
    let revealTimer = 0;
    let removeTimer = 0;

    const tick = (now) => {
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / durationMs);
      // Smooth cubic ease-out progression from 0 to 100
      const eased = 1 - Math.pow(1 - rawT, 3);
      const pct = Math.round(eased * 100);
      setProgress(pct);

      const resolved = Math.floor(eased * target.length);
      const mixed = target
        .split('')
        .map((ch, idx) =>
          idx < resolved ? ch : SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)]
        )
        .join('');
      setScramble(rawT >= 0.96 ? target : mixed);

      if (rawT < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setProgress(100);
        setScramble(target);
        revealTimer = window.setTimeout(() => {
          setLeaving(true);
          // Start hero choreography slightly as the curtain opens so motion blends seamlessly
          window.setTimeout(() => onReveal?.(), 170);
          removeTimer = window.setTimeout(() => setGone(true), 860);
        }, 160);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(revealTimer);
      clearTimeout(removeTimer);
    };
  }, [gone, onReveal]);

  if (gone) return null;

  const letters = brandWordmark.toUpperCase().split('');

  return (
    <div className={`ldr-stage ${leaving ? 'is-leaving' : ''}`} aria-hidden="true">
      <div className="ldr-curtain-accent" />
      <div className="ldr">
        <div className="ldr-aurora" />

        <div className="ldr-top">
          <span className="ldr-w">
            <i className="ldr-dot" />
            <b>{scramble} · STUDIO</b>
          </span>
          <span className="ldr-coords">PUNE · IN · DEV &amp; CREATIVE</span>
          <span className="ldr-n">{String(progress).padStart(3, '0')}%</span>
        </div>

        <div className="ldr-center">
          <div className="ldr-kicker">
            <span>JAVA · REACT · CONTENT STUDIO</span>
          </div>

          <div className="ldr-word">
            {letters.map((char, idx) => (
              <span
                key={`${char}-${idx}`}
                style={{ '--sibling-index': idx + 1 }}
                className="is-up"
              >
                {char}
              </span>
            ))}
          </div>

          <div className={`ldr-rule ${progress > 22 ? 'is-wide' : ''}`} />
        </div>

        <div className="ldr-bottom">
          <div className="ldr-meta-row">
            <span>LOADING PORTFOLIO</span>
            <span>READY WHEN YOU ARE</span>
          </div>
          <div className="ldr-bar">
            <i style={{ transform: `scaleX(${progress / 100})` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
