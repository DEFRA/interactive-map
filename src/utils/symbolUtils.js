import { SYMBOL_SIZES } from '../config/symbolConfig.js'
import { logger } from '../services/logger.js'

// Each unknown symbol size is reported once, rather than on every render
/** @type {Set<string>} */
const reportedSizes = new Set()
/** @param {string} text */
const quoted = (text) => `'${text}'`

// Symbol style props in a dataset style use the 'symbol' prefix to distinguish them from fill/stroke
// props at the same level. Any of them that isn't structural carries a token value, and the prefix
// is stripped before passing tokens to the registry (e.g. symbolAccentColor → accentColor).
const SYMBOL_PROP = /^symbol[A-Z]/
const STRUCTURAL_SYMBOL_PROPS = new Set([
  'symbolSvgContent',
  'symbolViewBox',
  'symbolAnchor',
  'symbolSize',
  'symbolDescription'
])

/**
 * Whether a dataset or draw style draws a symbol: a `symbol` id or inline `symbolSvgContent`.
 * @param {{ symbol?: unknown, symbolSvgContent?: unknown } | null} [style]
 * @returns {boolean}
 */
export const hasSymbol = (style) => !!(style?.symbol || style?.symbolSvgContent)

/**
 * Returns true if a marker item should render as a standalone label with no symbol.
 * Requires label content and at least one of symbol/svgContent to be explicitly null.
 * Undefined values fall through to render-time default symbol resolution.
 *
 * @param {{ label?: string | null, symbol?: string | null, svgContent?: string | null }} marker
 * @returns {boolean}
 */
export const isStandaloneLabel = (marker) => {
  if (!marker.label) {
    return false
  }
  if (marker.symbol || marker.svgContent) {
    return false
  }
  return marker.symbol === null || marker.svgContent === null
}

/**
 * Extracts token overrides from a dataset's flat symbol style props.
 * Strips the 'symbol' prefix to produce internal token names (e.g. symbolBackgroundColor → backgroundColor).
 * Returns an empty object when no symbol is configured.
 *
 * @template V
 * @param {Record<string, V>} dataset
 * @returns {Record<string, V>}
 */
export const getSymbolStyleColors = (dataset) => {
  if (!hasSymbol(dataset)) {
    return {}
  }
  /** @type {Record<string, V>} */
  const tokens = {}
  Object.entries(dataset).forEach(([key, value]) => {
    if (
      SYMBOL_PROP.test(key) &&
      !STRUCTURAL_SYMBOL_PROPS.has(key) &&
      value != null
    ) {
      // Strip 'symbol' prefix: symbolBackgroundColor → backgroundColor
      const tokenKey = key.charAt(6).toLowerCase() + key.slice(7) // NOSONAR
      tokens[tokenKey] = value
    }
  })
  return tokens
}

/**
 * Returns the scale factor for a symbol size ('small' | 'medium' | 'large'). Missing means
 * medium; an unknown value is warned about (once) and also treated as medium.
 * The one place a size becomes a number — extend here to accept other sizes or raw factors.
 *
 * @param {string | null} [size]
 * @returns {number}
 */
export const getSymbolScale = (size) => {
  if (size == null || Object.keys(SYMBOL_SIZES).includes(size)) {
    // A known size here, or null or undefined, which reads undefined and falls back to medium
    return (
      SYMBOL_SIZES[/** @type {keyof typeof SYMBOL_SIZES} */ (size)] ??
      SYMBOL_SIZES.medium
    )
  }
  if (!reportedSizes.has(size)) {
    reportedSizes.add(size)
    const expected = Object.keys(SYMBOL_SIZES).map(quoted).join(', ')
    logger.warn(
      `Unknown symbol size "${size}" — expected ${expected}. Using 'medium'.`
    )
  }
  return SYMBOL_SIZES.medium
}
