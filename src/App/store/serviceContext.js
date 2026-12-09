import { useContext } from 'react'

import { ServiceContext } from './ServiceProvider.jsx'

/** @import { PluginServices } from '../../types.js' */

/**
 * Returns the core services.
 *
 * @returns {PluginServices}
 */
export function useService () {
  // ServiceProvider always provides the services to the components that call this hook
  return /** @type {PluginServices} */ (useContext(ServiceContext))
}
