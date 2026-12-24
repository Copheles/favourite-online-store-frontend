/**
 * Fixed sidebar from landscape tablet (lg / 1024px) up.
 * Portrait tablet and phones keep the overlay drawer.
 */
export const DESKTOP_LAYOUT_MIN_PX = 1024;

export const desktopLayoutQuery = `(min-width: ${DESKTOP_LAYOUT_MIN_PX}px)`;

export function isDesktopLayoutViewport(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia(desktopLayoutQuery).matches;
}