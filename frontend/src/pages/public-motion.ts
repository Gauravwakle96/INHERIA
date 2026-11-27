import type { PointerEvent } from 'react';

export function trackPointerGlow(event: PointerEvent<HTMLElement>, tilt = false) {
  if (event.pointerType !== 'mouse' || !matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
  const card = event.currentTarget;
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
