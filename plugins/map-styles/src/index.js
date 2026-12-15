// /plugins/map-styles/index.js
import './mapStyles.scss'

/**
 * @import { MapStyleConfig, PluginApiMethod, PluginDescriptor, PluginManifest } from '../../../src/types.js'
 */

/**
 * Options for the map styles plugin.
 *
 * @typedef {Object} MapStylesPluginOptions
 *
 * @property {MapStyleConfig[]} mapStyles
 * The basemap styles to choose from. Each style appears as an option in the style switcher.
 *
 * @property {Partial<PluginManifest>} [manifest]
 * Overrides for the plugin's buttons, panels and controls, matched by `id`. See
 * {@link PluginDescriptor.manifest}.
 */

/**
 * The map styles plugin descriptor. `handlesMapStyle` tells the core that this plugin sets the map
 * style.
 *
 * @typedef {PluginDescriptor & Partial<MapStylesPluginOptions> & {
 *   handlesMapStyle: boolean,
 *   api: Record<string, PluginApiMethod>
 * }} MapStylesPlugin
 */

/**
 * Creates the map styles plugin, which adds a control for switching between basemap styles and,
 * where the map provider supports it, changing the map size. The chosen style and size are saved
 * in `localStorage`. It has no methods.
 *
 * @param {Partial<MapStylesPluginOptions>} [options]
 * @returns {MapStylesPlugin}
 */
export default function createPlugin({ manifest, mapStyles } = {}) {
  return {
    id: 'mapStyles',
    manifest,
    mapStyles,
    load: async () => {
      const module = (
        await import(
          /* webpackChunkName: "im-map-styles-plugin" */ './manifest.js'
        )
      ).manifest
      return module
    },
    handlesMapStyle: true,
    api: {}
  }
}
