// src/registry/createButtonRegistry.js
import { defaultButtonConfig } from '../../config/appConfig.js'
import { deepMerge } from '../../utils/deepMerge.js'

/** @import { HostButtonDefinition, RegisteredButton, RegisteredMenuItem } from '../../types.js' */

/** @typedef {Record<string, RegisteredButton | RegisteredMenuItem>} ButtonConfig */

// Pure utility functions for button registry operations
/**
 * @param {ButtonConfig} currentConfig
 * @param {ButtonConfig} button - the buttons to add, keyed by id
 * @returns {ButtonConfig}
 */
export const registerButton = (currentConfig, button) => {
  return { ...currentConfig, ...button }
}

/**
 * @param {ButtonConfig} currentConfig
 * @param {string} id
 * @param {HostButtonDefinition} config
 * @returns {ButtonConfig}
 */
export const addButton = (currentConfig, id, config) => {
  const mergedConfig = deepMerge(defaultButtonConfig, config)
  return {
    ...currentConfig,
    [id]: mergedConfig
  }
}

/**
 * @param {ButtonConfig} buttonConfig
 * @param {string} [pluginId] - returns only this plugin's buttons when set
 * @returns {ButtonConfig}
 */
export const getButtonConfig = (buttonConfig, pluginId) => {
  if (pluginId) {
    return Object.fromEntries(
      Object.entries(buttonConfig).filter(
        ([_, btn]) => btn.pluginId === pluginId
      )
    )
  }
  return buttonConfig
}

// Factory function for backward compatibility during migration
export function createButtonRegistry () {
  /** @type {ButtonConfig} */
  let buttonConfig = {}

  return {
    /** @param {ButtonConfig} button */
    registerButton: (button) => {
      buttonConfig = registerButton(buttonConfig, button)
    },
    /**
     * @param {string} id
     * @param {HostButtonDefinition} config
     */
    addButton: (id, config) => {
      buttonConfig = addButton(buttonConfig, id, config)
      return id
    },
    /** @param {string} [pluginId] */
    getButtonConfig: (pluginId) => {
      return getButtonConfig(buttonConfig, pluginId)
    },
    clear: () => {
      buttonConfig = {}
    }
  }
}
