// src/registry/createPanelRegistry.js
import { defaultPanelConfig } from '../../config/appConfig.js'
import { deepMerge } from '../../utils/deepMerge.js'

/** @import { PanelDefinition, RegisteredPanel } from '../../types.js' */

/** @typedef {Record<string, RegisteredPanel>} PanelConfig */

// Pure utility functions for panel registry operations
/**
 * @param {PanelConfig} currentConfig
 * @param {PanelConfig} panel - the panels to add, keyed by id
 * @returns {PanelConfig}
 */
export const registerPanel = (currentConfig, panel) => {
  return { ...currentConfig, ...panel }
}

/**
 * @param {PanelConfig} currentConfig
 * @param {string} id
 * @param {Omit<PanelDefinition, 'id'>} config
 * @returns {PanelConfig}
 */
export const addPanel = (currentConfig, id, config) => {
  const mergedConfig = deepMerge(defaultPanelConfig, config)

  return {
    ...currentConfig,
    [id]: {
      ...mergedConfig,
      html: mergedConfig.html,
      render: mergedConfig.render
    }
  }
}

/**
 * @param {PanelConfig} currentConfig
 * @param {string} id
 * @returns {PanelConfig}
 */
export const removePanel = (currentConfig, id) => {
  const { [id]: _, ...rest } = currentConfig // NOSONAR - _ is required to destructure out the key
  return rest
}

/**
 * @param {PanelConfig} panelConfig
 * @returns {PanelConfig}
 */
export const getPanelConfig = (panelConfig) => panelConfig

// Factory function for backward compatibility during migration
export function createPanelRegistry() {
  /** @type {PanelConfig} */
  let panelConfig = {}

  return {
    /** @param {PanelConfig} panel */
    registerPanel: (panel) => {
      panelConfig = registerPanel(panelConfig, panel)
    },
    /**
     * @param {string} id
     * @param {Omit<PanelDefinition, 'id'>} config
     */
    addPanel: (id, config) => {
      panelConfig = addPanel(panelConfig, id, config)
      return panelConfig[id]
    },
    /** @param {string} id */
    removePanel: (id) => {
      panelConfig = removePanel(panelConfig, id)
    },
    getPanelConfig: () => {
      return getPanelConfig(panelConfig)
    },
    clear: () => {
      panelConfig = {}
    }
  }
}
