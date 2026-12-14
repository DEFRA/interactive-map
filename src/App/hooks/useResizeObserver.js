import { useEffect, useRef } from 'react'

/** @import { RefObject } from 'react' */

/**
 * Calls the callback, in an animation frame, for each target element whose size has changed.
 *
 * @param {RefObject<Element | null> | Array<RefObject<Element | null>>} targetRefs
 * @param {(entry: ResizeObserverEntry) => void} callback
 * @returns {{ frameRef: RefObject<number | undefined> }}
 */
export function useResizeObserver(targetRefs, callback) {
  const frameRef = useRef(/** @type {number | undefined} */ (undefined))
  // track sizes per element
  const prevSizes = useRef(
    /** @type {WeakMap<Element, { width: number, height: number }>} */ (
      new WeakMap()
    )
  )
  const callbackRef = useRef(callback)
  callbackRef.current = callback

  useEffect(() => {
    const refs = Array.isArray(targetRefs) ? targetRefs : [targetRefs]
    const elements = /** @type {Element[]} */ (
      refs.map((r) => r?.current).filter(Boolean)
    )

    if (!elements.length || !callback) {
      return undefined
    }

    const observer = new window.ResizeObserver((entries) => {
      /** @type {ResizeObserverEntry[]} */
      const changedEntries = []

      for (const entry of entries) {
        const { width, height } = entry.contentRect
        /** @type {{ width?: number, height?: number }} */
        const prev = prevSizes.current.get(entry.target) || {}

        if (prev.width === width && prev.height === height) {
          continue // skip unchanged
        }

        prevSizes.current.set(entry.target, { width, height })
        changedEntries.push(entry)
      }

      if (changedEntries.length) {
        // Batch all entries into a single RAF — prevents multiple simultaneous
        // resize events (e.g. panel open) from queueing separate callbacks and
        // causing a ResizeObserver loop under synchronous renderers like preact.
        // cancelAnimationFrame() ignores undefined, before the first frame is requested
        cancelAnimationFrame(/** @type {number} */ (frameRef.current))
        frameRef.current = requestAnimationFrame(() => {
          for (const entry of changedEntries) {
            callbackRef.current(entry)
          }
        })
      }
    })

    elements.forEach((el) => observer.observe(el))

    return () => {
      observer.disconnect()
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current)
      }
    }
  }, [targetRefs]) // callback intentionally omitted — always read from callbackRef

  return { frameRef }
}
