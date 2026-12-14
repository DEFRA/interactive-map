// src/core/pluginApiWrapper.js
import { useRef, useEffect } from 'react'
import { useConfig } from '../store/configContext.js'
import { useApp } from '../store/appContext.js'
import { useMap } from '../store/mapContext.js'
import { useService } from '../store/serviceContext.js'
import { usePlugin } from '../store/PluginProvider.jsx'

/**
 * @import { RefObject } from 'react'
 * @import { PluginApiMethod, PluginConfig, PluginContext } from '../../types.js'
 */

/**
 * The latest plugin context, kept for the plugin's API methods. It is set after each render.
 *
 * @typedef {Pick<PluginContext, 'appConfig' | 'appState' | 'mapState' | 'services' | 'mapProvider' |
 *   'pluginState'>} PluginApiState
 */

/**
 * Wraps a plugin API function so it can be called outside React.
 *
 * Hooks are used internally to keep a ref of latest state, but the returned
 * function itself can be called from anywhere safely.
 *
 * @param {PluginApiMethod} fn - Original API function
 * @param {Object} options
 * @param {string} options.pluginId - Plugin ID
 * @param {PluginConfig} options.pluginConfig - Plugin config
 * @param {RefObject<PluginApiState | null>} options.stateRef - Ref holding the current state
 * @returns {(...args: unknown[]) => unknown} Wrapped function callable anywhere
 */
export function withPluginApiContexts(
  fn,
  { pluginId, pluginConfig, stateRef }
) {
  return (/** @type {unknown[]} */ ...args) => {
    const state = stateRef.current
    if (!state) {
      throw new Error(
        `Plugin API "${pluginId}" called before state is initialized`
      )
    }
    return fn({ ...state, pluginConfig, pluginId }, ...args)
  }
}

/**
 * Hook to create a state ref for a plugin.
 *
 * Returns a ref that is updated on each render with the latest context.
 * This should be called **inside PluginInits**.
 *
 * @param {string} pluginId
 * @returns {RefObject<PluginApiState | null>}
 */
export function usePluginApiState(pluginId) {
  const stateRef = useRef(/** @type {PluginApiState | null} */ (null))

  const appConfig = useConfig()
  const appState = useApp()
  const mapState = useMap()
  const services = useService()
  const pluginState = usePlugin(pluginId)

  useEffect(() => {
    stateRef.current = {
      appConfig,
      appState,
      mapState,
      services,
      mapProvider: appConfig.mapProvider,
      pluginState
    }
  })

  return stateRef
}
