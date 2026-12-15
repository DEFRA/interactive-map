import { SYMBOL_KEYS } from '../utils/symbolKeys.js'
import { startCheckSession } from '../validation/commitChecks.js'

/**
 * @import { NewPointOptions } from '../index.js'
 * @import { DrawApiContext } from '../types.js'
 */

/**
 * Start drawing a new point. Unlike `newPolygon` and `newLine`, the point is created as soon as
 * it's placed: there's no Done step. Points with no symbol options use the plugin's default marker.
 *
 * @param {DrawApiContext} context - Supplied by the map: callers don't pass it.
 * @param {string} featureId - ID to give the finished feature.
 * @param {NewPointOptions} [options] - Snap layers and geometry callbacks for this session, the point's symbol, and `properties` to set on it.
 */
export const newPoint = (
  {
    appState,
    appConfig,
    pluginConfig,
    pluginState,
    mapState,
    mapProvider,
    services
  },
  featureId,
  options = {}
) => {
  const { dispatch } = pluginState
  const { draw } = mapProvider
  const { eventBus } = services

  if (!draw) {
    return
  }

  const {
    properties: customProperties,
    onGeometryChange,
    onGeometryPreview,
    onGeometryFinish,
    ...modeOptions
  } = options
  startCheckSession(
    draw,
    { onGeometryChange, onGeometryPreview, onGeometryFinish },
    pluginConfig,
    eventBus
  )
  eventBus.emit('draw:started', { mode: 'draw_point', featureId })

  const snapLayers =
    options.snapLayers === undefined
      ? (pluginConfig.snapLayers ?? null)
      : options.snapLayers
  draw.setSnapLayers(snapLayers)
  // Cast: with no snap layers, the comparison is with undefined, which gives false
  dispatch({
    type: 'SET_HAS_SNAP_LAYERS',
    payload: /** @type {number} */ (snapLayers?.length) > 0
  })

  /** @type {Record<string, unknown>} */
  const symbolStyle = {}
  // Casts: SYMBOL_KEYS are the names of the symbol options
  SYMBOL_KEYS.forEach((key) => {
    if (
      /** @type {Record<string, unknown>} */ (modeOptions)[key] !== undefined
    ) {
      symbolStyle[key] = /** @type {Record<string, unknown>} */ (modeOptions)[
        key
      ]
      delete (/** @type {Record<string, unknown>} */ (modeOptions)[key])
    }
  })

  draw.changeMode('draw_point', {
    container: appState.layoutRefs.viewportRef.current,
    addVertexButtonId: `${appConfig.id}-draw-add-point`,
    interfaceType: appState.interfaceType,
    crossHair: mapState.crossHair,
    getSnapEnabled: () => draw.isSnapEnabled(),
    featureId,
    ...modeOptions,
    properties: { ...customProperties, ...symbolStyle }
  })

  dispatch({ type: 'SET_MODE', payload: 'draw_point' })
}
