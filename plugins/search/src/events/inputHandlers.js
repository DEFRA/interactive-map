import { DEFAULTS } from '../defaults.js'

/** @import { ChangeEvent } from 'react' */
/** @import { InterfaceType } from '../../../../src/utils/detectInterfaceType.js' */
/** @import { SearchDispatch, SearchPluginStateValues } from '../types.js' */

/**
 * Creates the search input's event handlers.
 *
 * @param {Object} options
 * @param {SearchDispatch} options.dispatch
 * @param {((value: string) => void) & { cancel: () => void }} options.debouncedFetchSuggestions
 */
export const createInputHandlers = ({
  dispatch,
  debouncedFetchSuggestions
}) => ({
  handleInputClick() {
    dispatch({ type: 'SHOW_SUGGESTIONS' })
  },

  /** @param {InterfaceType} interfaceType */
  handleInputFocus(interfaceType) {
    dispatch({
      type: 'SET_KEYBOARD_FOCUS_WITHIN',
      payload: interfaceType === 'keyboard'
    })
  },

  /** @param {InterfaceType} interfaceType */
  handleInputBlur(interfaceType) {
    dispatch({ type: 'INPUT_BLUR', payload: interfaceType })
  },

  /**
   * @param {ChangeEvent<HTMLInputElement>} event
   * @param {SearchPluginStateValues} pluginState
   */
  handleInputChange(event, pluginState) {
    const value = event.target.value
    dispatch({ type: 'SET_VALUE', payload: value })

    // Typing after arrowing to a suggestion returns the focus ring to the input
    if (pluginState?.selectedIndex >= 0) {
      dispatch({ type: 'SET_SELECTED', payload: -1 })
      dispatch({ type: 'SET_KEYBOARD_FOCUS_WITHIN', payload: true })
    }

    if (value.length < DEFAULTS.minSearchLength) {
      debouncedFetchSuggestions.cancel()
      dispatch({
        type: 'UPDATE_SUGGESTIONS',
        payload: { results: [], hasError: false }
      })
      dispatch({ type: 'HIDE_SUGGESTIONS' })
      return
    }

    dispatch({ type: 'SHOW_SUGGESTIONS' })
    debouncedFetchSuggestions(value)
  }
})
