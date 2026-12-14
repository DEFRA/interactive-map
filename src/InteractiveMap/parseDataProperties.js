// -----------------------------------------------------------------------------
// Internal helpers
// -----------------------------------------------------------------------------

/**
 * @param {string} attr
 * @returns {unknown} The parsed JSON value, or the attribute itself if it isn't valid JSON.
 */
function parseAttribute (attr) {
  try {
    return JSON.parse(attr)
  } catch {
    return attr
  }
}

// -----------------------------------------------------------------------------
// Public
// -----------------------------------------------------------------------------

/**
 * Parses all `data-*` attributes from a DOM element into an object,
 * converting JSON strings to JavaScript values where possible. Values that
 * aren't valid JSON are returned as the original string.
 *
 * @param {HTMLElement} el - The element whose dataset will be parsed.
 * @returns {Record<string, unknown>} An object containing the parsed data attributes.
 */
export function parseDataProperties (el) {
  const dataset = { ...el?.dataset }
  /** @type {Record<string, unknown>} */
  const parsed = {}
  for (const key of Object.keys(dataset)) {
    // Object.keys only returns keys the dataset has
    parsed[key] = parseAttribute(/** @type {string} */ (dataset[key]))
  }
  return parsed
}
