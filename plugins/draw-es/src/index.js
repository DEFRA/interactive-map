// /plugins/draw-es/index.js

/**
 * @import { Feature, Polygon } from 'geojson'
 * @import { PluginDescriptor, PluginManifest } from '../../../src/types.js'
 */

/**
 * Options for the Esri draw plugin.
 *
 * @typedef {Object} DrawEsPluginOptions
 *
 * @property {Partial<PluginManifest>} [manifest]
 * Overrides for the plugin's buttons, panels and controls, matched by `id`. See
 * {@link PluginDescriptor.manifest}.
 */

/**
 * How `addFeature` checks a geometry before it's drawn.
 *
 * @typedef {Object} DrawEsSimplifyOptions
 *
 * @property {boolean} [simplify=true] - Simplifies a geometry that isn't simple, such as one that crosses itself. It isn't drawn if it can't be simplified.
 * @property {boolean} [allowHoles=false] - Draws a geometry with more than one ring, such as a polygon with holes.
 */

/**
 * The Esri draw plugin's methods, available on the plugin after the `draw:ready` event.
 *
 * @typedef {Object} DrawEsPluginMethods
 *
 * @property {(featureId: string) => void} newPolygon
 * Start drawing a new polygon with this ID. When it's finished, it opens for reshaping until Done is
 * pressed.
 *
 * @property {(featureId: string) => void} editFeature
 * Open a polygon for reshaping.
 *
 * @property {(feature: Feature<Polygon>, simplifyOptions?: DrawEsSimplifyOptions) => { success: boolean }} addFeature
 * Add a polygon to the map without a draw session. `success` is `false` if the geometry couldn't be drawn.
 *
 * @property {(featureId: string) => void} deleteFeature
 * Remove a polygon from the map.
 */

/**
 * The Esri draw plugin. Its methods are added once the map is ready.
 *
 * @typedef {PluginDescriptor & DrawEsPluginMethods} DrawEsPlugin
 */

/**
 * Creates the Esri draw plugin, which lets users draw and reshape polygons.
 *
 * @param {DrawEsPluginOptions} [options]
 * @returns {DrawEsPlugin}
 */
export default function createPlugin(options = {}) {
  // Cast: the methods are added when the map is ready (see PluginInits.jsx)
  return /** @type {DrawEsPlugin} */ ({
    ...options,
    id: 'draw',
    load: async () => {
      // Cast: the manifest's API methods take the plugin's own context, in which the plugin's state is set
      const module = /** @type {PluginManifest} */ (
        /** @type {unknown} */ (
          (
            await import(
              /* webpackChunkName: "im-draw-es-plugin" */ './manifest.js'
            )
          ).manifest
        )
      )
      return module
    }
  })
}
