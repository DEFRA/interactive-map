// /plugins/use-location/index.js

/**
 * @import { PluginDescriptor } from '../../../src/types.js'
 */

/**
 * Creates the use location plugin, which lets users centre the map on their current location.
 * It takes no options and has no methods.
 *
 * @returns {PluginDescriptor}
 */
export default function createPlugin() {
  return {
    id: 'useLocation',
    load: async () => {
      const module = (
        await import(
          /* webpackChunkName: "im-use-location-plugin" */ './manifest.js'
        )
      ).manifest
      return module
    }
  }
}
