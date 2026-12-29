/** Follows the scroll: progress lines, scene counter, current menu item, and text that rises into place. */
export function mountStory(page: HTMLElement) {
  const lines = page.querySelectorAll<HTMLElement>('.page-progress,.hud-line');
  const count = page.querySelector<HTMLElement>('.hud-count');
  const scenes = [...page.querySelectorAll<HTMLElement>('[data-scene]')];
  const links = [...page.querySelectorAll<HTMLAnchorElement>('.header a[href^="#"]')];
  let request = 0;
  let shown = -1;

  function update() {
    request = 0;
    const limit = document.documentElement.scrollHeight - window.innerHeight;
    const done = limit > 0 ? Math.min(1, Math.max(0, window.scrollY / limit)) : 0;
    lines.forEach(line => { line.style.transform = `scaleX(${done.toFixed(4)})`; });
    const middle = window.innerHeight * 0.55;
    let current = 0;
    scenes.forEach((scene, index) => { if (scene.getBoundingClientRect().top < middle) current = index; });
    if (current === shown) return;
    shown = current;
    if (count) count.textContent = `${String(current + 1).padStart(2, '0')} / ${String(scenes.length).padStart(2, '0')}`;
    page.classList.toggle('at-end', current === scenes.length - 1);
    const section = scenes[current].closest('section[id],footer[id]')?.id;
    for (const link of links) {
      if (section && link.hash === `#${section}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  const schedule = () => { request ||= requestAnimationFrame(update); };

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.remove('waiting'); observer.unobserve(entry.target); }
  }, { rootMargin: '0px 0px -18% 0px' });
  // Only text that is still below the fold waits; whatever is on screen stays put.
  for (const copy of page.querySelectorAll('.act-copy')) {
    if (copy.getBoundingClientRect().top > window.innerHeight * 0.9) { copy.classList.add('waiting'); observer.observe(copy); }
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  update();
  return () => {
    cancelAnimationFrame(request);
    observer.disconnect();
    page.querySelectorAll('.waiting').forEach(copy => copy.classList.remove('waiting'));
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
  };
}
