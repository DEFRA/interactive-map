// Type definitions for the map styles plugin. Types only: nothing is exported at runtime.

/**
 * @import { MapStyleConfig, PluginConfig, PluginContext } from '../../../src/types.js'
 */

/**
 * The map styles plugin's configuration.
 *
 * @typedef {PluginConfig & { mapStyles: MapStyleConfig[] }} MapStylesPluginConfig
 */

/**
 * The context the map styles plugin's components receive.
 *
 * @typedef {PluginContext & { pluginConfig: MapStylesPluginConfig }} MapStylesContext
 */

/**
 * A map size.
 *
 * @typedef {'small' | 'medium' | 'large'} MapSize
 */

export {}
