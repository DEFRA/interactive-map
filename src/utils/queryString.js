/**
 * @param {string} name
 * @param {string} [search] - query string; defaults to the current page's
 * @returns {string | null}
 */
export const getQueryParam = (name, search = window.location?.search) => {
  const urlParams = new URLSearchParams(search)
  return urlParams.get(name)
}
