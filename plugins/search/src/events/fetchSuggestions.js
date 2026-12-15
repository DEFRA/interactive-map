// src/plugins/search/events/fetchSuggestions.js

/** @import { SearchPluginOptions, SearchRequestConfig, SearchSuggestion } from '../index.js' */
/** @import { SearchDataset, SearchDispatch } from '../types.js' */

/**
 * The result of fetching from one dataset: its suggestions, or an error marker.
 *
 * @typedef {(SearchSuggestion[] & { error?: undefined }) | { error: true, length?: undefined }} DatasetResults
 */

/**
 * Removes characters other than letters, digits, whitespace, hyphens, full stops and commas.
 *
 * @param {string} value
 * @returns {string}
 */
export const sanitiseQuery = (value) =>
  value.replaceAll(/[^a-zA-Z0-9\s\-.,]/g, '').trim()

/** @param {SearchRequestConfig} config */
const toRequest = ({ url, options }) => new Request(url, options)

/**
 * Builds the request for a dataset and query.
 *
 * @param {SearchDataset} ds
 * @param {string} query - the sanitised query
 * @param {SearchPluginOptions['transformRequest']} [transformRequest]
 * @returns {Promise<Request>}
 */
const getRequestConfig = async (ds, query, transformRequest) => {
  /** @type {SearchRequestConfig} */
  const defaultRequest = {
    // Cast: a dataset without buildRequest has a urlTemplate
    url: /** @type {string} */ (
      ds.urlTemplate?.replace('{query}', encodeURIComponent(query))
    ),
    options: { method: 'GET' }
  }

  if (ds.buildRequest) {
    const result = ds.buildRequest(query, () => defaultRequest)
    return result instanceof Request ? result : toRequest(result)
  }

  if (transformRequest) {
    return toRequest(await transformRequest(defaultRequest, query))
  }

  return toRequest(defaultRequest)
}

/**
 * Helper to fetch and parse results for a single dataset
 * This flattens the nesting in the main loop.
 *
 * @param {SearchDataset} ds
 * @param {Request} request
 * @param {string} query
 * @returns {Promise<DatasetResults>}
 */
const fetchDatasetResults = async (ds, request, query) => {
  try {
    const response = await fetch(request)

    if (!response.ok) {
      console.error(
        `Fetch error for ${ds.label || 'dataset'}: ${response.status}`
      )
      return { error: true }
    }

    const json = await response.json()
    return ds.parseResults(json, query)
  } catch (err) {
    console.error(`Network error for ${ds.label || 'dataset'}:`, err)
    return { error: true }
  }
}

/**
 * Fetches suggestions for a value from each dataset that applies to it, and stores them in the
 * plugin state.
 *
 * @param {string} value - the input value
 * @param {SearchDataset[]} datasets
 * @param {SearchDispatch} dispatch
 * @param {SearchPluginOptions['transformRequest']} [transformRequest]
 * @returns {Promise<{ results: SearchSuggestion[], sanitisedValue: string }>}
 */
export const fetchSuggestions = async (
  value,
  datasets,
  dispatch,
  transformRequest
) => {
  const sanitisedValue = sanitiseQuery(value)

  const activeDatasets = datasets.filter((ds) => {
    const include = ds.includeRegex ? ds.includeRegex.test(value) : true
    const exclude = ds.excludeRegex
      ? ds.excludeRegex.test(sanitisedValue)
      : false
    return include && !exclude
  })

  /** @type {SearchSuggestion[]} */
  let finalResults = []
  let hasError = false

  for (const ds of activeDatasets) {
    const request = await getRequestConfig(ds, sanitisedValue, transformRequest)
    const results = await fetchDatasetResults(ds, request, sanitisedValue)

    if (results?.error) {
      hasError = true
    } else if (results?.length) {
      finalResults = [...finalResults, ...results]
    } else {
      // No action
    }

    if (ds.exclusive && finalResults.length) {
      break
    }
  }

  dispatch({
    type: 'UPDATE_SUGGESTIONS',
    payload: { results: finalResults, hasError }
  })

  return {
    results: finalResults,
    sanitisedValue
  }
}
