import './mapKey.scss'

/**
 * Display options for a group of key entries.
 *
 * @typedef {Object} MapKeyGroupConfig
 *
 * @property {string} [groupLabel]
 * Heading shown above the group. Replaces the heading the group's entries provide.
 *
 * @property {'ramp'} [groupStyle]
 * How the group's entries are laid out. `'ramp'` shows them as touching bands, each filled with the
 * entry's fill or fill pattern and outlined in its stroke colour: in a row with each label centred
 * below its band when every label fits on one line, otherwise stacked with each label beside its
 * band. When any entry has a stroke, the bands are separated by a small gap. A group with any
 * symbol entries is shown without a groupStyle.
 */

/**
 * Options for the map key plugin.
 *
 * @typedef {Object} MapKeyPluginOptions
 *
 * @property {string} [noKeyItemText='No features displayed']
 * Text shown in the key panel when it has no visible entries to display.
 *
 * @property {Object<string, MapKeyGroupConfig>} [groups]
 * Display options for key groups, keyed by group id.
 *
 * @property {Partial<import('../../../src/types.js').PluginManifest>} [manifest]
 * Overrides for the plugin's buttons, panels and controls, matched by `id`.
 */

/**
 * An entry added to the key with `addSymbol`.
 *
 * @typedef {Object} MapKeySymbolDefinition
 *
 * @property {string} id
 * Unique identifier for the entry. Used to remove it.
 *
 * @property {string} [label]
 * Text shown beside the entry's symbol.
 *
 * @property {string} [groupLabel]
 * Heading of the group to show the entry in. Entries with the same group are shown together.
 *
 * @property {string} [groupId]
 * Id of the group to show the entry in. Defaults to `groupLabel` in lower case, with spaces replaced by
 * hyphens, so the entry joins a datasets group with the same id.
 *
 * @property {Object} [style]
 * How the entry's symbol looks, using the same properties as a dataset's `style`: for example
 * `stroke`, `strokeWidth`, `fill`, `fillPattern`, `symbol` and `symbolDescription`.
 */

/**
 * The map key plugin's methods, available on the plugin once the map is ready.
 *
 * @typedef {Object} MapKeyPluginMethods
 *
 * @property {(symbolDefinition: MapKeySymbolDefinition) => void} addSymbol
 * Add an entry to the key, shown alongside the entries from the datasets plugin. Entries are only
 * shown while the datasets plugin is in use.
 *
 * @property {(symbolDefinition: { id: string }) => void} removeSymbol
 * Remove an entry added with `addSymbol`, matched by its `id`.
 */

/**
 * The map key plugin. Its methods are added once the map is ready.
 *
 * @typedef {import('../../../src/types.js').PluginDescriptor & MapKeyPluginMethods} MapKeyPlugin
 */

/**
 * Creates the map key plugin, which shows a key of the symbols on the map in a panel. Its entries
 * come from the datasets plugin's datasets and sublayers with `showInKey: true`, and from `addSymbol`.
 *
 * @param {MapKeyPluginOptions} [options]
 * @returns {MapKeyPlugin}
 */
export default function createPlugin (options = {}) {
  // Cast: the methods are added when the map is ready (see PluginInits.jsx)
  return /** @type {MapKeyPlugin} */ ({
    noKeyItemText: 'No features displayed',
    ...options,
    id: 'mapKey',
    load: async () => {
      const module = (await import(/* webpackChunkName: "im-map-key-plugin" */ './manifest.js')).manifest
      return module
    }
  })
}
