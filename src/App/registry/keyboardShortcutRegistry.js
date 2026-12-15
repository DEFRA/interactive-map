// src/core/registry/keyboardShortcutRegistry.js
import { coreShortcuts } from '../controls/keyboardShortcuts.js'

/** @import { KeyboardShortcutDefinition } from '../../types.js' */

/**
 * @typedef {Object} KeyboardShortcutState
 * @property {KeyboardShortcutDefinition[]} pluginShortcutHelp - the plugin shortcuts in the order they were registered
 * @property {Set<string>} pluginShortcutIds - the ids of the plugin shortcuts
 * @property {Set<string>} providerSupportedIds - the ids of the core shortcuts the map provider supports
 */

// State is passed in explicitly, rather than held at module scope, so each map instance gets its own registry and can't leak shortcuts or provider support into another map's help panel.

/**
 * @param {KeyboardShortcutState} state
 * @param {{ pluginId?: string, shortcut: KeyboardShortcutDefinition }} args
 */
const _registerKeyboardShortcut = (state, { shortcut }) => {
  const { pluginShortcutHelp, pluginShortcutIds } = state
  if (pluginShortcutIds.has(shortcut.id)) {
    pluginShortcutHelp[
      pluginShortcutHelp.findIndex((s) => s.id === shortcut.id)
    ] = shortcut
  } else {
    pluginShortcutIds.add(shortcut.id)
    pluginShortcutHelp.push(shortcut)
  }
}

/**
 * @param {KeyboardShortcutState} state
 * @param {string[]} [ids]
 */
const _setProviderSupportedShortcuts = (state, ids = []) => {
  state.providerSupportedIds = new Set(ids)
}

/**
 * @param {KeyboardShortcutState} state
 * @param {Record<string, unknown>} [appConfig]
 * @returns {KeyboardShortcutDefinition[]}
 */
const _getKeyboardShortcuts = (state, appConfig = {}) => {
  const filteredCore = coreShortcuts.filter((s) => {
    // Must be supported by the map provider, unless the shortcut is map-provider-agnostic (no capability dependency, so no adapter needs to declare it).
    if (!s.mapProviderAgnostic && !state.providerSupportedIds.has(s.id)) {
      return false
    }
    // Check requiredConfig - all specified config values must be truthy
    if (s.requiredConfig) {
      return s.requiredConfig.every((key) => appConfig[key])
    }
    return true
  })

  return [
    ...filteredCore, // supported core shortcuts
    ...state.pluginShortcutHelp // plugin-defined shortcuts (deduped)
  ]
}

// One instance per map — see initialiseApp.js's getOrCreateRegistries.
export function createKeyboardShortcutRegistry() {
  /** @type {KeyboardShortcutState} */
  const state = {
    // Stores the actual shortcut objects in insertion order
    pluginShortcutHelp: [],
    // Tracks only IDs for O(1) duplicate detection
    pluginShortcutIds: new Set(),
    providerSupportedIds: new Set()
  }

  return {
    /** @param {{ pluginId?: string, shortcut: KeyboardShortcutDefinition }} args */
    registerKeyboardShortcut: (args) => _registerKeyboardShortcut(state, args),
    /** @param {string[]} [ids] */
    setProviderSupportedShortcuts: (ids) =>
      _setProviderSupportedShortcuts(state, ids),
    /** @param {Record<string, unknown>} [appConfig] */
    getKeyboardShortcuts: (appConfig) => _getKeyboardShortcuts(state, appConfig)
  }
}
