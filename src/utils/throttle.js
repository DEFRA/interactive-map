/**
 * Returns a function that calls `fn` at most once every `wait` milliseconds, dropping calls in between.
 *
 * @template {unknown[]} A
 * @param {(...args: A) => void} fn
 * @param {number} wait - minimum interval in milliseconds
 * @returns {(...args: A) => void}
 */
export const throttle = (fn, wait) => {
  let lastCallTime = 0
  /** @param {A} args */
  return (...args) => {
    const now = Date.now()
    if (now - lastCallTime >= wait) {
      lastCallTime = now
      fn(...args)
    }
  }
}
