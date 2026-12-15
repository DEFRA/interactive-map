import './menu.scss'

/**
 * @import { PluginDescriptor, PluginManifest } from '../../../src/types.js'
 */

/**
 * When a menu group or item is shown. `true` or `false`, or `{ menu: { groupId: values } }` to show it
 * only while every listed group's selected value is one of its values.
 *
 * @typedef {boolean | { menu?: Record<string, string[]> }} MenuVisibleWhen
 */

/**
 * An option in a menu group.
 *
 * @typedef {Object} MenuItem
 *
 * @property {string} id
 * The option's value: a radio group's value, or a checkbox's ID.
 *
 * @property {string} label
 * Text shown beside the option.
 *
 * @property {boolean} [checked]
 * Checkbox groups only. Whether the checkbox starts checked, when the URL doesn't set the group.
 *
 * @property {MenuVisibleWhen} [visibleWhen]
 * When the option is shown.
 */

/**
 * A group of radios or checkboxes in the menu. Its state is kept in the URL, in a parameter named
 * after the group's `id`.
 *
 * @typedef {Object} MenuGroup
 *
 * @property {string} id
 * Unique identifier for the group, also used as its URL parameter.
 *
 * @property {string} [label]
 * The group's legend.
 *
 * @property {'radio' | 'checkbox'} type
 * Whether one option (radio) or any number of options (checkbox) can be selected.
 *
 * @property {string} [value]
 * Radio groups only. The selected option's `id`, when the URL doesn't set it.
 *
 * @property {MenuItem[]} items
 * The group's options.
 *
 * @property {MenuVisibleWhen} [visibleWhen]
 * When the group is shown. A hidden group's URL parameter is removed.
 */

/**
 * Options for the menu plugin.
 *
 * @typedef {Object} MenuPluginOptions
 *
 * @property {MenuGroup[]} menu
 * The menu's groups of options. Datasets can be shown or hidden by the selected options with their
 * own {@link Dataset.visibleWhen visibleWhen}.
 *
 * @property {Partial<PluginManifest>} [manifest]
 * Overrides for the plugin's buttons, panels and controls, matched by `id`. See
 * {@link PluginDescriptor.manifest}.
 */

/**
 * Creates the menu plugin, which shows groups of radios and checkboxes that control which datasets are
 * shown, and keeps the choices in the URL. It's in early development, and has no methods.
 *
 * @param {MenuPluginOptions} [options] - required in practice (`menu` is required); the empty default
 *   is cast because it only guards against a missing argument
 * @returns {PluginDescriptor & Partial<MenuPluginOptions> & { noKeyItemText: string }}
 */
export default function createPlugin(
  options = /** @type {MenuPluginOptions} */ ({})
) {
  return {
    noKeyItemText: 'No features displayed',
    ...options,
    id: 'menu',
    load: async () => {
      const module = (
        await import(/* webpackChunkName: "im-menu-plugin" */ './manifest.js')
      ).manifest
      return module
    }
  }
}
