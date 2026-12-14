/** @import { MapStyleConfig } from '../types.js' */

/**
 * @typedef {Object} ThemeColors
 * @property {string} haloColor
 * @property {string} selectedColor
 * @property {string} activeColor
 * @property {string} foregroundColor
 */

/**
 * Canonical colour values for light and dark map colour schemes.
 * These are the single source of truth for map overlay colours —
 * used both by the symbol SVG renderer (JS canvas) and injected as
 * CSS custom properties onto the app container for CSS-rendered elements.
 *
 * Per-style overrides take precedence: set `haloColor`, `selectedColor`, `activeColor`, or
 * `foregroundColor` directly on a `MapStyleConfig` to override these defaults.
 *
 * @type {Record<'light' | 'dark', ThemeColors>}
 */
export const THEME_COLORS = {
  light: {
    haloColor: '#ffffff',
    selectedColor: '#0b0c0c',
    activeColor: '#ffdd00',
    foregroundColor: '#0b0c0c'
  },
  dark: {
    haloColor: '#0b0c0c',
    selectedColor: '#ffffff',
    activeColor: '#ffdd00',
    foregroundColor: '#ffffff'
  }
}

/**
 * Resolves the three map overlay colours for the given map style,
 * falling back to the appropriate scheme defaults when not explicitly set.
 * Stored in `mapState.mapTheme` so plugins can read resolved values without
 * importing from core.
 *
 * @param {MapStyleConfig | null} [mapStyle]
 * @returns {ThemeColors}
 */
export const resolveMapTheme = (mapStyle) => {
  const scheme =
    THEME_COLORS[mapStyle?.mapColorScheme ?? 'light'] ?? THEME_COLORS.light
  return {
    haloColor: mapStyle?.haloColor ?? scheme.haloColor,
    selectedColor: mapStyle?.selectedColor ?? scheme.selectedColor,
    activeColor: mapStyle?.activeColor ?? scheme.activeColor,
    foregroundColor: mapStyle?.foregroundColor ?? scheme.foregroundColor
  }
}

/**
 * Converts a mapStyle's overlay colours into CSS custom properties,
 * falling back to the appropriate scheme defaults when not explicitly set.
 * Suitable for spreading directly into a React `style` prop.
 *
 * @param {MapStyleConfig | null} [mapStyle]
 * @returns {Record<string, string>} CSS custom property object
 */
export const getMapThemeVars = (mapStyle) => {
  const { haloColor, selectedColor, activeColor, foregroundColor } =
    resolveMapTheme(mapStyle)
  return {
    '--map-overlay-halo-color': haloColor,
    '--map-overlay-selected-color': selectedColor,
    '--map-overlay-active-color': activeColor,
    '--map-overlay-foreground-color': foregroundColor
  }
}
