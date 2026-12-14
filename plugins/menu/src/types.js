// Types used across the menu plugin. The public options (MenuPluginOptions, MenuGroup, MenuItem) are
// in index.js.

/** @import { RefObject } from 'react' */
/** @import { PluginConfig, PluginContext, PluginState } from '../../../src/types.js' */
/** @import { MenuGroup, MenuItem } from './index.js' */

/**
 * A menu option as the plugin reads it: the documented {@link MenuItem}, plus properties the code
 * also accepts but which are not documented.
 *
 * @typedef {MenuItem & {
 *   value?: string,
 *   handleOnChange?: (checked: boolean) => void
 * }} MenuItemConfig
 */

/**
 * A menu group as the plugin reads it: the documented {@link MenuGroup}, plus properties the code also
 * accepts but which are not documented.
 *
 * @typedef {Omit<MenuGroup, 'items'> & { groupLabel?: string, items: MenuItemConfig[] }} MenuGroupConfig
 */

/**
 * The selected state of the menu: a radio group's selected option `id` keyed by the group's `id`, and
 * whether each checkbox is checked, keyed by the checkbox's `id`.
 *
 * @typedef {Record<string, string | boolean | undefined>} MenuState
 */

/**
 * The menu plugin's reducer state values.
 *
 * @typedef {Object} MenuPluginStateValues
 * @property {MenuGroupConfig[]} menu - the menu's groups, from the plugin configuration
 * @property {MenuState} menuState - the selected state of the menu
 */

/**
 * The menu plugin's state.
 *
 * @typedef {PluginState & MenuPluginStateValues} MenuPluginState
 */

/**
 * A reference to the menu plugin's current state, shared with other plugins through the
 * `menu:state` event.
 *
 * @typedef {RefObject<MenuPluginState>} MenuPluginStateRef
 */

/**
 * The menu plugin's configuration.
 *
 * @typedef {PluginConfig & { menu: MenuGroupConfig[] }} MenuPluginConfig
 */

/**
 * The context the menu plugin's components receive.
 *
 * @typedef {PluginContext & { pluginState: MenuPluginState, pluginConfig: MenuPluginConfig }} MenuContext
 */

/**
 * Dispatches an action to the menu plugin's reducer.
 *
 * @typedef {MenuPluginState['dispatch']} MenuDispatch
 */

export {}
