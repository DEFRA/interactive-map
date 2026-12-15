import { useEffect } from 'react'
import { getInterfaceType } from '../../utils/detectInterfaceType.js'

/** @import { RefObject } from 'react' */

/**
 * Tracks whether the viewport has keyboard focus, so the keyboard hint can be shown. Escape hides it.
 *
 * @param {Object} options
 * @param {RefObject<HTMLElement | null>} options.containerRef
 * @param {(hasFocus: boolean) => void} options.onViewportFocusChange
 * @returns {{ handleFocus: () => void, handleBlur: (event?: unknown) => void }} focus handlers for the
 *   container; handleBlur ignores the event that callers may pass it
 */
export function useKeyboardHint({ containerRef, onViewportFocusChange }) {
  useEffect(() => {
    const el = containerRef.current
    if (!el) {
      return undefined
    }
    const handleKeyDown = (/** @type {KeyboardEvent} */ e) => {
      if (e.key === 'Escape') {
        onViewportFocusChange(false)
      }
    }
    el.addEventListener('keydown', handleKeyDown)
    return () => {
      el.removeEventListener('keydown', handleKeyDown)
    }
  }, [containerRef, onViewportFocusChange])

  const handleFocus = () => {
    if (getInterfaceType() === 'keyboard') {
      onViewportFocusChange(true)
    }
  }

  const handleBlur = () => {
    onViewportFocusChange(false)
  }

  return { handleFocus, handleBlur }
}
