import SketchViewModel from '@arcgis/core/widgets/Sketch/SketchViewModel.js'
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer.js'

/** @import { UpdateOptions } from '@arcgis/core/widgets/Sketch/types.js' */
/** @import { EventBus } from '../../../src/types.js' */
/** @import { DrawEsGraphicsLayer, DrawEsMapProvider, DrawEsPluginState } from './types.js' */

/**
 * Creates the sketch view model and adds the plugin's two graphics layers to the map.
 *
 * @param {Object} options
 * @param {DrawEsMapProvider} options.mapProvider
 * @param {DrawEsPluginState} [options.pluginState] - passed by DrawInit but not used
 * @param {EventBus} [options.eventBus] - passed by DrawInit but not used
 * @returns {{
 *   sketchViewModel: SketchViewModel,
 *   emptySketchLayer: DrawEsGraphicsLayer,
 *   sketchLayer: DrawEsGraphicsLayer
 * }}
 */
export const createSketchViewModel = ({ mapProvider }) => {
  const { view } = mapProvider

  // Casts: a graphics layer's collection has an items array at runtime (see CollectionWithItems)
  const sketchLayer = /** @type {DrawEsGraphicsLayer} */ (
    new GraphicsLayer({ id: 'sketchLayer' })
  )
  view.map.add(sketchLayer)

  const emptySketchLayer = /** @type {DrawEsGraphicsLayer} */ (
    new GraphicsLayer({ id: 'emptySketchLayer' })
  )
  view.map.add(emptySketchLayer)

  const sketchViewModel = new SketchViewModel({
    view,
    layer: emptySketchLayer,
    // Cast: updateOnGraphicClick is a SketchViewModel property, not an update option, so ArcGIS
    // ignores it here
    defaultUpdateOptions: /** @type {UpdateOptions} */ ({
      tool: 'reshape',
      updateOnGraphicClick: false,
      multipleSelectionEnabled: false,
      toggleToolOnClick: false,
      highlightOptions: {
        enabled: false
      }
    })
  })

  return {
    sketchViewModel,
    emptySketchLayer,
    sketchLayer
  }
}
