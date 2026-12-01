/**
 * @import { PluginContext } from '../../../../src/types.js'
 */

/**
 * Remove an entry added with `addSymbol`, matched by its `id`.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {{ id: string }} keyDefinition - The entry to remove. Only its `id` is used.
 */
export const removeSymbol = ({ pluginState: { dispatch } }, keyDefinition) => {
  dispatch({ type: 'REMOVE_KEY_SYMBOL', payload: keyDefinition })
}
