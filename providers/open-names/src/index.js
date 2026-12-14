/** @import { ReverseGeocodeProviderDescriptor, TransformRequestFn } from '../../../src/types.js' */

/**
 * Create the OS Names reverse geocode provider descriptor.
 *
 * @param {{ url?: string, transformRequest?: TransformRequestFn }} [config]
 * @returns {ReverseGeocodeProviderDescriptor}
 */
export default function (config = {}) {
  return {
    ...config,
    load: async () => {
      const module = await import(
        /* webpackChunkName: "im-reverse-geocode" */ './reverseGeocode.js'
      )
      return module.reverseGeocode
    }
  }
}
