import { useRef, useEffect, useState } from 'react'
import { computeInset, convertFrameToFeature } from './utils.js'

/**
 * @import { ActiveFrame, FrameContext } from './types.js'
 */

/**
 * The frame over the map, centred in the space left by the map's controls, and sized by its aspect ratio
 * and the maximum width for the breakpoint.
 *
 * @param {FrameContext} props
 */
export function Frame({
  appState,
  mapState,
  pluginState,
  mapProvider,
  services
}) {
  const { actionsRef, mainRef, bottomRef, viewportRef } = appState.layoutRefs
  const { dispatch } = pluginState
  const elRef = useRef(/** @type {HTMLDivElement | null} */ (null))
  const displayRef = useRef(/** @type {HTMLDivElement | null} */ (null))
  const fittedBoundsRef = useRef(null)
  const [parentInset, setParentInset] = useState('65px')
  const [childStyle, setChildStyle] = useState(
    /** @type {{ top: string, left: string, width: string, height: string } | null} */ (
      null
    )
  )
  const { eventBus } = services

  // Store refs in pluginState for use in FrameInit (only once on mount)
  useEffect(() => {
    dispatch({
      type: 'SET_FRAME_REFS',
      payload: { displayRef }
    })
  }, [])

  useEffect(() => {
    if (!pluginState.frame || !elRef.current) {
      // Reset fitted bounds ref when frame is removed
      fittedBoundsRef.current = null
      return
    }

    const parent = elRef.current

    const updateLayout = () => {
      if (!actionsRef.current || !mainRef.current || !bottomRef.current) {
        return
      }

      // Parent inset
      const mainHeight = mainRef.current.offsetHeight
      const bottomTop = bottomRef.current.offsetTop
      const actionsTop = actionsRef.current.offsetTop
      const offsetBottom = mainHeight - Math.min(actionsTop, bottomTop) + 10
      setParentInset(`65px 65px ${offsetBottom}px 65px`)

      const { offsetWidth: parentWidth, offsetHeight: parentHeight } = parent

      // Flicker prevention
      if (
        mainHeight - offsetBottom - parent.offsetTop !==
        parent.offsetHeight
      ) {
        return
      }

      // Compute display inset. Cast: the effect returns early when there is no frame
      const { top, left, width, height } = computeInset(
        parentWidth,
        parentHeight,
        /** @type {ActiveFrame} */ (pluginState.frame),
        appState.breakpoint
      )

      const childTop = top + parent.offsetTop
      const childLeft = left + parent.offsetLeft

      setChildStyle({
        top: `${childTop}px`,
        left: `${childLeft}px`,
        width: `${width}px`,
        height: `${height}px`
      })
    }

    const observer = new window.ResizeObserver(updateLayout)
    observer.observe(parent)

    updateLayout()

    return () => observer.disconnect()
  }, [pluginState.frame, appState.breakpoint, actionsRef, mainRef, bottomRef])

  // Fit bounds after frame is rendered (for editFeature)
  useEffect(() => {
    if (
      !pluginState.frame?.bounds ||
      !displayRef.current ||
      !viewportRef.current ||
      !childStyle
    ) {
      return
    }

    const frameEl = displayRef.current
    const viewportEl = viewportRef.current

    // Get frame and viewport positions
    const frameRect = frameEl.getBoundingClientRect()
    const viewportRect = viewportEl.getBoundingClientRect()

    // Calculate padding from viewport edges to frame edges
    const scale = { small: 1, medium: 1.5, large: 2 }[mapState.mapSize]

    const padding = {
      top: (frameRect.top - viewportRect.top) / scale,
      right: (viewportRect.right - frameRect.right) / scale,
      bottom: (viewportRect.bottom - frameRect.bottom) / scale,
      left: (frameRect.left - viewportRect.left) / scale
    }

    // Set padding first, then fit bounds (skip override's safe zone padding calc)
    mapProvider.setPadding(padding)
    mapProvider.fitToBounds(pluginState.frame.bounds, true)
  }, [
    pluginState.frame?.bounds,
    childStyle,
    mapProvider,
    displayRef,
    viewportRef
  ])

  // Emits 'frame:updated' whenever the frame geometry changes (map zoom/pan/resize),
  // tracking the last emitted coordinates so re-renders with unchanged geometry don't re-emit
  const lastCoordinatesRef = useRef(/** @type {string | null} */ (null))
  useEffect(() => {
    if (!pluginState.frame || !displayRef.current) {
      return
    }

    // Cast: the viewport contains the frame, so it is rendered
    const feature = convertFrameToFeature({
      frameEl: displayRef.current,
      viewportEl: /** @type {HTMLDivElement} */ (viewportRef.current),
      featureId: pluginState?.frame?.featureId,
      scale: { small: 1, medium: 1.5, large: 2 }[mapState.mapSize],
      mapProvider
    })

    const coordinates = JSON.stringify(feature.geometry.coordinates)
    if (coordinates === lastCoordinatesRef.current) {
      return
    }
    lastCoordinatesRef.current = coordinates

    eventBus.emit('frame:updated', feature)
  }, [
    pluginState.frame,
    childStyle,
    mapState.center,
    mapState.mapSize,
    mapState.zoom
  ])

  if (!pluginState.frame) {
    return null
  }

  return (
    <>
      {/* Spacer */}
      <div
        className="im-c-frame-spacer"
        style={{ inset: parentInset }}
        ref={elRef}
      />

      {/* Child */}
      {childStyle && (
        <div
          ref={displayRef}
          className="im-c-frame-display"
          style={{ ...childStyle }}
        />
      )}
    </>
  )
}
