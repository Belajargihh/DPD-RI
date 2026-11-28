'use client';

let activeRafId = 0;
let cleanupInterruptListeners: (() => void) | null = null;

function cancelActiveScroll() {
  if (activeRafId) {
    window.cancelAnimationFrame(activeRafId);
    activeRafId = 0;
  }
  if (cleanupInterruptListeners) {
    cleanupInterruptListeners();
    cleanupInterruptListeners = null;
  }
}

export function scrollToSection(sectionId: string, headerOffset = 84) {
  if (typeof window === 'undefined') return;

  cancelActiveScroll();

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const targetY =
    sectionId === 'beranda'
      ? 0
      : (() => {
          const el = document.getElementById(sectionId);
          if (!el) return null;
          return Math.max(0, el.getBoundingClientRect().top + window.scrollY - headerOffset);
        })();

  if (targetY === null) return;

  const nextUrl = sectionId === 'beranda' ? '/' : `/#${sectionId}`;
  if (window.location.pathname === '/') {
    window.history.replaceState(null, '', nextUrl);
  }

  if (prefersReduced) {
    window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior });
    return;
  }

  const startY = window.scrollY;
  const distance = targetY - startY;
  if (Math.abs(distance) < 4) return;

  // Snappy responsive duration — starts moving immediately on frame 1
  const duration = Math.min(620, Math.max(360, Math.abs(distance) * 0.22));
  const startTime = performance.now();

  const onUserInterrupt = () => cancelActiveScroll();
  window.addEventListener('wheel', onUserInterrupt, { passive: true, once: true });
  window.addEventListener('touchstart', onUserInterrupt, { passive: true, once: true });
  cleanupInterruptListeners = () => {
    window.removeEventListener('wheel', onUserInterrupt);
    window.removeEventListener('touchstart', onUserInterrupt);
  };

  // Ease-out quart: instant takeoff (zero delay) with silky deceleration
  function easeOutQuart(t: number) {
    return 1 - Math.pow(1 - t, 4);
  }

  function step(now: number) {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / duration);
    const nextY = startY + distance * easeOutQuart(progress);
    window.scrollTo({ top: nextY, behavior: 'instant' as ScrollBehavior });

    if (progress < 1) {
      activeRafId = window.requestAnimationFrame(step);
    } else {
      cancelActiveScroll();
    }
  }

  activeRafId = window.requestAnimationFrame(step);
}
