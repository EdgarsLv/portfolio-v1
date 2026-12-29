export const prefersCalm = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const has3d = (): boolean => 'WebGL2RenderingContext' in window;
