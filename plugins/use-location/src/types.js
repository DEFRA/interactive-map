// Type definitions for the use location plugin. Types only: nothing is exported at runtime.

/**
 * @import { ButtonClickHandler, PluginContext, PluginState, RegisteredButton } from '../../../src/types.js'
 */

/**
 * The use location plugin's reducer state.
 *
 * @typedef {Object} UseLocationStateValues
 * @property {string | null} errorMessage - the message shown when the location can't be found
 */

/**
 * The use location plugin's state, as its components receive it.
 *
 * @typedef {PluginState & UseLocationStateValues} UseLocationPluginState
 */

/**
 * The context the use location plugin's components receive.
 *
 * @typedef {PluginContext & { pluginState: UseLocationPluginState }} UseLocationContext
 */

/**
 * A registered button whose click handler the plugin sets, and clears with `null`. The core only calls
 * `onClick` when it is a function.
 *
 * @typedef {Omit<RegisteredButton, 'id' | 'onClick'> & { id: string, onClick?: ButtonClickHandler | null }}
 *   UseLocationButton
 */

/**
 * The props of the use location plugin's InitComponent: the context plus the plugin's buttons. The
 * plugin has no menu items, so every entry is a button.
 *
 * @typedef {UseLocationContext & { buttonConfig: Record<string, RegisteredButton> }} UseLocationInitProps
 */

export {}
