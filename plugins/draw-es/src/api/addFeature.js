import { createGraphic } from '../graphic.js'

/**
 * @import { Feature } from 'geojson'
 * @import { PluginContext } from '../../../../src/types.js'
 */

/**
 * Add a polygon `GeoJSON.Feature` to the map.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {Feature} feature - The polygon to add.
 * @param {{ simplify?: boolean, allowHoles?: boolean }} [simplifyOptions] - How the geometry is checked before it's drawn.
 * @param {boolean} [simplifyOptions.simplify=true] - Simplifies a geometry that isn't simple, such as one that crosses itself. It isn't drawn if it can't be simplified.
 * @param {boolean} [simplifyOptions.allowHoles=false] - Draws a geometry with more than one ring, such as a polygon with holes.
 * @returns {{ success: boolean }} `success` is `false` if the geometry couldn't be drawn.
 */
export const addFeature = ({ pluginState, mapState, mapProvider, services }, feature, simplifyOptions = {}) => {
  const { dispatch } = pluginState
  const { mapStyle } = mapState
  const { sketchViewModel, sketchLayer, emptySketchLayer } = mapProvider
  const { eventBus } = services

  const graphic = createGraphic(feature.id, feature.geometry.coordinates, mapStyle.mapColorScheme, simplifyOptions)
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
