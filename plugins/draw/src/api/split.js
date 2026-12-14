import { splitPolygon } from '../utils/spatial.js'
import { ADAPTER_EVENTS, CHANGE_PHASE } from '../adapterEvents.js'
import { getCommitChecks } from '../validation/commitChecks.js'

/**
 * @import { Feature, LineString, Polygon } from 'geojson'
 * @import { PluginAction } from '../../../../src/types.js'
 * @import { GeometryCheckResult } from '../adapterEvents.js'
 * @import { OnGeometryChange, OnGeometryPreview } from '../index.js'
 * @import { DrawAdapter, DrawApiContext } from '../types.js'
 */

/**
 * What the split helpers work on: the draw adapter, and the polygon being split.
 *
 * @typedef {Object} SplitTarget
 * @property {DrawAdapter} draw
 * @property {Feature<Polygon>} polygonFeature - the polygon being split
 */

const INVALID_REASON = 'Line does not split the shape into two parts'
const MIN_LINE_VERTICES = 2
const SPLITTER_ID = '_splitter'

/**
 * @param {Feature<Polygon>} polygonFeature - the polygon being split
 * @param {Feature} feature - the split line
 * @returns {boolean}
 */
const computeIsValid = (polygonFeature, feature) => {
  // Cast: the split line is a LineString
  const coordinates = /** @type {LineString | undefined} */ (feature.geometry)
    ?.coordinates
  if (!coordinates || coordinates.length < MIN_LINE_VERTICES) {
    return false
  }
  // Cast: splitPolygon reads only the line's geometry
  return !!splitPolygon(
    polygonFeature,
    /** @type {Feature<LineString>} */ ({
      id: SPLITTER_ID,
      geometry: feature.geometry
    })
  )
}

// Colours the splitter line preview. Uses setDrawingPreviewProperty rather than
// setFeatureProperty since the line has no stable id until it's created.
/**
 * @param {SplitTarget & { feature: Feature }} params - feature: the split line
 * @returns {boolean} whether the line splits the polygon in two
 */
const applySplitPreview = ({ draw, polygonFeature, feature }) => {
  const isValid = computeIsValid(polygonFeature, feature)
  draw.setDrawingPreviewProperty('splitter', isValid ? 'valid' : 'invalid')
  return isValid
}

// Colours the preview for a committed vertex and records whether the split is valid.
// Its returned verdict gates Done and the finish gesture (events.js).
/**
 * @param {SplitTarget & { feature: Feature, dispatch: (action: PluginAction) => void }} params - feature: the
 *   split line
 * @returns {boolean} whether the line splits the polygon in two
 */
const applySplitCommit = ({ draw, dispatch, polygonFeature, feature }) => {
  const isValid = applySplitPreview({ draw, polygonFeature, feature })
  dispatch({ type: 'SET_ACTION', payload: { name: 'split', isValid } })
  return isValid
}

/**
 * @param {boolean} isValid
 * @returns {GeometryCheckResult}
 */
const toResult = (isValid) =>
  isValid ? { valid: true } : { valid: false, reason: INVALID_REASON }

// Installed as draw._previewValidator. 'preview' only colours the line and 'place' is a
// no-op — a split isn't complete until its last vertex, so an invalid verdict would
// disable the Add point button and block placement.
/**
 * @param {SplitTarget} target
 * @returns {OnGeometryPreview}
 */
const createSplitPreviewValidator =
  ({ draw, polygonFeature }) =>
  ({ feature, phase }) => {
    if (phase === 'preview') {
      applySplitPreview({ draw, polygonFeature, feature })
    }
    return { valid: true }
  }

// Installed as draw._commitValidator. 'create' is a no-op — checking it would
// hijack an early finish into edit mode.
/**
 * @param {SplitTarget & { dispatch: (action: PluginAction) => void }} target
 * @returns {OnGeometryChange}
 */
const createSplitCommitValidator =
  ({ draw, dispatch, polygonFeature }) =>
  ({ feature, phase }) =>
    phase === CHANGE_PHASE
      ? toResult(applySplitCommit({ draw, dispatch, polygonFeature, feature }))
      : { valid: true }

/**
 * Start drawing a line across a polygon to split it in two. It always snaps to the polygon's own
 * outline, as well as any `snapLayers`.
 *
 * Splitting doesn't change the map: it doesn't remove the polygon or add the two new ones. Listen for
 * {@link draw:split}, then call `deleteFeature` and `addFeature` yourself.
 *
 * @param {DrawApiContext} context - Supplied by the map: callers don't pass it.
 * @param {string} featureId - ID of the polygon to split.
 * @param {object} [options] - Options for the split.
 * @param {string[]} [options.snapLayers] - More layers to snap to, as well as the polygon's own outline.
 */
export const split = (
  { appState, appConfig, pluginState, mapState, mapProvider, services },
  featureId,
  options = {}
) => {
  const { dispatch } = pluginState
  const { draw } = mapProvider
  const { eventBus } = services

  if (!draw) {
    return
  }

  // Cast: the caller gives the ID of a polygon
  const polygonFeature = /** @type {Feature<Polygon>} */ (draw.get(featureId))

  // Swap in split's own rules; restored in stopListening.
  const previousPreviewValidator = draw._previewValidator
  const previousValidator = draw._commitValidator
  const previousFinishValidator = draw._finishValidator
  draw._previewValidator = createSplitPreviewValidator({ draw, polygonFeature })
  draw._commitValidator = createSplitCommitValidator({
    draw,
    dispatch,
    polygonFeature
  })
  draw._finishValidator = null
  getCommitChecks(draw).reset()

  // Always include the draw outline layer so the split line snaps to it
  const snapLayers = ['stroke-inactive.cold', ...(options.snapLayers || [])]
  draw.setSnapLayers(snapLayers)
  dispatch({ type: 'SET_HAS_SNAP_LAYERS', payload: true })

  draw.changeMode('draw_line', {
    container: appState.layoutRefs.viewportRef.current,
    addVertexButtonId: `${appConfig.id}-draw-add-point`,
    interfaceType: appState.interfaceType,
    crossHair: mapState?.crossHair,
    getSnapEnabled: () => draw.isSnapEnabled(),
    featureId: SPLITTER_ID,
    properties: { splitter: 'invalid' }
  })

  // Unregister everything scoped to this session.
  const stopListening = () => {
    draw._previewValidator = previousPreviewValidator
    draw._commitValidator = previousValidator
    draw._finishValidator = previousFinishValidator
    draw.off(ADAPTER_EVENTS.CREATE, onSplitCreate)
    draw.off(ADAPTER_EVENTS.CANCEL, onSplitCancel)
  }

  // Compute split result once the line is finalised. The splitter line only ever
  // exists to compute this — it must never linger in the draw store afterwards.
  /** @param {Feature} geojsonFeature - the split line */
  const onSplitCreate = (geojsonFeature) => {
    stopListening()
    draw.delete(SPLITTER_ID)
    // Cast: split draws a line
    const featureCollection = splitPolygon(
      polygonFeature,
      /** @type {Feature<LineString>} */ (geojsonFeature)
    )

    dispatch({
      type: 'SET_ACTION',
      payload: { name: 'split', isValid: !!featureCollection }
    })

    if (featureCollection) {
      eventBus.emit('draw:split', {
        originalFeatureId: featureId,
        featureCollection
      })
    }
  }

  // Abandoned (e.g. Escape) — just stop listening.
  const onSplitCancel = () => {
    stopListening()
  }

  draw.on(ADAPTER_EVENTS.CREATE, onSplitCreate)
  draw.on(ADAPTER_EVENTS.CANCEL, onSplitCancel)

  dispatch({ type: 'SET_MODE', payload: 'draw_line' })
  dispatch({ type: 'SET_ACTION', payload: { name: 'split' } })
}
