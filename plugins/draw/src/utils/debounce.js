// --- Debounce Helper ---

/**
 * Returns a function that calls `fn` once calls to it have stopped for `delay` milliseconds, with the
 * arguments of the last call. Its `cancel()` drops a pending call.
 *
 * @template {unknown[]} A
 * @param {(...args: A) => void} fn
 * @param {number} delay - in milliseconds
 * @returns {((...args: A) => void) & { cancel: () => void }}
 */
export const debounce = (fn, delay) => {
  /** @type {number | null | undefined} */
  let timeout

  /** @param {A} args */
  const debounced = (...args) => {
    // Cast: clearTimeout ignores null, which the DOM types do not allow
    clearTimeout(/** @type {number | undefined} */ (timeout))
    timeout = setTimeout(() => fn(...args), delay)
  }

  debounced.cancel = () => {
    clearTimeout(/** @type {number | undefined} */ (timeout))
    timeout = null
  }

  return debounced
}
