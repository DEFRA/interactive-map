import { useLayoutEffect, useContext } from 'react'
import { useApp } from '../store/appContext.js'
import { useConfig } from '../store/configContext.js'
import { PluginContext } from '../store/PluginProvider.jsx'

/**
 * @import { AppAction, AppStateValues, ContextCallback, EvaluateProp } from '../../types.js'
 */

/**
 * @typedef {Object} EvaluateButtonStateOptions
 * @property {{ id: string } & Partial<Record<ButtonStateProp, ContextCallback<boolean>>>} btn - a button or menu
 *   item definition
 * @property {string} pluginId
 * @property {AppStateValues} appState
 * @property {(action: AppAction) => void} dispatch
 * @property {EvaluateProp} evaluateProp
 */

/**
 * @typedef {'enableWhen' | 'hiddenWhen' | 'pressedWhen' | 'expandedWhen'} ButtonStateProp
 */

/**
 * Evaluates a button's state callbacks and dispatches an action for each state that has changed.
 *
 * @param {EvaluateButtonStateOptions} options
 */
function evaluateButtonState({
  btn,
  pluginId,
  appState,
  dispatch,
  evaluateProp
}) {
  /** @type {Array<{ prop: ButtonStateProp, state: Set<string>, action: string, invert?: boolean, key: string }>} */
  const checks = [
    {
      prop: 'enableWhen',
      state: appState.disabledButtons,
      action: 'TOGGLE_BUTTON_DISABLED',
      invert: true,
      key: 'isDisabled'
    },
    {
      prop: 'hiddenWhen',
      state: appState.hiddenButtons,
      action: 'TOGGLE_BUTTON_HIDDEN',
      key: 'isHidden'
    },
    {
      prop: 'pressedWhen',
      state: appState.pressedButtons,
      action: 'TOGGLE_BUTTON_PRESSED',
      key: 'isPressed'
    },
    {
      prop: 'expandedWhen',
      state: appState.expandedButtons,
      action: 'TOGGLE_BUTTON_EXPANDED',
      key: 'isExpanded'
    }
  ]

  checks.forEach(({ prop, state, action, key, invert }) => {
    if (typeof btn[prop] !== 'function') {
      return
    }

    try {
      const result = evaluateProp(btn[prop], pluginId)
      const next = invert ? !result : result
      const current = state.has(btn.id)

      if (current !== next) {
        dispatch({ type: action, payload: { id: btn.id, [key]: next } })
      }
    } catch (err) {
      console.warn(`${prop} error for button ${btn.id}:`, err)
    }
  })
}

/**
 * Evaluates the `enableWhen`, `hiddenWhen`, `pressedWhen` and `expandedWhen` callbacks of every plugin
 * button and menu item, and marks the plugins as evaluated once no button state changes.
 *
 * @param {EvaluateProp} evaluateProp
 */
export function useButtonStateEvaluator(evaluateProp) {
  const appState = useApp()
  const { pluginRegistry } = useConfig()
  const pluginContext = useContext(PluginContext)

  useLayoutEffect(() => {
    if (!appState?.dispatch || !pluginContext) {
      return
    }

    const { dispatch } = appState
    let dispatchCount = 0

    const trackingDispatch = (/** @type {AppAction} */ action) => {
      dispatchCount++
      dispatch(action)
    }

    pluginRegistry.registeredPlugins.forEach((plugin) => {
      const buttons = (plugin?.manifest?.buttons ?? []).flatMap((b) => [
        b,
        ...(b.menuItems ?? [])
      ])

      buttons.forEach((btn) =>
        evaluateButtonState({
          btn,
          pluginId: plugin.id,
          appState,
          dispatch: trackingDispatch,
          evaluateProp
        })
      )
    })

    if (dispatchCount === 0 && !appState.arePluginsEvaluated) {
      // No changes and flag not yet set — all button states have settled.
      dispatch({ type: 'PLUGINS_EVALUATED' })
    }
  }, [appState, pluginContext, evaluateProp])
}
