import { useEffect, useRef } from 'react';

/** Full-screen 3D scene fixed behind the page. Decorative: every fact in it is also in the page text. */
export default function Stage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const glow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let run = 0;
    let stop: (() => void) | undefined;
    const start = async () => {
      const current = ++run;
      stop?.();
      stop = undefined;
      try {
        const { createStage } = await import('./scene/stage');
        if (current !== run || !canvas.current || !glow.current) return;
        stop = createStage(canvas.current, glow.current, reduced.matches);
      } catch {
        document.documentElement.classList.add('no-webgl');
      }
    };
    void start();
    reduced.addEventListener('change', start);
    return () => {
      run += 1;
      reduced.removeEventListener('change', start);
      stop?.();
    };
  }, []);

  return <div className="stage" aria-hidden="true"><div className="stage-glow" data-at="0" ref={glow} /><canvas ref={canvas} /></div>;
}
