/**
 * @import { PluginContext } from '../../../../src/types.js'
 * @import { MapKeySymbolDefinition } from '../index.js'
 */

/**
 * Add an entry to the key, shown alongside the entries from the datasets plugin. Entries are only
 * shown while the datasets plugin is in use.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {MapKeySymbolDefinition} symbolDefinition - The entry to add.
 */
export const addSymbol = ({ pluginState: { dispatch } }, symbolDefinition) => {
  dispatch({ type: 'ADD_KEY_SYMBOL', payload: symbolDefinition })
}
