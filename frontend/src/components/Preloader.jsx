import { useEffect, useState } from 'react';

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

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
    let step = 0;
    const totalSteps = 26;

    const timer = setInterval(() => {
      step += 1;
      const pct = Math.min(100, Math.round((step / totalSteps) * 100));
      setProgress(pct);

      const resolved = Math.floor((step / totalSteps) * target.length);
      const mixed = target
        .split('')
        .map((ch, idx) =>
          idx < resolved ? ch : SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)]
        )
        .join('');
      setScramble(mixed);

      if (step >= totalSteps) {
        clearInterval(timer);
        setScramble(target);
        setTimeout(() => {
          setLeaving(true);
          onReveal?.();
          setTimeout(() => setGone(true), 700);
        }, 180);
      }
    }, 32);

    return () => clearInterval(timer);
  }, [gone, onReveal]);

  if (gone) return null;

  const letters = brandWordmark.toUpperCase().split('');

  return (
    <div className={`ldr ${leaving ? 'is-leaving' : ''}`} aria-hidden="true">
      <div className="ldr-top">
        <span className="ldr-w">
          <i className="ldr-dot" />
          <b>{scramble} · DEV</b>
        </span>
        <span className="ldr-n">{String(progress).padStart(3, '0')}</span>
      </div>

      <div className="ldr-center">
        <div className="ldr-word">
          {letters.map((char, idx) => (
            <span
              key={`${char}-${idx}`}
              style={{ transitionDelay: `${idx * 45}ms` }}
              className="is-up"
            >
              {char}
            </span>
          ))}
        </div>
      </div>

      <div className="ldr-bar">
        <i style={{ transform: `scaleX(${progress / 100})` }} />
      </div>
    </div>
  );
}
