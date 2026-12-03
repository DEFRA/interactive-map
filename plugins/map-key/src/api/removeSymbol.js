/**
 * @import { PluginContext } from '../../../../src/types.js'
 */

/**
 * Remove an entry added with `addSymbol`, matched by its `id`.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {{ id: string }} symbolDefinition - The entry to remove.
 * @param {string} symbolDefinition.id - ID of the entry to remove. Its other properties are ignored.
 */
export const removeSymbol = ({ pluginState: { dispatch } }, symbolDefinition) => {
  dispatch({ type: 'REMOVE_KEY_SYMBOL', payload: symbolDefinition })
}
