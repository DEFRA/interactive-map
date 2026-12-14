import * as simplifyOperator from '@arcgis/core/geometry/operators/simplifyOperator.js'
import { createGraphic, createSymbol, graphicToGeoJSON } from './graphic.js'

/** @import { Feature, Polygon as GeoJsonPolygon } from 'geojson' */
/** @import Graphic from '@arcgis/core/Graphic.js' */
/** @import Polygon from '@arcgis/core/geometry/Polygon.js' */
/** @import { CreateEvent, UndoEvent, UpdateEvent } from '@arcgis/core/widgets/Sketch/types.js' */
/** @import { EventBus, RegisteredButton } from '../../../src/types.js' */
/** @import { DrawEsGraphicsLayer, DrawEsPluginState, DrawEsReadyMapProvider } from './types.js' */

const MODE_CHANGE_DELAY = 50

/**
 * @typedef {Object} AttachEventsOptions
 * @property {DrawEsPluginState} pluginState
 * @property {DrawEsReadyMapProvider} mapProvider
 * @property {{ MAP_STYLE_CHANGE: string }} events - the app's event names
 * @property {EventBus} eventBus
 * @property {Record<string, RegisteredButton>} buttonConfig - the plugin's buttons, by ID
 * @property {'light' | 'dark'} [mapColorScheme] - the current map style's colour scheme
 */

/**
 * Attaches the sketch, view, event bus and button handlers.
 *
 * @param {AttachEventsOptions} options
 * @returns {(() => void) | null} a function that detaches them, or `null` if there is no sketch view model
 */
export function attachEvents({
  pluginState,
  mapProvider,
  events,
  eventBus,
  buttonConfig,
  mapColorScheme
}) {
  const { view, sketchViewModel, sketchLayer, emptySketchLayer } = mapProvider

  if (!sketchViewModel) {
    return null
  }

  const { drawDone, drawCancel } = buttonConfig
  const { dispatch, mode, feature } = pluginState

  // Re-colour graphics when map style changes
  const reColour = async () => {
    const activeGraphicId = pluginState.feature?.properties?.id
    let activeGraphic = null
    const isCreating = sketchViewModel.state === 'active' && !activeGraphicId

    // Cancel and wait, but only if we're in update mode (not create mode)
    if (sketchViewModel.state === 'active' && activeGraphicId) {
      sketchViewModel.cancel()
      await new Promise((resolve) => setTimeout(resolve, MODE_CHANGE_DELAY))
    }

    // Update the default symbol for new polygons
    sketchViewModel.polygonSymbol = createSymbol(mapColorScheme)

    // Update existing graphics
    // Cast: the plugin's graphics are polygons
    sketchLayer?.graphics.items.forEach((graphic) => {
      const newGraphic = createGraphic(
        graphic.attributes.id,
        /** @type {Polygon} */ (graphic.geometry).rings,
        mapColorScheme
      )
      if (newGraphic) {
        graphic.symbol = newGraphic.symbol
      }

      if (activeGraphicId === graphic.attributes.id) {
        activeGraphic = graphic
      }
    })

    // Re-enter update mode only if we were editing (not creating)
    if (activeGraphic && !isCreating && sketchViewModel.layer === sketchLayer) {
      try {
        await sketchViewModel.update(activeGraphic, {
          tool: 'reshape',
          toggleToolOnClick: false
        })
      } catch (error) {
        // Cast: ArcGIS rejects with an Error
        if (/** @type {Error} */ (error).name !== 'AbortError') {
          console.error('Error updating sketch:', error)
        }
      }
    }
  }

  // Re-enter update graphic mode
  const updateGraphic = () => {
    const graphic = sketchLayer.graphics?.items?.[0] ?? null
    if (graphic) {
      setTimeout(() => sketchViewModel.update(graphic), 0)
    }
  }

  // Event handlers
  const handleMapStyleChange = () => reColour()

  /** @param {Graphic | null | undefined} graphic */
  const onGraphicChanged = (graphic) => {
    if (!graphic) {
      return
    }
    const tempFeature = graphicToGeoJSON(graphic)
    eventBus.emit('draw:updated', tempFeature)
    dispatch({ type: 'SET_FEATURE', payload: { tempFeature } })
  }

  /** @param {UpdateEvent} e */
  const handleSketchUpdate = (e) => {
    const toolInfoType = e.toolEventInfo?.type
    const graphic = e.graphics[0]

    // Prevent polygon move
    if (toolInfoType === 'move-start') {
      sketchViewModel.cancel()
      updateGraphic()
    }

    // Prevent self-intersect
    // TODO - refactor this when rings and/or multipolygons are supported
    if (toolInfoType === 'reshape-stop') {
      // Casts: the plugin's graphics are polygons
      const isSimple =
        simplifyOperator.isSimple(/** @type {Polygon} */ (graphic.geometry)) &&
        /** @type {Polygon} */ (graphic.geometry).rings.length === 1
      if (!isSimple) {
        sketchViewModel.undo()
      }
    }

    // Emit event on update
    if (toolInfoType === 'reshape-stop' || toolInfoType === 'vertex-remove') {
      onGraphicChanged(graphic)
    }
  }

  const handleViewClick = async () => {
    if (!mode) {
      return
    }

    const updateGraphics = sketchViewModel.updateGraphics || []
    if (updateGraphics.length) {
      return
    }

    // Reinstate update
    updateGraphic()
  }

  /** @param {CreateEvent} event */
  const handleCreate = async (event) => {
    const { toolEventInfo } = event
    const graphic = event?.graphic
    if (graphic && toolEventInfo?.type === 'vertex-add') {
      // Cast: the plugin only creates polygons
      const rings = /** @type {Polygon} */ (graphic.geometry)?.rings
      // rings.length is > 1 occurs when the shape becomes complex (ie self intersects)
      // setTimeout is required to cause the undo to be called after handleCreate completes
      // otherwise the previous change, rather than this one, is undone
      if (rings?.length > 1) {
        setTimeout(() => sketchViewModel.undo(), 0)
      } else if (rings?.[0]?.length > 3) {
        onGraphicChanged(graphic) // emit a graphic update on draw, once the graphic is 2D
      }
    }
  }

  /** @param {UndoEvent} event */
  const handleUndo = async (event) => {
    const graphic = event?.graphics?.[0]
    onGraphicChanged(graphic)
  }

  const handleDone = () => {
    // Cast: the sketch layer is always one of the plugin's graphics layers
    if (
      !(
        /** @type {DrawEsGraphicsLayer | null | undefined} */ (
          sketchViewModel?.layer
        )?.graphics?.items?.length
      )
    ) {
      // Done has been pressed but the graphic hasn't been finalised,
      // so we need to add pluginState.tempFeature
      // Cast: Done is only enabled when there is a temporary feature
      addFeature(
        /** @type {Feature<GeoJsonPolygon>} */ (pluginState.tempFeature)
      )
    }
    sketchViewModel.cancel()
    sketchViewModel.layer = emptySketchLayer
    dispatch({ type: 'SET_MODE', payload: null })
    dispatch({
      type: 'SET_FEATURE',
      payload: { feature: null, tempFeature: null }
    })
    eventBus.emit('draw:done', { newFeature: pluginState.tempFeature })
  }

  /** @param {Feature<GeoJsonPolygon>} feature */
  const addFeature = (feature) => {
    const graphic = createGraphic(
      // Cast: a feature without an id has an id property (graphicToGeoJSON always sets one)
      feature.id ||
        /** @type {{ id?: string }} */ (feature.properties).id ||
        pluginState.featureId,
      feature.geometry.coordinates,
      mapColorScheme
    )
    if (graphic) {
      sketchLayer.add(graphic)
    }
  }

  const handleCancel = () => {
    sketchViewModel.cancel()

    // Clear all graphics
    sketchLayer.removeAll()

    // Reinstate initial feature
    if (feature) {
      addFeature(feature)
    }

    // Prevent selection
    sketchViewModel.layer = emptySketchLayer

    dispatch({ type: 'SET_MODE', payload: null })
    eventBus.emit('draw:cancelled')
  }

  // Attach all event listeners
  eventBus.on(events.MAP_STYLE_CHANGE, handleMapStyleChange)
  const sketchUpdateHandler = sketchViewModel.on('update', handleSketchUpdate)
  const viewClickHandler = view.on('click', handleViewClick)
  const createHandler = sketchViewModel.on('create', handleCreate)
  const undoHandler = sketchViewModel.on('undo', handleUndo)

  const prevDoneClick = drawDone.onClick
  const prevCancelClick = drawCancel.onClick

  drawDone.onClick = handleDone
  drawCancel.onClick = handleCancel

  // Return cleanup function
  return () => {
    eventBus.off(events.MAP_STYLE_CHANGE, handleMapStyleChange)
    sketchUpdateHandler.remove()
    viewClickHandler.remove()
    createHandler.remove()
    undoHandler.remove()
    drawDone.onClick = prevDoneClick
    drawCancel.onClick = prevCancelClick
  }
}
