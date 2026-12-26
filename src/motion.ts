import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

/** Smooth wheel scrolling, plus the progress line under the header. */
export function mountMotion(page: HTMLElement) {
  const line = page.querySelector<HTMLElement>('.page-progress');
  const lenis = new Lenis({ anchors: true, autoRaf: true, stopInertiaOnNavigate: true });
  const update = () => { if (line) line.style.transform = `scaleX(${lenis.limit ? lenis.scroll / lenis.limit : 0})`; };
  lenis.on('scroll', update);
  update();
  return () => {
    lenis.destroy();
    line?.style.removeProperty('transform');
  };
}
