// /plugins/frame/index.js
import './frame.scss'

/**
 * @import { PluginDescriptor, PluginManifest } from '../../../src/types.js'
 */

/**
 * The frame's shape and size. Each value falls back to the plugin options, then the default.
 *
 * @typedef {Object} FrameConfig
 *
 * @property {number} [aspectRatio=1]
 * The frame's width divided by its height. `2` is twice as wide as it is tall.
 *
 * @property {string} [mobileWidth='300px']
 * Maximum width of the frame on mobile.
 *
 * @property {string} [tabletWidth='360px']
 * Maximum width of the frame on tablet.
 *
 * @property {string} [desktopWidth='400px']
 * Maximum width of the frame on desktop.
 */

/**
 * Options for the frame plugin: the default frame config, and manifest overrides.
 *
 * @typedef {FrameConfig & { manifest?: Partial<PluginManifest> }} FramePluginOptions
 */

/**
 * The frame plugin's methods, available on the plugin once the map is ready.
 *
 * @typedef {Object} FramePluginMethods
 *
 * @property {(featureId: string, config?: FrameConfig) => void} addFrame
 * Show a frame over the centre of the map, for the user to position by moving the map. Done emits
 * `frame:done` with the framed area as a polygon feature with this ID.
 *
 * @property {(feature: import('geojson').Feature, config?: FrameConfig) => void} editFeature
 * Show a frame fitted to an existing feature, with the feature's aspect ratio.
 */

/**
 * The frame plugin. Its methods are added once the map is ready.
 *
 * @typedef {PluginDescriptor & FramePluginMethods} FramePlugin
 */

/**
 * Creates the frame plugin, which adds a regular shaped frame to the map, for the user to position
 * an area by moving the map, e.g. to make a report or draw a feature.
 *
 * @param {FramePluginOptions} [options]
 * @returns {FramePlugin}
 */
export default function createPlugin(options = {}) {
  // Cast: the methods are added when the map is ready (see PluginInits.jsx)
  return /** @type {FramePlugin} */ ({
    ...options,
    id: 'frame',
    load: async () => {
      const module = (
        await import(/* webpackChunkName: "im-frame-plugin" */ './manifest.js')
      ).manifest
      return module
    }
  })
}
