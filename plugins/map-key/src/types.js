// Type definitions shared by the map key plugin's files. Public types are in index.js.

/**
 * @import { PluginConfig, PluginContext, PluginState } from '../../../src/types.js'
 * @import { DatasetStyle } from '../../datasets/src/index.js'
 * @import { MapKeyGroupConfig } from './index.js'
 */

/**
 * A key entry's style. The datasets plugin always sets `strokeWidth`.
 *
 * @typedef {DatasetStyle & { strokeWidth: number }} MapKeyStyle
 */

/**
 * An entry in the key: from a dataset or sublayer (`type: 'dataset'`), or added with `addSymbol`
 * (`type: 'manual'`).
 *
 * @typedef {Object} MapKeyKeyDefinition
 * @property {string} id
 * @property {'dataset' | 'manual'} [type]
 * @property {string} [label]
 * @property {string} [groupId]
 * @property {string} [groupLabel]
 * @property {boolean} [hasSymbol] - whether the entry's style draws a symbol
 * @property {boolean} [hasPattern] - whether the entry's style has a fill pattern
 * @property {MapKeyStyle} style
 * @property {string | Record<string, string>} [symbolDescription]
 */

/**
 * A group in the plugin state: from the plugin's `groups` option (no `type`), or created for an entry
 * added with `addSymbol`.
 *
 * @typedef {MapKeyGroupConfig & {
 *   id: string,
 *   type?: 'flat' | 'group',
 *   label?: string
 * }} MapKeyStateGroup
 */

/**
 * A key item with a single entry and no heading.
 *
 * @typedef {Object} MapKeyFlatItem
 * @property {'flat'} type
 * @property {string} id
 * @property {MapKeyKeyDefinition} keyDefinition
 * @property {string} [groupLabel]
 * @property {'ramp'} [groupStyle]
 */

/**
 * A key item with a heading and a list of entries.
 *
 * @typedef {Object} MapKeyGroupedItem
 * @property {'group'} type
 * @property {string} id
 * @property {string} [groupLabel]
 * @property {'ramp'} [groupStyle]
 * @property {MapKeyKeyDefinition[]} keyDefinitions
 */

/**
 * An item shown in the key.
 *
 * @typedef {MapKeyFlatItem | MapKeyGroupedItem} MapKeyGroupItem
 */

/**
 * The parts of the datasets plugin's registry that the map key uses.
 *
 * @typedef {Object} MapKeyDatasetRegistry
 * @property {() => { items: MapKeyGroupItem[], hasGroups: boolean }} keyItems
 * Returns the key items for the visible datasets. The result is cached until the datasets change.
 * @property {(menuState: unknown) => void} invalidateKeyItemsOnMenuStateChange
 * Clears the cached key items when the menu state has changed.
 */

/**
 * The values in the map key plugin's reducer state.
 *
 * @typedef {Object} MapKeyStateValues
 * @property {MapKeyKeyDefinition[]} keyDefinitions - entries added with `addSymbol`
 * @property {MapKeyStateGroup[]} groups
 * @property {MapKeyDatasetRegistry | null} datasetRegistry - this map's datasets registry, if the
 *   datasets plugin is in use
 */

/**
 * The map key plugin's state.
 *
 * @typedef {PluginState & MapKeyStateValues} MapKeyPluginState
 */

/**
 * The map key plugin's configuration.
 *
 * @typedef {PluginConfig & {
 *   noKeyItemText: string,
 *   groups?: Record<string, MapKeyGroupConfig>
 * }} MapKeyPluginConfig
 */

/**
 * The context the map key plugin's components receive.
 *
 * @typedef {PluginContext & { pluginState: MapKeyPluginState, pluginConfig: MapKeyPluginConfig }} MapKeyContext
 */

/**
 * The context the map key plugin's API methods receive.
 *
 * @typedef {MapKeyContext & { pluginId: string }} MapKeyApiContext
 */

export {}
