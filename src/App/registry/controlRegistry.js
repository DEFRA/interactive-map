// src/registry/createControlRegistry.js
import { defaultControlConfig } from '../../config/appConfig.js'
import { deepMerge } from '../../utils/deepMerge.js'

/** @import { RegisteredControl } from '../../types.js' */

/** @typedef {Record<string, RegisteredControl>} ControlConfig */

// Pure utility functions for control registry operations
/**
 * @param {ControlConfig} currentConfig
 * @param {ControlConfig} control - the controls to add, keyed by id
 * @returns {ControlConfig}
 */
export const registerControl = (currentConfig, control) => {
  return { ...currentConfig, ...control }
}

/**
 * @param {ControlConfig} currentConfig
 * @param {string} id
 * @param {Omit<RegisteredControl, 'id'>} config
 * @returns {ControlConfig}
 */
export const addControl = (currentConfig, id, config) => {
  const mergedConfig = deepMerge(defaultControlConfig, config)
  return {
    ...currentConfig,
    [id]: { id, ...mergedConfig }
  }
}

/**
 * @param {ControlConfig} controlConfig
 * @returns {ControlConfig}
 */
export const getControlConfig = (controlConfig) => controlConfig

// Factory function for backward compatibility during migration
export function createControlRegistry () {
  /** @type {ControlConfig} */
  let controlConfig = {}

  return {
    /** @param {ControlConfig} control */
    registerControl: (control) => {
      controlConfig = registerControl(controlConfig, control)
    },
    /**
     * @param {string} id
     * @param {Omit<RegisteredControl, 'id'>} config
     */
    addControl: (id, config) => {
      controlConfig = addControl(controlConfig, id, config)
      return controlConfig[id]
    },
    getControlConfig: () => {
      return getControlConfig(controlConfig)
    },
    clear: () => {
      controlConfig = {}
    }
  }
}
