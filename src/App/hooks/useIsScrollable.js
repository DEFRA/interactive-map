import { useState, useCallback } from 'react'
import { useResizeObserver } from './useResizeObserver.js'

/** @import { RefObject } from 'react' */

/**
 * Says whether the target element's content is taller than the element, so it can scroll. Rechecked
 * when the element is resized.
 *
 * @param {RefObject<HTMLElement | null>} targetRef
 * @returns {boolean}
 */
export function useIsScrollable (targetRef) {
  const [isScrollable, setIsScrollable] = useState(false)

  const checkScrollable = useCallback(() => {
    const el = targetRef?.current
    if (el) {
      setIsScrollable(el.scrollHeight > el.clientHeight)
    }
  }, [targetRef])

  useResizeObserver(targetRef, checkScrollable)

  return isScrollable
}
