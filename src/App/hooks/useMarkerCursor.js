import { useEffect } from 'react'
import { isStandaloneLabel } from '../../utils/symbolUtils.js'

/**
 * @import { RefObject } from 'react'
 * @import { MarkersState } from '../../types.js'
 */

/**
 * Shows a pointer cursor over the viewport while the mouse is over a marker that can be selected.
 *
 * @param {MarkersState} markers
 * @param {boolean} interactActive - whether markers can be selected
 * @param {RefObject<HTMLElement | null>} viewportRef
 */
export const useMarkerCursor = (markers, interactActive, viewportRef) => {
  useEffect(() => {
    if (!interactActive) {
      return undefined
    }
    const viewport = viewportRef.current
    if (!viewport) {
      return undefined
    }
    const onMove = (/** @type {MouseEvent} */ e) => {
      const hit = markers.items.some((marker) => {
        if (isStandaloneLabel(marker)) {
          return false
        }
        const el = markers.markerRefs?.get(marker.id)
        if (!el) {
          return false
        }
        const { left, top, right, bottom } = el.getBoundingClientRect()
        return (
          e.clientX >= left &&
          e.clientX <= right &&
          e.clientY >= top &&
          e.clientY <= bottom
        )
      })
      viewport.style.cursor = hit ? 'pointer' : ''
    }
    viewport.addEventListener('mousemove', onMove)
    return () => {
      viewport.removeEventListener('mousemove', onMove)
      viewport.style.cursor = ''
    }
  }, [markers, interactActive, viewportRef])
}
