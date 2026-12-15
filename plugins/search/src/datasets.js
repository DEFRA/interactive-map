// src/plugins/search/datasets.js
import { parseOsNamesResults } from './utils/parseOsNamesResults.js'

/** @import { CustomDataset } from './index.js' */
/** @import { OsNamesResponse } from './utils/parseOsNamesResults.js' */
/** @import { SearchDataset } from './types.js' */

/**
 * Returns the datasets to query: the OS Names dataset, when there's an OS Names URL, followed by the
 * custom datasets.
 *
 * @param {Object} options
 * @param {CustomDataset[]} [options.customDatasets]
 * @param {string} [options.osNamesURL]
 * @param {string} [options.crs] - the map provider's coordinate reference system
 * @param {string[]} [options.regions]
 * @param {number} [options.maxSuggestions]
 * @returns {SearchDataset[]}
 */
export function createDatasets({
  customDatasets = [],
  osNamesURL,
  crs,
  regions = ['england', 'scotland', 'wales'],
  maxSuggestions
}) {
  if (!osNamesURL) {
    return customDatasets
  }

  /** @type {SearchDataset[]} */
  const defaultDatasets = [
    {
      name: 'osNames',
      urlTemplate: osNamesURL,
      // Cast: the response is from the OS Names API
      parseResults: (json, query) =>
        parseOsNamesResults(
          /** @type {OsNamesResponse} */ (json),
          query,
          regions,
          crs,
          maxSuggestions
        ),
      includeRegex: /[a-zA-Z0-9]/,
      excludeRegex:
        /^(?:[a-z]{2}\s*(?:\d{3}\s*\d{3}|\d{4}\s*\d{4}|\d{5}\s*\d{5})|\d+\s*,?\s*\d+)$/i // NOSONAR - complexity unavoidable for gridref/coordinate matching
    }
  ]

  return [...defaultDatasets, ...customDatasets]
}
