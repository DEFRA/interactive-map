const PREFIX = '[interactive-map]'

export const logger = {
  /** @param {...unknown} args */
  warn: (...args) => console.warn(PREFIX, ...args),
  /** @param {...unknown} args */
  error: (...args) => console.error(PREFIX, ...args)
}
