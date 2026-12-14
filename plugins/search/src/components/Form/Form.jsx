// src/plugins/search/Form.jsx
import { useEffect } from 'react'
import { Suggestions } from '../Suggestions/Suggestions'

/** @import { ReactNode, RefObject } from 'react' */
/** @import { AppState, PluginServices } from '../../../../../src/types.js' */
/** @import { SearchEvents, SearchPluginConfig, SearchPluginState } from '../../types.js' */

/**
 * @param {number} count - the number of suggestions
 * @param {boolean} hasSearchError
 * @param {string} searchErrorMessage
 * @param {string} noResultsMessage
 * @returns {string}
 */
const getResultMessage = (
  count,
  hasSearchError,
  searchErrorMessage,
  noResultsMessage
) => {
  if (hasSearchError) {
    return searchErrorMessage
  }
  if (count === 0) {
    return noResultsMessage
  }
  const plural = count === 1 ? 'result' : 'results'
  return `${count} ${plural} available`
}

/**
 * @param {SearchPluginConfig} pluginConfig
 * @param {SearchPluginState} pluginState
 * @param {AppState} appState
 */
const getFormStyle = (pluginConfig, pluginState, appState) => ({
  display: pluginConfig.expanded || pluginState.isExpanded ? 'flex' : undefined,
  ...(appState.breakpoint !== 'mobile' &&
    pluginConfig?.width && { width: pluginConfig.width })
})

// The input's combobox state: whether its list of suggestions is shown, and which one is highlighted.
// Set as attributes on the input itself, not spread, so linters can see the combobox has them
/**
 * @param {string} id
 * @param {SearchPluginState} pluginState
 * @param {SearchSuggestion[]} suggestions
 */
const getComboboxState = (id, pluginState, suggestions) => ({
  isExpanded: Boolean(pluginState.areSuggestionsVisible && suggestions.length),
  activeDescendant:
    pluginState.selectedIndex >= 0
      ? `${id}-search-suggestion-${pluginState.selectedIndex}`
      : undefined,
  describedBy: pluginState.value ? undefined : `${id}-search-hint`
})

/**
 * @typedef {Object} FormProps
 * @property {string} id - the app id, used to prefix element ids
 * @property {SearchPluginState} pluginState
 * @property {SearchPluginConfig} pluginConfig
 * @property {AppState} appState
 * @property {RefObject<HTMLInputElement | null>} inputRef
 * @property {SearchEvents} events
 * @property {PluginServices} services
 * @property {ReactNode} [children] - the close button
 */

/**
 * The search form: the combobox input, its status message and its suggestions.
 *
 * @param {FormProps} props
 */
export const Form = ({
  id,
  pluginState,
  pluginConfig,
  appState,
  inputRef,
  events,
  services,
  children // For SearchClose
}) => {
  const {
    areSuggestionsVisible,
    hasFetchedSuggestions,
    hasSearchError,
    suggestions = []
  } = pluginState
  const { noResultsMessage, searchErrorMessage } = pluginConfig

  // Announce when a fetch has completed (hasFetchedSuggestions flips to true),
  // not when the input is merely focused/clicked (SHOW_SUGGESTIONS resets it to false).
  useEffect(() => {
    if (!areSuggestionsVisible || !hasFetchedSuggestions) {
      return
    }
    services.announce(
      getResultMessage(
        suggestions.length,
        hasSearchError,
        searchErrorMessage,
        noResultsMessage
      )
    )
  }, [suggestions, hasFetchedSuggestions])

  const classNames = [
    'im-c-search-form',
    pluginConfig.expanded && 'im-c-search-form--default-expanded',
    'im-c-panel'
  ]
    .filter(Boolean)
    .join(' ')

  const showStatus =
    areSuggestionsVisible &&
    hasFetchedSuggestions &&
    (hasSearchError || !suggestions.length)
  const combobox = getComboboxState(id, pluginState, suggestions)

  return (
    <form
      id={`${id}-search-form`}
      role="search"
      className={classNames}
      style={getFormStyle(pluginConfig, pluginState, appState)}
      aria-controls={`${id}-viewport`}
      onSubmit={(event) => events.handleSubmit(event, appState, pluginState)}
    >
      {/* Hidden submit button - required for Enter key to trigger form submission */}
      <button
        type="submit"
        style={{ display: 'none' }}
        aria-hidden="true"
        tabIndex={-1}
      >
        Submit
      </button>

      <div
        className={`im-c-search__input-container${pluginState.hasKeyboardFocusWithin ? ' im-c-search__input-container--keyboard-focus-within' : ''}`}
      >
        <label htmlFor={`${id}-search-input`} className="im-u-visually-hidden">
          {pluginConfig.placeholder}
        </label>
        <input
          id={`${id}-search-input`}
          className="im-c-search__input"
          type="search"
          role="combobox"
          aria-expanded={combobox.isExpanded}
          aria-controls={`${id}-search-suggestions`}
          aria-activedescendant={combobox.activeDescendant}
          aria-describedby={combobox.describedBy}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder={pluginConfig.placeholder}
          name={`${id}-search-input`}
          spellCheck={false}
          enterKeyHint="search"
          value={pluginState.value}
          onClick={events.handleInputClick}
          onChange={(event) => events.handleInputChange(event, pluginState)}
          onFocus={() => events.handleInputFocus(appState.interfaceType)}
          onBlur={() => events.handleInputBlur(appState.interfaceType)}
          onKeyDown={(event) => events.handleInputKeyDown(event, pluginState)}
          ref={inputRef}
        />
        <span id={`${id}-search-hint`} className="im-c-search__hint">
          When search results are available use up and down arrows to review and
          enter to select. Touch device users, explore by touch or with swipe
          gestures.
        </span>
        {/* Close button passed as child */}
        {children}
      </div>
      {showStatus && (
        <div className="im-c-search__status" aria-hidden="true">
          {hasSearchError ? searchErrorMessage : noResultsMessage}
        </div>
      )}
      <Suggestions
        id={id}
        appState={appState}
        pluginState={pluginState}
        handleSuggestionClick={(suggestion) =>
          events.handleSuggestionClick(suggestion, appState)
        }
      />
    </form>
  )
}

/**
 * @import { SearchSuggestion } from '../../index.js'
 */
