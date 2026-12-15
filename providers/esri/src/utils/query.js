import VectorTileLayer from '@arcgis/core/layers/VectorTileLayer.js'

/**
 * @import EsriMap from '@arcgis/core/Map.js'
 * @import MapView from '@arcgis/core/views/MapView.js'
 * @import SceneView from '@arcgis/core/views/SceneView.js'
 * @import Geometry from '@arcgis/core/geometry/Geometry.js'
 * @import { SymbolUnion } from '@arcgis/core/symbols/types.js'
 * @import { GraphicHit } from '@arcgis/core/views/types.js'
 */

/**
 * A vector tile layer hit returned by `queryVectorTileFeatures()`.
 *
 * @typedef {Object} VectorTileHit
 * @property {string} layerId
 * @property {string} layerTitle
 * @property {string} type - The layer type, `'vector-tile'`.
 * @property {Geometry | null | undefined} geometry - Usually a point representing the symbol.
 * @property {SymbolUnion | null | undefined} symbol - Symbol information (colour, style, etc.).
 */

/**
 * Query VectorTileLayers at a screen point and return an array of "feature-like" objects.
 * @param {MapView|SceneView} view
 * @param {{x: number, y: number}} screenPoint - pixel coordinates relative to the view container
 * @returns {Promise<VectorTileHit[]>} Array of objects with info about each vector tile layer hit
 */
export async function queryVectorTileFeatures(view, screenPoint) {
  if (!view || !screenPoint) {
    return []
  }

  // Get all VectorTileLayers in the map (the provider always creates its view with a map)
  const vectorTileLayers = /** @type {EsriMap} */ (view.map).layers.filter(
    (layer) => layer instanceof VectorTileLayer
  )

  if (!vectorTileLayers.length) {
    return []
  }

  // Perform hit test including only vector tile layers
  const hitResults = await view.hitTest(screenPoint, {
    include: vectorTileLayers.toArray()
  })

  // Map results into a consistent array
  // Only vector tile layers are included, and their hits are graphic hits
  return /** @type {GraphicHit[]} */ (hitResults.results).map((result) => ({
    layerId: result.layer.id,
    layerTitle: result.layer.title || result.layer.id,
    type: result.layer.type, // 'vectortile'
    geometry: result.graphic.geometry, // usually a point representing the symbol
    symbol: result.graphic.symbol // symbol info (color, style, etc.)
    // Note: feature attributes are not exposed by the Esri SDK
  }))
}
