// Types used across the search plugin. The public options (SearchPluginOptions, CustomDataset,
// SearchSuggestion) are in index.js.

/** @import { RefObject } from 'react' */
/**
 * @import {
 *   CallbackContext, MapProvider, MarkerOptions, MarkersState, PluginConfig, PluginContext, PluginServices,
 *   PluginState
 * } from '../../../src/types.js'
 */
/** @import { CustomDataset, SearchPluginOptions, SearchRequestConfig, SearchSuggestion } from './index.js' */

/**
 * The search plugin's reducer state values.
 *
 * @typedef {Object} SearchPluginStateValues
 * @property {boolean} isExpanded - whether the search form is open
 * @property {boolean} hasKeyboardFocusWithin - whether the input container shows a keyboard focus ring
 * @property {string} value - the text in the search input
 * @property {SearchSuggestion[]} suggestions - the suggestions for the current value
 * @property {boolean} areSuggestionsVisible
 * @property {boolean} hasFetchedSuggestions - whether a fetch has completed since the list was last shown
 * @property {boolean} hasSearchError - whether a dataset returned an error response
 * @property {number} selectedIndex - the highlighted suggestion's index, or -1 when none is highlighted
 * @property {boolean} [suggestionsVisible] - never set: the form reads it for `aria-expanded`, where
 *   `areSuggestionsVisible` appears to be meant
 */

/**
 * The search plugin's state.
 *
 * @typedef {PluginState & SearchPluginStateValues} SearchPluginState
 */

/**
 * Dispatches an action to the search plugin's reducer.
 *
 * @typedef {PluginState['dispatch']} SearchDispatch
 */

/**
 * The search plugin's configuration: its options, with the defaults from defaults.js applied.
 *
 * @typedef {PluginConfig & Omit<SearchPluginOptions, 'manifest'> & Required<Pick<SearchPluginOptions,
 *   'expanded' | 'showMarker' | 'placeholder' | 'minSearchLength' | 'maxSuggestions' | 'noResultsMessage'
 *   | 'searchErrorMessage'>>} SearchPluginConfig
 */

/**
 * The context the search plugin's components receive.
 *
 * @typedef {PluginContext & {
 *   pluginState: SearchPluginState,
 *   pluginConfig: SearchPluginConfig,
 *   iconRegistry: Record<string, string>,
 *   setApplicationMode: NonNullable<PluginContext['setApplicationMode']>,
 *   clearApplicationMode: NonNullable<PluginContext['clearApplicationMode']>
 * }} SearchContext
 */

/**
 * The context the search plugin's button callbacks receive.
 *
 * @typedef {CallbackContext & {
 *   pluginState: SearchPluginStateValues & { dispatch: SearchDispatch },
 *   pluginConfig: SearchPluginConfig
 * }} SearchCallbackContext
 */

/**
 * A search source as the plugin uses it: a {@link CustomDataset} or the built-in OS Names dataset.
 * `buildRequest` is also passed a function that returns the request built from `urlTemplate`, and
 * `label`, which is not documented, is read for error messages.
 *
 * @typedef {Omit<CustomDataset, 'buildRequest'> & {
 *   buildRequest?: (query: string, getDefaultRequest: () => SearchRequestConfig) => SearchRequestConfig | Request,
 *   label?: string
 * }} SearchDataset
 */

/**
 * The map markers. Their methods are attached when the map is ready, before search can be used.
 *
 * @typedef {MarkersState & Required<Pick<MarkersState, 'add' | 'remove'>>} SearchMarkers
 */

/**
 * The options the event handler factories receive.
 *
 * @typedef {Object} SearchEventOptions
 * @property {SearchDispatch} dispatch
 * @property {SearchDataset[]} datasets - the datasets to query
 * @property {PluginServices} services
 * @property {MapProvider} mapProvider
 * @property {RefObject<HTMLDivElement | null>} searchContainerRef - the search control's container
 * @property {SearchMarkers} markers
 * @property {MarkerOptions} [markerOptions] - options for the result marker
 * @property {SearchPluginOptions['transformRequest']} [transformRequest]
 * @property {boolean} [showMarker] - whether to place a marker at the result
 */

/**
 * The search plugin's event handlers, as returned by `attachEvents()`.
 *
 * @typedef {ReturnType<typeof import('./events/index.js').attachEvents>} SearchEvents
 */

export {}
