import { debounce } from '../../../../src/utils/debounce.js'
import { fetchSuggestions } from './fetchSuggestions.js'
import { createFormHandlers } from './formHandlers.js'
import { createInputHandlers } from './inputHandlers.js'
import { createSuggestionHandlers } from './suggestionHandlers.js'

/** @import { SearchEventOptions } from '../types.js' */

const DEBOUNCE_FETCH_TIME = 350

/**
 * Creates the search control's event handlers.
 *
 * @param {SearchEventOptions} args
 */
export function attachEvents(args) {
  const { dispatch, searchContainerRef } = args

  // Debounce data fetching
  const debouncedFetchSuggestions = debounce(
    (/** @type {string} */ value) =>
      fetchSuggestions(value, args.datasets, dispatch, args.transformRequest),
    DEBOUNCE_FETCH_TIME
  )

  // Compose all handler sets
  const formHandlers = createFormHandlers(args)
  const inputHandlers = createInputHandlers({
    ...args,
    debouncedFetchSuggestions
  })
  const suggestionHandlers = createSuggestionHandlers(args)

  // Return single unified event API
  return {
    ...formHandlers,
    ...inputHandlers,
    ...suggestionHandlers,

    /**
     * Closes search when focus or a pointer press lands outside the search control. Listened for only
     * while the control is mounted, so the container ref is set.
     *
     * @param {Event} e
     */
    handleOutside(e) {
      if (
        /** @type {HTMLDivElement} */ (searchContainerRef.current).contains(
          /** @type {Node | null} */ (e.target)
        )
      ) {
        return
      }
      dispatch({ type: 'TOGGLE_EXPANDED', payload: false })
      args.services.eventBus.emit('search:close')
    }
  }
}
