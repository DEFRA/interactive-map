import { createContext, useContext } from 'react'

/** @import { AppConfig } from '../../types.js' */

export const ConfigContext = createContext(
  /** @type {AppConfig | null} */ (null)
)

/**
 * Returns the app configuration.
 *
 * @returns {AppConfig}
 */
export function useConfig() {
  // AppProvider always provides the configuration to the components that call this hook
  return /** @type {AppConfig} */ (useContext(ConfigContext))
}
