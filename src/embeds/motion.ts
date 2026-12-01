// Expand/collapse motion for mind map children: fade + 6px shift (transform/opacity only). Reduced motion → fade only.
import type { TransitionConfig } from 'svelte/transition'

const reduced = () =>
  document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches

export function grow(_node: Element, { axis = 'y' }: { axis?: 'x' | 'y' } = {}): TransitionConfig {
  if (reduced()) return { duration: 120, css: (t) => `opacity:${t}` }
  return {
    duration: 160,
    easing: (t) => 1 - Math.pow(1 - t, 3),
    css: (t, u) => `opacity:${t};transform:translate${axis === 'y' ? 'Y' : 'X'}(${-6 * u}px)`,
  }
}
