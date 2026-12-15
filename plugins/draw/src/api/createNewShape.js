import { flattenStyleProperties } from '../utils/flattenStyleProperties.js'
import { startCheckSession } from '../validation/commitChecks.js'

/** @import { NewShapeOptions } from '../index.js' */
/** @import { DrawApiContext } from '../types.js' */

// Shared body for newLine/newPolygon — the two are identical except which draw_* mode they
// enter, so that's the only thing parameterised here. Kept out of newPoint.js: a Point also
// needs symbol-key extraction (see newPoint.js), a genuine difference, not just the mode string.
/**
 * @param {'draw_polygon' | 'draw_line'} mode - the draw mode the API method enters
 * @returns {(context: DrawApiContext, featureId: string, options?: NewShapeOptions) => void}
 */
export const createNewShape =
  (mode) =>
  (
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
      stroke,
      fill,
      strokeWidth,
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
    eventBus.emit('draw:started', { mode, featureId })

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

    const properties = {
      ...customProperties,
      ...flattenStyleProperties({ stroke, fill, strokeWidth })
    }

    draw.changeMode(mode, {
      container: appState.layoutRefs.viewportRef.current,
      addVertexButtonId: `${appConfig.id}-draw-add-point`,
      interfaceType: appState.interfaceType,
      crossHair: mapState.crossHair,
      getSnapEnabled: () => draw.isSnapEnabled(),
      featureId,
      ...modeOptions,
      properties
    })

    dispatch({ type: 'SET_MODE', payload: mode })
  }
