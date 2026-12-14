/**
 * Returns a copy of `base` with `override` merged into it. Nested objects are merged recursively;
 * arrays, null and other values in `override` replace those in `base`.
 *
 * @template T
 * @template U
 * @param {T} base
 * @param {U} override
 * @returns {T & U}
 */
export const deepMerge = (base, override) => {
  const result = /** @type {Record<string, unknown>} */ ({ ...base })

  for (const key in override) {
    if (
      typeof override[key] === 'object' &&
      !Array.isArray(override[key]) &&
      override[key] !== null
    ) {
      result[key] = deepMerge(
        /** @type {Record<string, unknown>} */ (base)[key] || {},
        override[key]
      )
    } else {
      result[key] = override[key]
    }
  }

  return /** @type {T & U} */ (result)
}
