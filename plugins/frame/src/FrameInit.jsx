import { useEffect } from 'react'
import { convertFrameToFeature } from './utils.js'

/**
 * @import { RegisteredButton } from '../../../src/types.js'
 * @import { FrameContext, FrameRefs } from './types.js'
 */

/**
 * Sets the click handlers of the Done and Cancel buttons once the map is ready.
 *
 * @param {FrameContext & { buttonConfig: Record<string, RegisteredButton> }} props
 * @returns {undefined}
 */
export const FrameInit = ({
  appState,
  mapState,
  mapProvider,
  pluginConfig,
  pluginState,
  services,
  buttonConfig
}) => {
  const { breakpoint, layoutRefs } = appState
  const { eventBus } = services
  const { frameDone, frameCancel } = buttonConfig
  const { dispatch, frameRefs, frame } = pluginState

  // Check if plugin should be active
  const isActive = mapState.isMapReady

  // Attach events
  useEffect(() => {
    if (!isActive) {
      return
    }

    // --- Done
    frameDone.onClick = () => {
      // Casts: Done is only shown while a frame is shown, by which time the frame and viewport are rendered
      const feature = convertFrameToFeature({
        frameEl: /** @type {HTMLDivElement} */ (
          /** @type {FrameRefs} */ (frameRefs).displayRef.current
        ),
        viewportEl: /** @type {HTMLDivElement} */ (
          layoutRefs.viewportRef.current
        ),
        featureId: frame?.featureId,
        scale: { small: 1, medium: 1.5, large: 2 }[mapState.mapSize],
        mapProvider
      })

      dispatch({ type: 'SET_FRAME', payload: null })
      eventBus.emit('frame:done', feature)
    }

    // --- Cancel
    frameCancel.onClick = () => {
      dispatch({ type: 'SET_FRAME', payload: null })
      eventBus.emit('frame:cancel')
    }

    return () => {
      frameDone.onClick = null
      frameCancel.onClick = null
    }
  }, [
    mapState.isMapReady,
    breakpoint,
    frame,
    frameRefs,
    layoutRefs,
    mapProvider,
    dispatch,
    eventBus,
    frameDone,
    frameCancel
  ])
}
