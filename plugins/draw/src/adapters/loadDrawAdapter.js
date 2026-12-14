// Picks the adapter for the map provider at runtime. Engine packages replace this module at
// build time with their engine's version (for example ./openlayers/loadDrawAdapter.js),
// so other engines are never referenced.

/** @import { DrawAdapter, DrawAdapterOptions, DrawMapProvider } from '../types.js' */
/** @import { MaplibreMapProvider } from './maplibre/types.js' */
/** @import { OLMapProvider } from './openlayers/types.js' */
/** @import { OLDrawAdapterOptions } from './openlayers/OLDrawAdapter.js' */

/**
 * @param {DrawMapProvider} mapProvider
 * @param {DrawAdapterOptions} options
 * @returns {Promise<DrawAdapter>}
 */
export const loadDrawAdapter = async (mapProvider, options) => {
  switch (mapProvider.name) {
    case 'MapLibreProvider': {
      const { MaplibreDrawAdapter } = await import(
        /* webpackChunkName: "im-draw-ml-adapter" */ './maplibre/MaplibreDrawAdapter.js'
      )
      // Cast: the provider's name says it is the MapLibre provider
      return new MaplibreDrawAdapter(
        /** @type {MaplibreMapProvider} */ (
          /** @type {unknown} */ (mapProvider)
        ),
        options
      )
    }
    case 'OpenLayersProvider': {
      const { OLDrawAdapter } = await import(
        /* webpackChunkName: "im-draw-ol-adapter" */ './openlayers/OLDrawAdapter.js'
      )
      // Casts: the provider's name says it is the OpenLayers provider. The adapter's own type for the
      // symbol registry accepts a null map style, which the app's symbol registry does not declare.
      return new OLDrawAdapter(
        /** @type {OLMapProvider} */ (/** @type {unknown} */ (mapProvider)),
        /** @type {OLDrawAdapterOptions} */ (options)
      )
    }
    default:
      throw new Error(
        `No draw adapter available for map provider "${mapProvider.name}"`
      )
  }
}
