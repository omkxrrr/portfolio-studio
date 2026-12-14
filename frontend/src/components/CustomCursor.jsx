import { useEffect, useRef, useState } from 'react';

export function CustomCursor() {
  const cursorRef = useRef(null);
  const [mode, setMode] = useState('dot'); // 'dot' | 'link' | 'case'
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const canHover = () =>
      window.matchMedia('(pointer: fine) and (hover: hover)').matches && window.innerWidth > 960;

    if (!canHover()) return;

    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let rafId = 0;

    function onResize() {
      if (!canHover()) {
        setEnabled(false);
      }
    }

    function onPointerMove(e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (!canHover()) return;

      setEnabled(true);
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

    const motionOk = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
    if (!motionOk) return;

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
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
