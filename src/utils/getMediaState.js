/**
 * Reads the user's colour scheme and motion preferences.
 *
 * @returns {{ preferredColorScheme: 'light' | 'dark', prefersReducedMotion: boolean }}
 */
export function getMediaState() {
  /** @type {'light' | 'dark'} */
  const preferredColorScheme = window.matchMedia('(prefers-color-scheme: dark)')
    .matches
    ? 'dark'
    : 'light'
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches

  return {
    preferredColorScheme,
    prefersReducedMotion
  }
}
