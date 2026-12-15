import { SNAP_ZOOM_IN_HINT_TEXT } from '../defaults.js'

/** @import { DrawPluginOptions } from '../index.js' */

/**
 * Whether the map is zoomed out below snapMinZoom, so snapping isn't available
 *
 * @param {Pick<DrawPluginOptions, 'snapMinZoom'> | null | undefined} pluginConfig
 * @param {number | null | undefined} zoom - the map's zoom
 * @returns {boolean}
 */
export const isBelowSnapMinZoom = (pluginConfig, zoom) =>
  typeof pluginConfig?.snapMinZoom === 'number' &&
  typeof zoom === 'number' &&
  zoom < pluginConfig.snapMinZoom

/**
 * The hint telling the user to zoom in to use snap
 *
 * @param {Pick<DrawPluginOptions, 'snapZoomInHintText'> | null | undefined} pluginConfig
 * @returns {string}
 */
export const getSnapHintText = (pluginConfig) =>
  pluginConfig?.snapZoomInHintText ?? SNAP_ZOOM_IN_HINT_TEXT
