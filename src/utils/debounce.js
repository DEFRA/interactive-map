// src/utils/debounce.js

/**
 * Returns a function that calls `fn` only once calls have stopped for `wait` milliseconds, with the
 * arguments of the last call. `cancel()` drops a pending call.
 *
 * @template {unknown[]} A
 * @param {(...args: A) => void} fn
 * @param {number} wait - delay in milliseconds
 * @returns {((...args: A) => void) & { cancel: () => void }}
 */
export const debounce = (fn, wait) => {
  /** @type {number | null} */
  let timeoutId = null

  /** @param {A} args */
  const debounced = (...args) => {
    // clearTimeout accepts null (it is ignored), though the DOM typings only allow number | undefined
    clearTimeout(/** @type {number | undefined} */ (timeoutId))
    timeoutId = setTimeout(() => {
      fn(...args)
    }, wait)
  }

  debounced.cancel = () => {
    if (timeoutId) {
      clearTimeout(timeoutId)
      timeoutId = null
    }
  }

  return debounced
}
