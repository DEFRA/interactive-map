// /plugins/search/index.js
import './search.scss'
import { DEFAULTS } from './defaults.js'

/**
 * @import { MarkerOptions, PluginDescriptor, PluginManifest } from '../../../src/types.js'
 */

/**
 * A fetch request before it's sent: the URL and the options passed to `fetch`.
 *
 * @typedef {Object} SearchRequestConfig
 * @property {string} url
 * @property {RequestInit} options
 */

/**
 * A search result shown in the autocomplete list. Any other properties are passed through in the
 * `search:match` event payload.
 *
 * @typedef {Object} SearchSuggestion
 *
 * @property {string} id
 * Unique identifier for the suggestion.
 *
 * @property {string} text
 * Display text shown in the autocomplete list.
 *
 * @property {string} [marked]
 * Label text with query terms wrapped in `<mark>` tags. Any other markup is shown as text. If
 * omitted, the suggestion label is blank.
 *
 * @property {[number, number]} point
 * Centre coordinate for placing a marker.
 *
 * @property {[number, number, number, number]} bounds
 * Bounding box to fit the map to when selected, as `[minX, minY, maxX, maxY]`.
 *
 * @property {string} [type]
 * Value included in the `search:match` payload to identify the source dataset.
 */

/**
 * A custom search source, used alongside or instead of OS Names.
 *
 * @typedef {Object} CustomDataset
 *
 * @property {string} name
 * Unique identifier for the dataset. Included as the `type` property in the `search:match` event
 * payload, which lets you distinguish between results from different datasets.
 *
 * @property {(query: string) => SearchRequestConfig | Request} [buildRequest]
 * Builds the request for a query. If omitted, `urlTemplate` is used instead.
 *
 * @property {string} [urlTemplate]
 * URL template with a `{query}` placeholder. A simpler alternative to `buildRequest` for GET requests.
 *
 * @property {(json: unknown, query: string) => SearchSuggestion[]} parseResults
 * Turns the parsed JSON response into suggestions. Return an empty array if there are no results. It
 * receives the parsed JSON response and the original query string.
 *
 * @property {RegExp} [includeRegex]
 * When set, the dataset is only queried when the input matches this pattern. Useful for datasets that
 * only apply to specific input formats (e.g. grid references, parcel IDs).
 *
 * @property {RegExp} [excludeRegex]
 * When set, the dataset is skipped when the input matches this pattern.
 *
 * @property {boolean} [exclusive]
 * When `true`, if this dataset returns results no other datasets are queried. Useful for
 * high-confidence lookups where you want to suppress the OS Names fallback.
 */

/**
 * Options for the search plugin.
 *
 * @typedef {Object} SearchPluginOptions
 *
 * @property {string} [osNamesURL]
 * URL for the OS Names API, with a `{query}` placeholder. When provided, it's the primary search source.
 *
 * @property {(request: SearchRequestConfig, query: string) => SearchRequestConfig | Promise<SearchRequestConfig>} [transformRequest]
 * Called before each search request that isn't built by a dataset's {@link CustomDataset.buildRequest buildRequest}. Use it to add
 * authentication headers or modify the request.
 *
 * @property {string[]} [regions=['england', 'scotland', 'wales']]
 * UK regions to keep OS Names results from, matched case-insensitively against each result's country.
 *
 * @property {CustomDataset[]} [customDatasets]
 * Custom search sources to extend or replace the built-in OS Names search. Each defines how to fetch
 * and parse results for a particular type of query.
 *
 * @property {boolean} [showMarker=true]
 * Whether to place a marker on the map when a search result is selected.
 *
 * @property {MarkerOptions} [marker]
 * Appearance of the marker placed when a search result is selected. When not set, the marker
 * inherits from the constructor's `symbolDefaults`.
 *
 * @property {string} [width]
 * CSS width of the search input on tablet and desktop, for example `'300px'`.
 *
 * @property {string} [placeholder='Search']
 * Placeholder text shown in the search input when it's empty.
 *
 * @property {boolean} [expanded=false]
 * When `true`, the search input is always shown and there's no open button.
 *
 * @property {number} [minSearchLength=3]
 * Minimum number of characters typed before a search starts.
 *
 * @property {number} [maxSuggestions=8]
 * Maximum number of OS Names suggestions shown. Custom datasets control their own counts, in
 * `parseResults`.
 *
 * @property {string} [noResultsMessage='No results available']
 * Message shown when a query returns no results. It's shown below the search input.
 *
 * @property {string} [searchErrorMessage='Sorry, there was a problem with search']
 * Message shown when a dataset returns an error response, in place of `noResultsMessage`. It's shown
 * below the search input.
 *
 * @property {Partial<PluginManifest>} [manifest]
 * Overrides for the plugin's buttons, panels and controls, matched by `id`. See
 * {@link PluginDescriptor.manifest}.
 */

/**
 * Creates the search plugin: location search with autocomplete, using the OS Names API and any
 * custom datasets. It has no methods.
 *
 * @param {SearchPluginOptions} [options]
 * @returns {PluginDescriptor & SearchPluginOptions}
 */
export default function createPlugin(options = {}) {
  return {
    ...DEFAULTS,
    ...options,
    id: 'search',
    load: async () => {
      const module = (
        await import(/* webpackChunkName: "im-search-plugin" */ './manifest.js')
      ).manifest
      return module
    }
  }
}
