import { getWebGL } from './utils/detectWebGL.js'

/**
 * @import { MapProviderConfig, MapProviderDescriptor } from '../../../src/types.js'
 * @import esriConfig from '@arcgis/core/config.js'
 */

/**
 * Configuration options for the Esri provider.
 *
 * @typedef {Object} EsriProviderConfig
 *
 * @property {(config: typeof esriConfig) => void | Promise<void>} [setupConfig]
 * Called with the ArcGIS SDK's `esriConfig` before the map is created, for example to set an API key.
 */

const browser = {
  // documentMode is only defined in Internet Explorer
  isIE: /** @type {Document & { documentMode?: number }} */ (document)
    .documentMode,
  error: 'Internet Explorer is not supported'
}

const arrayFindLast = {
  isSupported: !!Array.prototype.findLast,
  error: 'Array.FindLast() is not supported'
}

const webGL = getWebGL(['webgl2', 'webgl1'])

/**
 * ESRI provider descriptor
 *
 * @param {EsriProviderConfig} [config]
 * @returns {MapProviderDescriptor}
 */
export default function createEsriProvider(config = {}) {
  return {
    checkDeviceCapabilities: () => {
      return {
        isSupported:
          arrayFindLast.isSupported && webGL.isEnabled && !browser.isIE,
        error: browser.error || arrayFindLast.error || webGL.error
      }
    },
    load: async () => {
      /** @type {EsriProviderConfig & MapProviderConfig} */
      const mapProviderConfig = {
        ...config,
        crs: 'EPSG:27700'
      }

      try {
        const MapProvider = (
          await import(
            /* webpackChunkName: "im-esri-provider" */ './esriProvider.js'
          )
        ).default

        return {
          MapProvider,
          mapProviderConfig
        }
      } catch (error) {
        console.error('Failed to load map provider', error)
        throw error
      }
    }
  }
}
