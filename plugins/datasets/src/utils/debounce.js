// --- Debounce Helper ---
/**
 * Returns a function that calls `fn` only once calls have stopped for `delay` milliseconds, with the
 * arguments of the last call. `cancel()` drops a pending call.
 *
 * @template {unknown[]} A
 * @param {(...args: A) => void} fn
 * @param {number} delay - delay in milliseconds
 * @returns {((...args: A) => void) & { cancel: () => void }}
 */
export const debounce = (fn, delay) => {
  /** @type {ReturnType<typeof setTimeout> | null | undefined} */
  let timeout

  /** @param {A} args */
  const debounced = (...args) => {
    // clearTimeout ignores null, though its typings do not allow it
    clearTimeout(
      /** @type {ReturnType<typeof setTimeout> | undefined} */ (timeout)
    )
    timeout = setTimeout(() => fn(...args), delay)
  }

  debounced.cancel = () => {
    clearTimeout(
      /** @type {ReturnType<typeof setTimeout> | undefined} */ (timeout)
    )
    timeout = null
  }

  return debounced
}
