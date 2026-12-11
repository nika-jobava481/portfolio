let frame = 0;

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * Eased scroll to a section. Done in JS because the browser's own smooth scrolling is
 * switched off when the OS asks for reduced motion (e.g. Windows "Animation effects" off),
 * which makes nav links teleport. Any wheel/touch/key input from the user cancels it.
 */
export function scrollToSection(id: string): void {
  const el = document.getElementById(id);
  if (!el) return;

  const start = scrollY;
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  const max = document.documentElement.scrollHeight - innerHeight;
  const target = Math.max(0, Math.min(el.getBoundingClientRect().top + scrollY - margin, max));
  const distance = target - start;
  history.replaceState(null, '', '#' + id);
  if (Math.abs(distance) < 2) return;

  const duration = Math.min(1100, 450 + Math.abs(distance) * 0.12);
  const t0 = performance.now();
  cancelAnimationFrame(frame);

  const cancel = () => {
    cancelAnimationFrame(frame);
    removeEventListener('wheel', cancel);
    removeEventListener('touchstart', cancel);
    removeEventListener('keydown', cancel);
  };
  addEventListener('wheel', cancel, { passive: true });
  addEventListener('touchstart', cancel, { passive: true });
  addEventListener('keydown', cancel);

  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / duration);
    // 'instant' overrides the CSS scroll-behavior so each frame isn't animated twice
    scrollTo({ top: start + distance * easeInOutCubic(p), behavior: 'instant' });
    if (p < 1) frame = requestAnimationFrame(step);
    else cancel();
  };
  frame = requestAnimationFrame(step);
}
