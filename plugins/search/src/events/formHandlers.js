import { fetchSuggestions } from './fetchSuggestions.js'
import { showResult } from '../utils/showResult.js'
import { DEFAULTS } from '../defaults.js'

/** @import { FormEvent, KeyboardEvent, MouseEvent, RefObject } from 'react' */
/** @import { AppState, ButtonRefs } from '../../../../src/types.js' */
/** @import { SearchEventOptions, SearchPluginStateValues } from '../types.js' */

// Resolve the open trigger — a core-rendered MapButton. Prefer the shared buttonRefs
// map (keyed by the manifest button id), falling back to a DOM query on the button's
// class so focus restoration works even if the ref is transiently null / not yet set.
/**
 * @param {ButtonRefs} [buttonRefs]
 * @returns {HTMLElement | null}
 */
const getTriggerButton = (buttonRefs) =>
  buttonRefs?.current?.search ||
  /** @type {HTMLElement | null} */ (
    document.querySelector('.im-c-map-button--search')
  )

// Restore focus to the open trigger once the closing DOM has settled. The trigger only
// becomes focusable again a frame or two after the form closes (its hidden/exclusive
// state clears across re-renders), so keep trying until focus actually lands.
const MAX_FOCUS_FRAMES = 30

/** @param {ButtonRefs} [buttonRefs] */
const restoreTriggerFocus = (buttonRefs) => {
  let frames = 0
  const focusWhenReady = () => {
    const button = getTriggerButton(buttonRefs)
    if (button) {
      button.focus()
      if (document.activeElement === button) {
        return
      }
    }
    if (frames < MAX_FOCUS_FRAMES) {
      frames += 1
      requestAnimationFrame(focusWhenReady)
    }
  }
  requestAnimationFrame(focusWhenReady)
}

// Every focusable element on the page in tab order — including [tabindex] elements (e.g. the features
// list) and visually hidden but still-rendered ones (e.g. buttons search hides with opacity while open).
const TAB_STOP_SELECTOR = 'input, button, select, textarea, a[href], [tabindex]'
/** @returns {HTMLElement[]} */
const getTabStops = () =>
  Array.from(
    // Cast: the selector matches HTML elements; `disabled` is read from those that have it
    /** @type {NodeListOf<HTMLElement & { disabled?: boolean }>} */ (
      document.querySelectorAll(TAB_STOP_SELECTOR)
    )
  ).filter(
    (el) => el.tabIndex >= 0 && !el.disabled && el.getClientRects().length > 0
  )

// The form renders apart from its trigger (a slot's controls come before its buttons), so native
// Tab order would leave the form for whatever happens to follow it in the DOM. Continue from the
// trigger's position instead: Tab past the last element goes to whatever follows the trigger,
// Shift+Tab past the first returns to the trigger. handleOutside then closes search as usual.
/**
 * @param {KeyboardEvent<HTMLDivElement>} event
 * @param {ButtonRefs} buttonRefs
 * @param {RefObject<HTMLDivElement | null>} searchContainerRef
 */
const tabOutFromTrigger = (event, buttonRefs, searchContainerRef) => {
  const trigger = getTriggerButton(buttonRefs)
  if (event.key !== 'Tab' || !trigger) {
    return
  }
  const stops = getTabStops()
  const adjacent =
    stops[
      stops.indexOf(/** @type {HTMLElement} */ (event.target)) +
        (event.shiftKey ? -1 : 1)
    ]
  if (searchContainerRef.current?.contains(adjacent)) {
    return
  }
  // Nothing after the trigger means it's the page's last tab stop: let focus leave the page natively.
  const target = event.shiftKey ? trigger : stops[stops.indexOf(trigger) + 1]
  if (!target) {
    return
  }
  event.preventDefault()
  target.focus()
}

/**
 * Creates the search form's event handlers.
 *
 * @param {SearchEventOptions} options
 */
export const createFormHandlers = ({
  dispatch,
  services,
  searchContainerRef,
  mapProvider,
  markers,
  datasets,
  transformRequest,
  showMarker,
  markerOptions
}) => {
  let lastFetchedValue = ''

  return {
    /**
     * @param {KeyboardEvent<HTMLDivElement>} event
     * @param {ButtonRefs} buttonRefs
     */
    handleTabOut(event, buttonRefs) {
      tabOutFromTrigger(event, buttonRefs, searchContainerRef)
    },

    /**
     * @param {MouseEvent<HTMLButtonElement>} _e
     * @param {AppState} appState
     */
    handleCloseClick(_e, appState) {
      dispatch({ type: 'TOGGLE_EXPANDED', payload: false })
      dispatch({
        type: 'UPDATE_SUGGESTIONS',
        payload: { results: [], hasError: false }
      })
      dispatch({ type: 'SET_VALUE', payload: '' })
      restoreTriggerFocus(appState?.buttonRefs)
      markers.remove('search')
      services.eventBus.emit('search:clear')
      services.eventBus.emit('search:close')
    },

    /**
     * @param {FormEvent<HTMLFormElement>} e
     * @param {AppState} appState
     * @param {SearchPluginStateValues} pluginState
     */
    async handleSubmit(e, appState, pluginState) {
      e.preventDefault()
      const { suggestions, selectedIndex, value } = pluginState
      const trimmedValue = value?.trim()

      dispatch({ type: 'SET_SELECTED', payload: -1 })
      dispatch({ type: 'HIDE_SUGGESTIONS' })

      if (selectedIndex >= 0) {
        const suggestion = suggestions[selectedIndex]
        dispatch({ type: 'SET_VALUE', payload: suggestion.text })
        showResult({
          suggestion,
          query: suggestion.text,
          services,
          mapProvider,
          markers,
          showMarker,
          markerOptions
        })
        return
      }

      if (trimmedValue?.length < DEFAULTS.minSearchLength) {
        return
      }

      let newSuggestions = suggestions
      if (!suggestions.length || trimmedValue !== lastFetchedValue) {
        const { results, sanitisedValue } = await fetchSuggestions(
          trimmedValue,
          datasets,
          dispatch,
          transformRequest
        )
        newSuggestions = results
        lastFetchedValue = sanitisedValue
      }

      if (newSuggestions.length) {
        if (appState.breakpoint === 'mobile') {
          dispatch({ type: 'TOGGLE_EXPANDED', payload: false })
          services.eventBus.emit('search:close')
        }
        showResult({
          suggestion: newSuggestions[0],
          query: value,
          services,
          mapProvider,
          markers,
          showMarker,
          markerOptions
        })
      }
    }
  }
}
