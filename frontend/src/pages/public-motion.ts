import { useState, useSyncExternalStore, type PointerEvent } from 'react';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const motionKey = 'inheria-public-motion';

function subscribeToMotionPreference(update: () => void) {
  reducedMotion.addEventListener('change', update);
  return () => reducedMotion.removeEventListener('change', update);
}

export function usePublicMotion() {
  const reduced = useSyncExternalStore(subscribeToMotionPreference, () => reducedMotion.matches);
  const [choice, setChoice] = useState<boolean | null>(() => {
    try {
      const saved = sessionStorage.getItem(motionKey);
      if (saved === 'on') return true;
      if (saved === 'off') return false;
    } catch { /* The switch also works when browser storage is unavailable. */ }
    return null;
  });
  const enabled = choice ?? !reduced;
  function toggle() {
    setChoice(!enabled);
    try { sessionStorage.setItem(motionKey, enabled ? 'off' : 'on'); } catch { /* Keep the in-page choice. */ }
  }
  return { enabled, toggle };
}

export function trackPointerGlow(event: PointerEvent<HTMLElement>, tilt = false) {
  const card = event.currentTarget;
  if (event.pointerType !== 'mouse' || !card.closest('[data-public-motion="on"]') || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const rect = card.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width;
  const y = (event.clientY - rect.top) / rect.height;
  card.style.setProperty('--glow-x', `${x * 100}%`);
  card.style.setProperty('--glow-y', `${y * 100}%`);
  if (tilt) {
    card.style.setProperty('--preview-rx', `${(0.5 - y) * 4}deg`);
    card.style.setProperty('--preview-ry', `${(x - 0.5) * 5}deg`);
  }
}
