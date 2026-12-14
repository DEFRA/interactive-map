import { graphicToGeoJSON } from '../graphic.js'
import { removeSafeZone } from './removeSafeZone.js'

/**
 * @import Graphic from '@arcgis/core/Graphic.js'
 * @import Extent from '@arcgis/core/geometry/Extent.js'
 * @import Polygon from '@arcgis/core/geometry/Polygon.js'
 * @import { DrawEsApiContext } from '../types.js'
 */

/**
 * Reshape a polygon already added to the map, zooming to it.
 *
 * @param {DrawEsApiContext} context - Supplied by the map: callers don't pass it.
 * @param {string} featureId - ID of the polygon to reshape.
 */
export const editFeature = (
  { appState, pluginState, mapProvider },
  featureId
) => {
  const { dispatch } = pluginState
  const { sketchViewModel, sketchLayer, view } = mapProvider

  // Graphic must already exist on sketchLayer
  // Cast: the graphic exists, as above
  const graphic = /** @type {Graphic} */ (
    sketchLayer.graphics.items.find((g) => g.attributes.id === featureId)
  )

  // Fit view to extent of feature
  // Casts: the plugin's graphics are polygons, which have an extent
  const extent = /** @type {Extent} */ (
    /** @type {Polygon} */ (graphic.geometry).extent
  ).clone()

  // Reset view padding to avoid a dead zone around the feature that can't be edited.
  // Ensure that the safe zone inset is updated too, as they need to remain in sync.
  removeSafeZone(view, appState.dispatch)
  // increase the extents by a factor of 2 to add a margin around the feature
  extent.expand(2.0)
  // Move the map to the expanded extents of the feature
  view.goTo(extent)

  // Enter update mode
  sketchViewModel.layer = sketchLayer
  sketchViewModel.update(graphic, {
    tool: 'reshape',
    toggleToolOnClick: false,
    enableRotation: false,
    enableScaling: false
  })

  // Set original feature
  const feature = graphicToGeoJSON(graphic)
  dispatch({ type: 'SET_FEATURE', payload: { feature } })

  dispatch({ type: 'SET_MODE', payload: 'edit-feature' })
}
