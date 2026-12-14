// src/App/store/PluginProvider.jsx
import React, {
  createContext,
  useReducer,
  useContext,
  useMemo,
  useRef
} from 'react'
import { useConfig } from '../store/configContext.js'

/**
 * @import { ReactNode, RefObject } from 'react'
 * @import { PluginAction, PluginReducerAction, PluginState, PluginStateValues } from '../../types.js'
 */

/** @typedef {PluginAction & { pluginId?: string }} ScopedPluginAction */

/** @typedef {Record<string, Record<string, RefObject<HTMLElement | null>>>} PluginRefs */

/**
 * @typedef {Object} PluginContextValue
 * @property {Record<string, PluginStateValues>} state - each plugin's state values, by plugin id
 * @property {(action: ScopedPluginAction) => void} dispatch
 * @property {RefObject<PluginRefs>} refs - each plugin's refs, by plugin id and then key
 * @property {(pluginId: string, key: string) => RefObject<HTMLElement | null>} getPluginRef
 */

export const PluginContext = createContext(
  /** @type {PluginContextValue | null} */ (null)
)

/**
 * Makes a plugin's reducer from its action handlers.
 *
 * @param {Record<string, PluginReducerAction>} [actionsMap]
 * @returns {(state: PluginStateValues | undefined, action: PluginAction) => PluginStateValues}
 */
export function makeReducer(actionsMap) {
  return (state = {}, action) => {
    const reducerFn = actionsMap?.[action?.type]
    return reducerFn ? reducerFn(state, action.payload) : state
  }
}

/**
 * @param {Object} props
 * @param {ReactNode} [props.children]
 */
export const PluginProvider = ({ children }) => {
  const { pluginRegistry } = useConfig()
  /** @type {Record<string, ReturnType<typeof makeReducer>>} */
  const pluginReducers = {}
  /** @type {Record<string, PluginStateValues>} */
  const initialState = {}
  const refs = useRef(/** @type {PluginRefs} */ ({})) // Persistent ref registry

  // Build plugin definitions and initial state
  pluginRegistry.registeredPlugins.forEach((plugin) => {
    const reducerDef = plugin.reducer
    if (reducerDef) {
      const { initialState: init, actions } = reducerDef
      pluginReducers[plugin.id] = makeReducer(actions)
      initialState[plugin.id] = init
    }

    // Initialize ref registry for each plugin
    if (!refs.current[plugin.id]) {
      refs.current[plugin.id] = {}
    }
  })

  // Combined reducer
  /**
   * @param {Record<string, PluginStateValues>} pluginState
   * @param {ScopedPluginAction} action
   * @returns {Record<string, PluginStateValues>}
   */
  const combinedReducer = (pluginState, action) => {
    const { pluginId } = action
    if (pluginId && pluginReducers[pluginId]) {
      return {
        ...pluginState,
        [pluginId]: pluginReducers[pluginId](pluginState[pluginId], action)
      }
    }
    return pluginState
  }

  const [state, dispatch] = useReducer(combinedReducer, initialState)

  // Stable ref getter
  /**
   * @param {string} pluginId
   * @param {string} key
   * @returns {RefObject<HTMLElement | null>}
   */
  const getPluginRef = (pluginId, key) => {
    if (!refs.current[pluginId]) {
      refs.current[pluginId] = {}
    }
    if (!refs.current[pluginId][key]) {
      refs.current[pluginId][key] = React.createRef()
    }
    return refs.current[pluginId][key]
  }

  const contextValue = useMemo(
    () => ({
      state,
      dispatch,
      refs, // persist refs identity here
      getPluginRef
    }),
    [state, dispatch]
  ) // refs excluded to keep identity stable

  return (
    <PluginContext.Provider value={contextValue}>
      {children}
    </PluginContext.Provider>
  )
}

// Hook
/**
 * Returns a plugin's state values, plus a dispatch and refs scoped to the plugin. A plugin can
 * narrow the result with its own state type, for example `PluginState & { mode: string }`.
 *
 * @param {string} [pluginId] - undefined for a core control or panel, which has no plugin state
 * @returns {PluginState & PluginStateValues}
 */
export const usePlugin = (pluginId) => {
  const context = useContext(PluginContext)
  if (!context) {
    throw new Error('usePlugin must be used within PluginProvider')
  }

  const { state, dispatch, refs, getPluginRef } = context
  // The key the plugin's state and refs are held under. With no plugin id, it is 'undefined', as when
  // the id itself was used as the key.
  const stateKey = String(pluginId)

  // Create plugin-specific refs container
  if (!refs.current[stateKey]) {
    refs.current[stateKey] = {}
  }

  return {
    ...state[stateKey],
    dispatch: (/** @type {PluginAction} */ action) =>
      dispatch({ ...action, pluginId }),
    refs: refs.current[stateKey], // stable identity object
    useRef: (/** @type {string} */ key) => getPluginRef(stateKey, key)
  }
}
