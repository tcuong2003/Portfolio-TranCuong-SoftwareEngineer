import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

/** Smooth wheel scrolling. */
export function mountMotion() {
  const lenis = new Lenis({ anchors: true, autoRaf: true, stopInertiaOnNavigate: true });
  return () => lenis.destroy();
}
