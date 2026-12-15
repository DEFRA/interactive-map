/** @import { SearchPluginStateValues } from './types.js' */
/** @import { SearchSuggestion } from './index.js' */

/** @type {SearchPluginStateValues} */
const initialState = {
  isExpanded: false,
  hasKeyboardFocusWithin: false,
  value: '',
  suggestions: [],
  areSuggestionsVisible: false,
  hasFetchedSuggestions: false,
  hasSearchError: false,
  selectedIndex: -1
}

/**
 * @param {SearchPluginStateValues} state
 * @param {boolean} payload - whether the form is open
 * @returns {SearchPluginStateValues}
 */
const toggleExpanded = (state, payload) => {
  return {
    ...state,
    isExpanded: payload,
    areSuggestionsVisible: payload,
    hasFetchedSuggestions: false,
    hasSearchError: false
  }
}

/**
 * @param {SearchPluginStateValues} state
 * @param {boolean} payload - whether the input container shows a keyboard focus ring
 * @returns {SearchPluginStateValues}
 */
const setKeyboardFocusWithin = (state, payload) => {
  return {
    ...state,
    hasKeyboardFocusWithin: payload,
    areSuggestionsVisible: true
  }
}

/**
 * @param {SearchPluginStateValues} state
 * @param {string} payload - the interface type when the input lost focus
 * @returns {SearchPluginStateValues}
 */
const inputBlur = (state, payload) => {
  return {
    ...state,
    hasKeyboardFocusWithin: false,
    areSuggestionsVisible:
      state.areSuggestionsVisible && payload !== 'keyboard',
    selectedIndex: -1
  }
}

/**
 * @param {SearchPluginStateValues} state
 * @param {string} payload - the input value
 * @returns {SearchPluginStateValues}
 */
const setValue = (state, payload) => {
  return {
    ...state,
    value: payload
  }
}

/**
 * @param {SearchPluginStateValues} state
 * @param {{ results: SearchSuggestion[], hasError: boolean }} payload
 * @returns {SearchPluginStateValues}
 */
const updateSuggestions = (state, payload) => {
  return {
    ...state,
    suggestions: payload.results,
    hasFetchedSuggestions: true,
    hasSearchError: payload.hasError
  }
}

/**
 * @param {SearchPluginStateValues} state
 * @returns {SearchPluginStateValues}
 */
const showSuggestions = (state) => {
  return {
    ...state,
    areSuggestionsVisible: true,
    hasFetchedSuggestions: false,
    hasSearchError: false
  }
}

/**
 * @param {SearchPluginStateValues} state
 * @returns {SearchPluginStateValues}
 */
const hideSuggestions = (state) => {
  return {
    ...state,
    areSuggestionsVisible: false,
    hasFetchedSuggestions: false,
    hasSearchError: false
  }
}

/**
 * @param {SearchPluginStateValues} state
 * @param {number} payload - the highlighted suggestion's index, or -1 for none
 * @returns {SearchPluginStateValues}
 */
const setSelected = (state, payload) => {
  return {
    ...state,
    selectedIndex: payload,
    areSuggestionsVisible: payload >= 0
  }
}

const actions = {
  TOGGLE_EXPANDED: toggleExpanded,
  SET_KEYBOARD_FOCUS_WITHIN: setKeyboardFocusWithin,
  INPUT_BLUR: inputBlur,
  SET_VALUE: setValue,
  UPDATE_SUGGESTIONS: updateSuggestions,
  SHOW_SUGGESTIONS: showSuggestions,
  HIDE_SUGGESTIONS: hideSuggestions,
  SET_SELECTED: setSelected
}

export { initialState, actions }
