import { useEffect, useRef, useState } from 'react';

export function CustomCursor() {
  const cursorRef = useRef(null);
  const [mode, setMode] = useState('dot'); // 'dot' | 'link' | 'case'
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches;
    const motionOk = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
    if (!fine || !motionOk) return;

    setEnabled(true);
    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let rafId = 0;

    function onPointerMove(e) {
      targetX = e.clientX;
      targetY = e.clientY;

      const el = e.target;
      if (el?.closest?.('[data-cursor="case"]')) {
        setMode('case');
      } else if (el?.closest?.('a, button, summary, [role="button"], input, select, textarea')) {
        setMode('link');
      } else {
        setMode('dot');
      }
    }

    function tick() {
      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      cancelAnimationFrame(rafId);
    };
  }, []);

  if (!enabled) return null;

  return (
    <div ref={cursorRef} className={`cur cur--${mode}`} aria-hidden="true">
      {mode === 'case' && <span className="cur-label">View case</span>}
    </div>
  );
}
