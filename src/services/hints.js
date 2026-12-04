/** @import { Announce, HintOptions } from '../types.js' */

/** @typedef {{ html: string }} Hint */

/**
 * @param {string} html
 * @returns {string}
 */
export const stripHtml = (html) => html.replace(/<[^<>]*>/g, '')

/**
 * Creates the hints service. Manages a single active toast hint shown in the
 * Hints container. Calling show() replaces any current hint and
 * restarts the dismiss timer. Internally calls announce() so screen readers
 * receive the message through the live region without callers needing to pair
 * the two calls manually.
 */
/** @param {Announce} announce */
export function createHints (announce) {
  /** @type {Set<(hint: Hint | null) => void>} */
  const subscribers = new Set()
  /** @type {Hint | null} */
  let current = null
  /** @type {ReturnType<typeof setTimeout> | null} */
  let timer = null

  const notify = () => subscribers.forEach(fn => fn(current))

  const clearTimer = () => {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
  }

  const dismiss = () => {
    clearTimer()
    current = null
    notify()
    // Blank the live region so a later identical hint re-announces instead of
    // silently netting-out against the stale text left by this dismissal.
    announce.clear?.()
  }

  /**
   * @param {string} html
   * @param {HintOptions} [options]
   */
  const show = (html, options = {}) => {
    const { duration = 4000, announce: announceText } = options
    clearTimer()
    current = { html }
    notify()
    announce(announceText ?? stripHtml(html), 'ambient')
    if (duration > 0) {
      timer = setTimeout(dismiss, duration)
    }
  }

  /**
   * @param {(hint: Hint | null) => void} fn
   * @returns {() => boolean} removes the subscriber
   */
  const subscribe = (fn) => {
    subscribers.add(fn)
    return () => subscribers.delete(fn)
  }

  return { show, dismiss, subscribe }
}
