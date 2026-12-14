// src/core/registry/pluginRegistry.js
import { registerIcon } from './iconRegistry.js'
import { allowedSlots } from '../renderer/slots.js'
import { logger } from '../../services/logger.js'

/**
 * @import { ButtonBreakpointConfig, ControlBreakpointConfig, KeyboardShortcutDefinition, PanelBreakpointConfig,
 *   PluginInstance, RegisteredButton, RegisteredControl, RegisteredMenuItem, RegisteredPanel,
 *   RegisteredPlugin } from '../../types.js'
 */

/**
 * @template T
 * @param {T | T[]} value
 * @returns {T[]}
 */
const asArray = (value) => (Array.isArray(value) ? value : [value])

/** @type {Array<'mobile' | 'tablet' | 'desktop'>} */
const BREAKPOINTS = ['mobile', 'tablet', 'desktop']

/**
 * Logs a warning for each breakpoint whose slot isn't allowed for the item's type.
 *
 * @param {{ id: string, mobile?: ButtonBreakpointConfig | PanelBreakpointConfig | ControlBreakpointConfig,
 *   tablet?: ButtonBreakpointConfig | PanelBreakpointConfig | ControlBreakpointConfig,
 *   desktop?: ButtonBreakpointConfig | PanelBreakpointConfig | ControlBreakpointConfig }} item
 * @param {'button' | 'panel' | 'control'} type
 */
function validateSlots(item, type) {
  const allowed = allowedSlots[type]
  BREAKPOINTS.forEach((bp) => {
    const slot = item[bp]?.slot
    if (
      slot &&
      !allowed.includes(slot) &&
      !(type === 'panel' && slot.endsWith('-button')) &&
      !(type === 'control' && slot.endsWith('-panel'))
    ) {
      logger.warn(
        `${type} "${item.id}" has invalid slot "${slot}" at breakpoint "${bp}". Allowed slots: ${allowed.join(', ')}.`
      )
    }
  })
}

/**
 * Creates the registry of loaded plugins. Registering a plugin registers its buttons, panels,
 * controls, icons and keyboard shortcuts with the other registries.
 *
 * @param {Object} registries
 * @param {(button: Record<string, RegisteredButton | RegisteredMenuItem>) => void} registries.registerButton
 * @param {(panel: Record<string, RegisteredPanel>) => void} registries.registerPanel
 * @param {(control: Record<string, RegisteredControl>) => void} registries.registerControl
 * @param {(args: { pluginId?: string, shortcut: KeyboardShortcutDefinition }) => void}
 *   registries.registerKeyboardShortcut
 */
export function createPluginRegistry({
  registerButton,
  registerPanel,
  registerControl,
  registerKeyboardShortcut
}) {
  /** @type {RegisteredPlugin[]} */
  const registeredPlugins = []

  /** @param {RegisteredPlugin} plugin */
  function registerPlugin(plugin) {
    const { manifest } = plugin

    const pluginConfig = {
      pluginId: plugin.id
    }

    if (manifest.buttons) {
      asArray(manifest.buttons).forEach((button) => {
        validateSlots(button, 'button')
        registerButton({ [button.id]: { ...pluginConfig, ...button } })
        // Flat button registry including any menu items (isMenuItem prevents slot rendering)
        button?.menuItems?.forEach((menuItem) => {
          registerButton({
            [menuItem.id]: { ...pluginConfig, ...menuItem, isMenuItem: true }
          })
        })
      })
    }

    if (manifest.panels) {
      asArray(manifest.panels).forEach((panel) => {
        validateSlots(panel, 'panel')
        registerPanel({ [panel.id]: { ...pluginConfig, ...panel } })
      })
    }

    if (manifest.controls) {
      asArray(manifest.controls).forEach((control) => {
        validateSlots(control, 'control')
        registerControl({ [control.id]: { ...pluginConfig, ...control } })
      })
    }

    if (manifest.icons) {
      asArray(manifest.icons).forEach((icon) =>
        registerIcon({ [icon.id]: icon.svgContent })
      )
    }

    if (manifest.keyboardShortcuts) {
      asArray(manifest.keyboardShortcuts).forEach((shortcut) =>
        registerKeyboardShortcut({ ...pluginConfig, shortcut })
      )
    }

    registeredPlugins.push(plugin)
  }

  function clear() {
    registeredPlugins.length = 0
  }

  /**
   * Look up another registered plugin's instance by id. Returns `undefined`
   * if not registered; found doesn't mean ready to call — see services.getPlugin
   * in docs/api/context.md.
   *
   * @param {string} id - Plugin id, e.g. `'draw'`.
   * @returns {PluginInstance | undefined}
   */
  function getPlugin(id) {
    return registeredPlugins.find((plugin) => plugin.id === id)?._originalPlugin
  }

  return {
    registeredPlugins,
    registerPlugin,
    getPlugin,
    clear
  }
}
