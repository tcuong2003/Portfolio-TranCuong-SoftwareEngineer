import { useEffect, useRef } from 'react';
import { Rotate3d } from 'lucide-react';

/** Full-screen 3D scene fixed behind the page. Decorative: every fact in it is also in the page text. */
export default function Stage({ hint }: { hint: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const label = useRef<HTMLDivElement>(null);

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
        if (current !== run || !canvas.current || !label.current) return;
        stop = createStage(canvas.current, label.current, reduced.matches);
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

  return <div className="stage" aria-hidden="true"><canvas ref={canvas} /><div className="drag-hint" ref={label}><Rotate3d size={15} /> <span>{hint}</span></div></div>;
}
