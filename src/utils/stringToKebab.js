/**
 * Converts a camelCase or PascalCase string to kebab-case.
 *
 * @overload
 * @param {string} str
 * @returns {string}
 */
/**
 * @overload
 * @param {string | null | undefined} str
 * @returns {string | undefined}
 */
/**
 * @param {string | null | undefined} str
 * @returns {string | undefined}
 */
export function stringToKebab (str) {
  return str?.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}
