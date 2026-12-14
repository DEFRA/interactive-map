import { createGraphic } from '../graphic.js'

/**
 * @import { Feature, Polygon } from 'geojson'
 * @import { MapStyleConfig } from '../../../../src/types.js'
 * @import { DrawEsApiContext } from '../types.js'
 */

/**
 * Add a polygon `GeoJSON.Feature` to the map.
 *
 * @param {DrawEsApiContext} context - Supplied by the map: callers don't pass it.
 * @param {Feature<Polygon>} feature - The polygon to add.
 * @param {Object} [simplifyOptions] - How the geometry is checked before it's drawn.
 * @param {boolean} [simplifyOptions.simplify=true] - Simplifies a geometry that isn't simple, such as one that crosses itself. It isn't drawn if it can't be simplified.
 * @param {boolean} [simplifyOptions.allowHoles=false] - Draws a geometry with more than one ring, such as a polygon with holes.
 * @returns {{ success: boolean }} `success` is `false` if the geometry couldn't be drawn.
 */
export const addFeature = (
  { pluginState, mapState, mapProvider, services },
  feature,
  simplifyOptions = {}
) => {
  const { dispatch } = pluginState
  const { mapStyle } = mapState
  const { sketchViewModel, sketchLayer, emptySketchLayer } = mapProvider
  const { eventBus } = services

  // Cast: the map style is set before the map is ready, and the API is used after that
  const graphic = createGraphic(
    feature.id,
    feature.geometry.coordinates,
    /** @type {MapStyleConfig} */ (mapStyle).mapColorScheme,
    simplifyOptions
  )
  const result = {
    success: true
  }
  if (!graphic) {
    result.success = false
    // TODO - enhance the results with the specific reason the feature could not be added,
    // e.g. invalid geometry, unsupported geometry type, etc.
    return result
  }
  // Add the graphic to the layer
  sketchLayer.add(graphic)

  // Prevent selection with empty layer
  sketchViewModel.layer = emptySketchLayer

  // Store initial feature in plugin state
  dispatch({ type: 'SET_FEATURE', payload: { feature } })

  eventBus.emit('draw:add', feature)
  return result
}
