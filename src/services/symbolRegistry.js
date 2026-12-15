import { getValueForStyle } from '../utils/getValueForStyle.js'
import {
  symbolDefaults,
  pin,
  circle,
  square,
  hexagon,
  triangle,
  diamond,
  graphics,
  DEFAULT_SYMBOL_VIEWBOX
} from '../config/symbolConfig.js'
import { getSymbolStyleColors, getSymbolScale } from '../utils/symbolUtils.js'
import { THEME_COLORS } from '../config/mapTheme.js'
import { rasteriseToImageData } from '../utils/rasteriseToImageData.js'
import { hashString } from '../utils/hashString.js'
import { createImageDataCache } from '../utils/imageDataCache.js'
import {
  composeSymbolDef,
  applyAnchorOverride,
  scaleSvgSymbolDef,
  renderComposed,
  renderTemplate
} from './symbolComposer.js'

/**
 * @import { MapStyleConfig, MarkerOptions, PathSymbolDef, SizedPathSymbolDef, SizedSymbolDef, SvgSymbolDef,
 *   SymbolDef, SymbolDefaults, SymbolStyle } from '../types.js'
 */

/** @typedef {'normal' | 'active' | 'selected'} SymbolVariant */

/**
 * The map's symbol defaults: the built-in defaults with the constructor's `symbolDefaults` over them.
 *
 * @typedef {SymbolDefaults & typeof symbolDefaults} MergedSymbolDefaults
 */

/**
 * How to size a symbol definition.
 *
 * @typedef {Object} SymbolSizeOptions
 * @property {string} [viewBox] - viewBox override. SVG-template symbols only.
 * @property {'small' | 'medium' | 'large'} [size] - The size. Defaults to the map's default size.
 * @property {[number, number]} [anchor] - Anchor override.
 */

/**
 * Resolves a symbol's SVG for one variant.
 *
 * @callback ResolveSymbolFn
 * @param {SymbolDef | undefined} symbolDef
 * @param {Record<string, unknown> | null | undefined} styleColors
 * @param {MapStyleConfig | null | undefined} mapStyle
 * @returns {string}
 */

/**
 * A symbol variant's resolved SVG and image id.
 *
 * @typedef {{ symbolDef: SizedSymbolDef, resolvedContent: string, imageId: string }} ResolvedSymbolImage
 */

/**
 * The registry members that the shared symbol image methods read through `this`.
 *
 * @typedef {Object} SymbolImageContext
 * @property {() => MergedSymbolDefaults} getDefaults
 * @property {(id: string) => SymbolDef | undefined} get
 * @property {ResolveSymbolFn} resolve
 * @property {ResolveSymbolFn} resolveActive
 * @property {ResolveSymbolFn} resolveSelected
 * @property {(symbolDef: SymbolDef, styleColors: Record<string, unknown>, mapStyle: MapStyleConfig,
 *   variant: SymbolVariant) => string} resolveVariant
 * @property {(style: SymbolStyle, mapStyle: MapStyleConfig, variant: SymbolVariant,
 *   pixelRatio: number) => ResolvedSymbolImage | null} resolveSymbolImage
 * @property {(style: SymbolStyle, mapStyle: MapStyleConfig, variant: SymbolVariant,
 *   pixelRatio: number) => string | null} getSymbolImageId
 * @property {(style: SymbolStyle) => SizedSymbolDef | undefined} getSymbolDef
 * @property {(symbolDef: SymbolDef, options?: SymbolSizeOptions) => SizedSymbolDef} getSizedSymbolDef
 */

// Shared by every registry: imageId → ImageData. Every style or pixel-ratio change brings new
// ids, so it's bounded.
const IMAGE_DATA_CACHE_SIZE = 256
const imageDataCache = createImageDataCache(IMAGE_DATA_CACHE_SIZE)

// The viewBox is part of the id: it sets the rasterised image's size, so the same SVG content at
// two viewBoxes (e.g. symbolSvgContent with different symbolViewBox values) is two images.
/**
 * @param {string} prefix
 * @param {string} resolvedSvg
 * @param {string} viewBox
 * @param {number} pixelRatio
 * @returns {string}
 */
const imageIdFor = (prefix, resolvedSvg, viewBox, pixelRatio) => {
  const content = `${viewBox}|${resolvedSvg}`
  return `symbol-${prefix}${hashString(content)}-${pixelRatio}x`
}

// Keys that are structural — not token values for SVG substitution
const STRUCTURAL = new Set([
  'id',
  'svg',
  'viewBox',
  'anchor',
  'symbol',
  'svgContent',
  'size',
  'symbolSvgContent',
  'symbolSize',
  'path',
  'bounds',
  'anchorPoint',
  'graphicCentre',
  'bodyBox',
  'transform',
  'scale'
])

// Each symbol image variant: the resolve method that draws it, and its image id prefix
/** @type {Record<SymbolVariant, { resolveWith: 'resolve' | 'resolveActive' | 'resolveSelected', prefix: string }>} */
const SYMBOL_VARIANTS = {
  normal: { resolveWith: 'resolve', prefix: '' },
  active: { resolveWith: 'resolveActive', prefix: 'act-' },
  selected: { resolveWith: 'resolveSelected', prefix: 'sel-' }
}

const POINT_LENGTH = 2
const BOX_LENGTH = 4 // [x, y, width, height], and a viewBox's four values

/**
 * @param {unknown} value
 * @param {number} length
 * @returns {boolean}
 */
const isNumberList = (value, length) =>
  Array.isArray(value) &&
  value.length === length &&
  value.every(Number.isFinite)

// Built-in shape format — bounds, anchorPoint and graphicCentre are all required
/** @param {PathSymbolDef} symbolDef */
const validatePathSymbolDef = ({ id, bounds, anchorPoint, graphicCentre }) => {
  if (!isNumberList(bounds, BOX_LENGTH)) {
    throw new TypeError(
      `symbolRegistry.register: symbol "${id}" has a "path" but no valid "bounds" ([x, y, width, height])`
    )
  }
  if (
    !isNumberList(anchorPoint, POINT_LENGTH) ||
    !isNumberList(graphicCentre, POINT_LENGTH)
  ) {
    throw new TypeError(
      `symbolRegistry.register: symbol "${id}" has a "path" but no valid "anchorPoint" and "graphicCentre" ([x, y])`
    )
  }
}

/** @param {SymbolDef} symbolDef */
const validateSvgSymbolDef = ({ id, svg, viewBox, anchor }) => {
  if (typeof svg !== 'string' || !svg) {
    throw new TypeError(
      `symbolRegistry.register: symbol "${id}" needs an "svg" template`
    )
  }
  if (
    typeof viewBox !== 'string' ||
    viewBox.trim().split(/[\s,]+/).length !== BOX_LENGTH
  ) {
    throw new TypeError(
      `symbolRegistry.register: symbol "${id}" needs a "viewBox" ('minX minY width height')`
    )
  }
  if (anchor !== undefined && !isNumberList(anchor, POINT_LENGTH)) {
    throw new TypeError(
      `symbolRegistry.register: symbol "${id}" has an invalid "anchor" — expected [x, y] in 0–1`
    )
  }
}

// Fails fast with a message naming the symbol, rather than a crash at render time.
/** @param {SymbolDef} symbolDef */
const validateSymbolDef = (symbolDef) => {
  if (typeof symbolDef?.id !== 'string' || !symbolDef.id) {
    throw new TypeError('symbolRegistry.register: a symbol needs a string "id"')
  }
  if (symbolDef.path) {
    validatePathSymbolDef(symbolDef)
  } else {
    validateSvgSymbolDef(symbolDef)
  }
}

/**
 * @param {SymbolDef} symbolDef
 * @param {Record<string, string>} values
 * @returns {string}
 */
function renderSymbol(symbolDef, values) {
  if (symbolDef.path) {
    // Accept an unsized (registered) built-in def too, rendering it at medium. A def with a
    // transform has been sized by composeSymbolDef.
    const sized = symbolDef.transform
      ? /** @type {SizedPathSymbolDef} */ (symbolDef)
      : composeSymbolDef(symbolDef, 1)
    return renderComposed(sized, values)
  }
  // A def without a path is an SVG template symbol, which validateSymbolDef has checked has an svg
  return renderTemplate(/** @type {string} */ (symbolDef.svg), values)
}

// selectedColor and activeColor are map style concerns — always injected from mapStyle, never from cascade.

/**
 * @param {SymbolDef | undefined} symbolDef
 * @param {Record<string, unknown>} markerValues
 * @param {MapStyleConfig | null | undefined} mapStyle
 * @param {Partial<SymbolDefaults>} constructorDefaults
 * @returns {Record<string, string>}
 */
function resolveValues(symbolDef, markerValues, mapStyle, constructorDefaults) {
  const mapStyleId = mapStyle?.id
  const symbolTokens = Object.fromEntries(
    Object.entries(symbolDef || {}).filter(([k]) => !STRUCTURAL.has(k))
  )
  const constructorTokens = Object.fromEntries(
    Object.entries(constructorDefaults).filter(([k]) => !STRUCTURAL.has(k))
  )
  const defined = Object.fromEntries(
    Object.entries(markerValues).filter(([, v]) => v != null)
  )
  /** @type {Record<string, unknown>} */
  const merged = {
    ...symbolDefaults,
    ...constructorTokens,
    ...symbolTokens,
    ...defined
  }
  // haloColor, selectedColor and activeColor are map style concerns — always injected from mapStyle, never from the cascade
  const scheme =
    THEME_COLORS[mapStyle?.mapColorScheme ?? 'light'] ?? THEME_COLORS.light
  merged.haloColor = mapStyle?.haloColor ?? scheme.haloColor
  merged.selectedColor = mapStyle?.selectedColor ?? scheme.selectedColor
  merged.activeColor = mapStyle?.activeColor ?? scheme.activeColor
  if (typeof merged.graphic === 'string' && graphics[merged.graphic]) {
    merged.graphic = graphics[merged.graphic]
  }
  // Token values are colours or numbers, or maps of them by map style id. getValueForStyle returns
  // null for any other value. Every use of a resolved value turns it into a string.
  return Object.fromEntries(
    Object.entries(merged).map(([token, value]) => [
      token,
      String(
        getValueForStyle(
          /** @type {string | number | Record<string, string | number> | null} */ (
            value
          ),
          mapStyleId
        ) ?? ''
      )
    ])
  )
}

// Sizing, variants, image ids, rasterising and the key symbol. They read the registry only through
// `this` (its symbols, defaults and resolve methods), so every registry shares them.
const symbolImageMethods = {
  /**
   * Returns the symbol definition for marker options, sized for their `size` — with the `viewBox` and
   * `anchor` for that size. Reads `svgContent` or `symbol`, `size`, `viewBox` and `anchor`, each falling
   * back to the map's {@link getDefaults defaults}.
   *
   * @this {SymbolImageContext}
   * @param {MarkerOptions} options - The marker's options.
   * @returns {SizedSymbolDef | undefined} The sized symbol definition, or `undefined` when neither `svgContent` nor `symbol` names a known symbol.
   */
  getMarkerSymbolDef(options) {
    const defaults = this.getDefaults()
    const svgContent = options.svgContent || defaults.svgContent
    const baseDef = svgContent
      ? { svg: svgContent }
      : this.get(options.symbol || defaults.symbol)
    if (!baseDef) {
      return undefined
    }
    return this.getSizedSymbolDef(baseDef, {
      viewBox: options.viewBox || defaults.viewBox,
      size: options.size ?? defaults.size,
      anchor: options.anchor ?? defaults.anchor
    })
  },

  /**
   * Resolves a symbol's SVG for the named variant: `'normal'` ({@link resolve}), `'active'` ({@link
   * resolveActive}) or `'selected'` ({@link resolveSelected}).
   *
   * @this {SymbolImageContext}
   * @param {SymbolDef} symbolDef - The symbol definition, e.g. from {@link getSymbolDef}.
   * @param {Record<string, unknown>} styleColors - Token values, overriding the symbol's and the map's defaults.
   * @param {MapStyleConfig} mapStyle - The current map style, which provides `selectedColor`, `activeColor` and `haloColor`.
   * @param {'normal' | 'active' | 'selected'} variant - Which variant to resolve.
   * @returns {string} The resolved SVG.
   */
  resolveVariant(symbolDef, styleColors, mapStyle, variant) {
    const { resolveWith } = SYMBOL_VARIANTS[variant] ?? SYMBOL_VARIANTS.normal
    return this[resolveWith](symbolDef, styleColors, mapStyle)
  },

  /**
   * Returns `{ svg, viewBox }` for a dataset style's symbol as drawn in the map key: always at
   * `'medium'` size, and in the page's colour scheme (`mapStyle.appColorScheme`) rather than the map's.
   *
   * @this {SymbolImageContext}
   * @param {SymbolStyle} style - A dataset style.
   * @param {MapStyleConfig} mapStyle - The current map style, which provides `selectedColor`, `activeColor` and `haloColor`.
   * @returns {{ svg: string, viewBox: string } | null} The symbol, or `null` when the style has no known symbol.
   */
  getKeySymbol(style, mapStyle) {
    const symbolDef = this.getSymbolDef({ ...style, symbolSize: 'medium' })
    if (!symbolDef) {
      return null
    }
    const keyMapStyle = {
      ...mapStyle,
      mapColorScheme: mapStyle?.appColorScheme ?? 'light'
    }
    return {
      svg: this.resolve(symbolDef, getSymbolStyleColors(style), keyMapStyle),
      viewBox: symbolDef.viewBox
    }
  },

  /**
   * A symbol variant's resolved SVG and image id, from the hash of that SVG, its viewBox and the
   * pixel ratio.
   *
   * @this {SymbolImageContext}
   * @param {SymbolStyle} style
   * @param {MapStyleConfig} mapStyle
   * @param {'normal'|'active'|'selected'} variant
   * @param {number} pixelRatio
   * @returns {ResolvedSymbolImage|null}
   */
  resolveSymbolImage(style, mapStyle, variant, pixelRatio) {
    const symbolDef = this.getSymbolDef(style)
    if (!symbolDef) {
      return null
    }
    const { prefix } = SYMBOL_VARIANTS[variant] ?? SYMBOL_VARIANTS.normal
    const resolvedContent = this.resolveVariant(
      symbolDef,
      getSymbolStyleColors(style),
      mapStyle,
      variant
    )
    return {
      symbolDef,
      resolvedContent,
      imageId: imageIdFor(
        prefix,
        resolvedContent,
        symbolDef.viewBox,
        pixelRatio
      )
    }
  },

  /**
   * A deterministic image id for one variant of a symbol, without rasterising it.
   *
   * @this {SymbolImageContext}
   * @param {SymbolStyle} style
   * @param {MapStyleConfig} mapStyle - Current map style config (provides id, selectedColor, haloColor)
   * @param {'normal'|'active'|'selected'} variant
   * @param {number} pixelRatio - Device pixel ratio × map size scale factor
   * @returns {string|null}
   */
  getSymbolImageId(style, mapStyle, variant, pixelRatio) {
    return (
      this.resolveSymbolImage(style, mapStyle, variant, pixelRatio)?.imageId ??
      null
    )
  },

  /**
   * The image ids of all three variants of a symbol, without rasterising them.
   *
   * @this {SymbolImageContext}
   * @param {SymbolStyle} style
   * @param {MapStyleConfig} mapStyle
   * @param {number} pixelRatio - Device pixel ratio × map size scale factor
   * @returns {{ normal: string, active: string, selected: string }|null} null for an unknown symbol
   */
  getSymbolImageIds(style, mapStyle, pixelRatio) {
    const normal = this.getSymbolImageId(style, mapStyle, 'normal', pixelRatio)
    if (!normal) {
      return null
    }
    // The symbol is known, as its normal variant has an id, so the other variants have ids too
    return {
      normal,
      active: /** @type {string} */ (
        this.getSymbolImageId(style, mapStyle, 'active', pixelRatio)
      ),
      selected: /** @type {string} */ (
        this.getSymbolImageId(style, mapStyle, 'selected', pixelRatio)
      )
    }
  },

  /**
   * Returns the symbol definition for a dataset or draw style, sized for its `symbolSize` — with the
   * `viewBox` and `anchor` for that size. Pass the result to the `resolve` methods.
   *
   * Reads the style's `symbol` or `symbolSvgContent`, `symbolSize`, `symbolViewBox` and `symbolAnchor`.
   * Marker options drop the `symbol` prefix (`svgContent`, `size`, `viewBox`, `anchor`); for those, use
   * {@link getMarkerSymbolDef}.
   *
   * @this {SymbolImageContext}
   * @param {SymbolStyle} style - A dataset or draw style.
   * @returns {SizedSymbolDef | undefined} The sized symbol definition, or `undefined` when the style has no known symbol.
   */
  getSymbolDef(style) {
    const baseDef = style.symbolSvgContent
      ? { svg: style.symbolSvgContent }
      : style.symbol && this.get(style.symbol)
    if (!baseDef) {
      return undefined
    }
    return this.getSizedSymbolDef(baseDef, {
      viewBox: style.symbolViewBox,
      size: style.symbolSize,
      anchor: style.symbolAnchor
    })
  },

  /**
   * Sizes a definition from {@link get `get()`} (or `{ svg }` for inline content) directly. Built-in
   * symbols are drawn at the size's scale with fixed-width rings; SVG-template symbols are scaled as a
   * whole.
   *
   * @param {SymbolDef} symbolDef - A registered definition, or `{ svg }` for inline content.
   * @param {Object} [options] - How to size it.
   * @param {string} [options.viewBox] - viewBox override. SVG-template symbols only.
   * @param {'small' | 'medium' | 'large'} [options.size] - The size. Defaults to the map's default size.
   * @param {[number, number]} [options.anchor] - Anchor override, as described in [Symbol Config: `anchor`](./symbol-config.md#anchor).
   * @returns {SizedSymbolDef} The sized definition, with the `viewBox` and `anchor` for that size.
   * @this {SymbolImageContext}
   */
  getSizedSymbolDef(symbolDef, { viewBox, size, anchor } = {}) {
    const scale = getSymbolScale(size ?? this.getDefaults().size)
    const sized = symbolDef.path
      ? composeSymbolDef(symbolDef, scale)
      : // A def without a path is an SVG template symbol
        scaleSvgSymbolDef(
          /** @type {SvgSymbolDef} */ (symbolDef),
          viewBox ?? symbolDef.viewBox ?? DEFAULT_SYMBOL_VIEWBOX,
          scale
        )
    return applyAnchorOverride(sized, anchor)
  },

  /**
   * Rasterises one variant of a symbol to ImageData, for a map provider to register.
   * Results are cached by imageId so identical symbols are only rendered once.
   *
   * @this {SymbolImageContext}
   * @param {SymbolStyle} style - Dataset or marker config with symbol properties
   * @param {MapStyleConfig} mapStyle - Current map style config
   * @param {'normal'|'active'|'selected'} variant
   *   - `'normal'`   — no rings (default display)
   *   - `'active'`   — both rings (keyboard cursor, yellow + black)
   *   - `'selected'` — selected ring only (black)
   * @param {number} pixelRatio - Device pixel ratio × map size scale factor
   * @returns {Promise<{imageId: string, imageData: ImageData}|null>}
   */
  async rasteriseSymbolImage(style, mapStyle, variant, pixelRatio) {
    const resolved = this.resolveSymbolImage(
      style,
      mapStyle,
      variant,
      pixelRatio
    )
    if (!resolved) {
      return null
    }
    const {
      symbolDef: { viewBox },
      resolvedContent,
      imageId
    } = resolved

    let imageData = imageDataCache.get(imageId)
    if (!imageData) {
      const [, , width, height] = viewBox.split(' ').map(Number)
      // Render at pixelRatio× to keep icons crisp at the current device DPI and map size.
      // The provider registers it at the same pixelRatio, so it displays at its logical size.
      const svgString = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * pixelRatio}" height="${height * pixelRatio}" viewBox="${viewBox}">${resolvedContent}</svg>`
      imageData = await imageDataCache.rasteriseOnce(imageId, () =>
        rasteriseToImageData(svgString, width * pixelRatio, height * pixelRatio)
      )
    }

    return { imageId, imageData }
  }
}

/**
 * Creates a symbol registry: the built-in symbols plus any registered custom ones, and the
 * app's symbolDefaults. Each map instance has its own, so maps on the same page can register
 * different symbols and defaults.
 */
export const createSymbolRegistry = () => {
  /** @type {Map<string, SymbolDef>} */
  const symbols = new Map()
  /** @type {Partial<SymbolDefaults>} */
  let constructorDefaults = {}

  const registry = {
    /**
     * Set constructor-level defaults. Called automatically during app initialisation with the
     * `symbolDefaults` constructor config. Plugin authors do not normally need to call this.
     *
     * @param {Partial<SymbolDefaults> | null} [defaults] - The constructor's `symbolDefaults` config.
     */
    setDefaults(defaults) {
      constructorDefaults = defaults || {}
    },

    /**
     * Returns the map's merged defaults (hardcoded `symbolDefaults.js` + constructor overrides), including
     * both structural properties (`symbol`, `viewBox`, `anchor`) and token values.
     *
     * @returns {MergedSymbolDefaults} The merged defaults.
     */
    getDefaults() {
      return { ...symbolDefaults, ...constructorDefaults }
    },

    /**
     * Register a custom SVG-template symbol, such as one with several colours. Once registered it can be
     * referenced by ID via `MarkerOptions.symbol` or a dataset `style.symbol`. Throws if `id`, `svg` or
     * `viewBox` is missing, or `anchor` is invalid.
     *
     * Any other property of `symbolDef` is a default token value for this symbol, e.g.
     * `backgroundColor: '#1d70b8'`. `selectedColor` and `activeColor` are ignored here — they are always
     * derived from the active map style.
     *
     * The symbol's properties:
     * - `id` (`string`) - Unique symbol identifier.
     * - `svg` (`string`) - Inner SVG path content with `{{token}}` placeholders — see [SVG structure](./symbol-config.md#svg-structure).
     * - `viewBox` (`string`) - SVG viewBox, e.g. `'0 0 44 44'`. Anything drawn outside it is cut off.
     * - `anchor` (`[number, number]`, optional, default `[0.5, 0.5]`) - Normalised [x, y] anchor point within the viewBox.
     *
     * @param {SymbolDef & { id: string }} symbolDef - The symbol to register.
     */
    register(symbolDef) {
      validateSymbolDef(symbolDef)
      symbols.set(symbolDef.id, symbolDef)
    },

    /**
     * Returns the symbol definition for the given ID, or `undefined` if not registered.
     *
     * @param {string} id - The symbol's ID.
     * @returns {SymbolDef | undefined} The symbol definition.
     */
    get(id) {
      return symbols.get(id)
    },

    /**
     * Returns an array of all registered symbol definitions.
     *
     * @returns {SymbolDef[]} The symbol definitions.
     */
    list() {
      return [...symbols.values()]
    },

    /**
     * Clears all registered symbols (including built-ins). Mainly for testing purposes.
     */
    clear() {
      symbols.clear()
    },

    /**
     * Registers the built-in symbols. Called when the registry is created.
     */
    initialise() {
      this.register(pin)
      this.register(circle)
      this.register(square)
      this.register(hexagon)
      this.register(triangle)
      this.register(diamond)
    },

    /**
     * Resolves a symbol's SVG for **normal (unselected, inactive) rendering**. Both `{{selectedColor}}`
     * and `{{activeColor}}` are replaced with `'none'`, so neither ring is visible.
     *
     * @param {SymbolDef | undefined} symbolDef - The symbol definition, e.g. from {@link getSymbolDef}.
     * @param {Record<string, unknown> | null} [styleColors] - Token values, overriding the symbol's and the map's defaults.
     * @param {MapStyleConfig | null} [mapStyle] - The current map style, which provides `selectedColor`, `activeColor` and `haloColor`.
     * @returns {string} The resolved SVG.
     */
    resolve(symbolDef, styleColors, mapStyle) {
      const colors = resolveValues(
        symbolDef,
        styleColors || {},
        mapStyle,
        constructorDefaults
      )
      if (!symbolDef) {
        return ''
      }
      colors.selectedColor = 'none'
      colors.activeColor = 'none'
      return renderSymbol(symbolDef, colors)
    },

    /**
     * Resolves a symbol's SVG for **active (keyboard cursor) rendering**. Both `{{selectedColor}}` and
     * `{{activeColor}}` are live — the committed ring and the focus ring are both visible simultaneously,
     * so an active item always shows both rings regardless of whether it is also selected.
     *
     * @param {SymbolDef | undefined} symbolDef - The symbol definition, e.g. from {@link getSymbolDef}.
     * @param {Record<string, unknown> | null} [styleColors] - Token values, overriding the symbol's and the map's defaults.
     * @param {MapStyleConfig | null} [mapStyle] - The current map style, which provides `selectedColor`, `activeColor` and `haloColor`.
     * @returns {string} The resolved SVG.
     */
    resolveActive(symbolDef, styleColors, mapStyle) {
      const colors = resolveValues(
        symbolDef,
        styleColors || {},
        mapStyle,
        constructorDefaults
      )
      if (!symbolDef) {
        return ''
      }
      return renderSymbol(symbolDef, colors)
    },

    /**
     * Resolves a symbol's SVG for **committed-selection rendering**. `{{selectedColor}}` is live (the
     * black committed ring is visible) but `{{activeColor}}` is forced to `'none'` — use this when an item
     * is selected but not the current keyboard cursor.
     *
     * @param {SymbolDef | undefined} symbolDef - The symbol definition, e.g. from {@link getSymbolDef}.
     * @param {Record<string, unknown> | null} [styleColors] - Token values, overriding the symbol's and the map's defaults.
     * @param {MapStyleConfig | null} [mapStyle] - The current map style, which provides `selectedColor`, `activeColor` and `haloColor`.
     * @returns {string} The resolved SVG.
     */
    resolveSelected(symbolDef, styleColors, mapStyle) {
      const colors = resolveValues(
        symbolDef,
        styleColors || {},
        mapStyle,
        constructorDefaults
      )
      if (!symbolDef) {
        return ''
      }
      colors.activeColor = 'none'
      return renderSymbol(symbolDef, colors)
    },

    ...symbolImageMethods
  }

  registry.initialise()
  return registry
}
