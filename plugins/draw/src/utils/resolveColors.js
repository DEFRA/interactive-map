import { COLORS, SIZES } from '../defaults.js'
import { getValueForStyle } from './getValueForStyle.js'

/** @import { MapStyleConfig } from '../../../../src/types.js' */
/** @import { DrawColor, DrawPluginOptions } from '../index.js' */
/** @import { DrawColors } from '../types.js' */

/**
 * A colour key that the plugin options can override. snapMidpoint has a default colour but no option.
 *
 * @typedef {Exclude<keyof typeof COLORS, 'snapMidpoint'>} ColorKey
 */

/**
 * Resolve all draw colors for the given map style and plugin config overrides.
 * Shared by both adapters (MapLibre and OpenLayers) — they draw from the same
 * COLORS/SIZES palette (defaults.js), so a plugin-level override behaves
 * identically regardless of which map provider is in use.
 *
 * Values in pluginConfig may be plain strings or variant objects (e.g. { light: '...', dark: '...' }).
 * Variant resolution order: exact style ID match → color scheme → 'light' fallback → first value.
 *
 * @param {MapStyleConfig | null | undefined} mapStyle - Current map style object (has .id and .mapColorScheme)
 * @param {Omit<DrawPluginOptions, 'snapLayers'>} [pluginConfig] - Plugin-level user overrides (may override
 *   any COLORS key except snapMidpoint). Each adapter has its own type for snapLayers, so it is not read here.
 * @returns {DrawColors} Flat color values ready for use in each adapter's styles module
 */
export const resolveColors = (mapStyle, pluginConfig = {}) => {
  const scheme = mapStyle?.mapColorScheme ?? 'light'
  const styleId = mapStyle?.id ?? null
  /** @param {ColorKey} key */
  const resolveColor = (key) =>
    getValueForStyle(
      /** @type {DrawColor} */ (pluginConfig[key] ?? COLORS[key]),
      scheme,
      styleId
    )

  return {
    editStroke: resolveColor('editStroke'),
    editFill: resolveColor('editFill'),
    editVertex: resolveColor('editVertex'),
    editMidpoint: resolveColor('editMidpoint'),
    editActive: resolveColor('editActive'),
    editHalo: resolveColor('editHalo'),
    invalidStroke: resolveColor('invalidStroke'),
    splitValid: resolveColor('splitValid'),
    splitInvalid: resolveColor('splitInvalid'),
    shapeStroke: resolveColor('shapeStroke'),
    strokeWidth: pluginConfig.strokeWidth ?? SIZES.strokeWidth,
    shapeFill: resolveColor('shapeFill'),
    snapVertex: resolveColor('snapVertex'),
    snapEdge: resolveColor('snapEdge'),
    mapStyleId: styleId
  }
}
