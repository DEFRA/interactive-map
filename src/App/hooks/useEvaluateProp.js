// src/core/hooks/useEvaluateProp.js
import { useConfig } from '../store/configContext.js'
import { useApp } from '../store/appContext.js'
import { useMap } from '../store/mapContext.js'
import { useService } from '../store/serviceContext.js'
import { useContext } from 'react'
import { PluginContext } from '../store/PluginProvider.jsx'
import { getIconRegistry } from '../registry/iconRegistry.js'

/**
 * @import { CallbackContext, ContextCallback, EvaluateProp, PluginAction } from '../../types.js'
 */

/**
 * Returns a function that evaluates a config property that can be a value or a callback. The
 * function also carries the base context (`ctx`) that callbacks receive.
 *
 * @returns {EvaluateProp & { ctx: Omit<CallbackContext, 'pluginConfig' | 'pluginState' | 'pluginStates'> }}
 */
export function useEvaluateProp() {
  const appConfig = useConfig()
  const appState = useApp()
  const mapState = useMap()
  const services = useService()
  const pluginContext = useContext(PluginContext)

  const ctx = {
    appConfig,
    appState,
    mapState,
    services,
    mapProvider: appConfig?.mapProvider,
    iconRegistry: getIconRegistry()
  }

  /**
   * @param {string} [pluginId]
   * @returns {Pick<CallbackContext, 'pluginConfig' | 'pluginState' | 'pluginStates'>}
   */
  function buildPluginContext(pluginId) {
    if (!pluginId) {
      return { pluginStates: pluginContext?.state ?? {} }
    }

    const pluginEntry = appConfig.pluginRegistry.registeredPlugins.find(
      (p) => p.id === pluginId
    )
    const pluginConfig = pluginEntry
      ? { pluginId: pluginEntry.id, ...pluginEntry.config }
      : {}

    // Only include isolated plugin state when the plugin has registered a reducer.
    // Framework entries like 'appConfig' have no reducer so their buttons get pluginStates instead.
    if (Object.hasOwn(pluginContext?.state ?? {}, pluginId)) {
      const stateForPlugin = pluginContext?.state?.[pluginId] ?? {}
      // Scope dispatch to this plugin, mirroring usePlugin — the combined reducer
      // routes by action.pluginId, so an unscoped dispatch would be a no-op.
      const pluginState = {
        ...stateForPlugin,
        dispatch: (/** @type {PluginAction} */ action) =>
          pluginContext?.dispatch?.({ ...action, pluginId })
      }
      return { pluginConfig, pluginState }
    }

    return { pluginConfig, pluginStates: pluginContext?.state ?? {} }
  }

  /**
   * @template T
   * @param {T | ContextCallback<T>} prop
   * @param {string} [pluginId]
   * @returns {T}
   */
  function evaluateProp(prop, pluginId) {
    /** @type {CallbackContext} */
    const fullContext = { ...ctx, ...buildPluginContext(pluginId) }
    return typeof prop === 'function'
      ? /** @type {ContextCallback<T>} */ (prop)(fullContext)
      : prop
  }

  evaluateProp.ctx = ctx
  return evaluateProp
}
