/**
 * @typedef {import('../../../src/types.js').MapProviderDescriptor} MapProviderDescriptor
 * @typedef {import('../../../src/types.js').MapProviderLoadResult} MapProviderLoadResult
 * @typedef {import('../../../src/types.js').MapProviderConfig} MapProviderConfig
 * @typedef {import('../../../src/types.js').MaplibreProviderConfig} MaplibreProviderConfig
 * @typedef {import('./utils/coordinates.js').CrsProjection} CrsProjection
 */

import { getWebGL } from './utils/detectWebgl.js'
import { supportsModuleWorkers } from './utils/detectModuleWorker.js'
import { getWorkerUrl, isUnbundledWorkerUrl } from './utils/workerUrl.js'
import { logger } from '../../../src/services/logger.js'

const SUPPORTED_CRS = new Set(['EPSG:4326', 'EPSG:27700'])

const MISSING_WORKER_MESSAGE =
  "MapLibre's worker file wasn't included in the build, so the map can't load. " +
  "Some bundlers, such as Rollup and esbuild, don't copy it: copy node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs " +
  "to your assets and set the MapLibre provider's workerUrl option. See https://defra.github.io/interactive-map/api#workerurl"

/**
 * Checks whether the browser can parse and run MapLibre. Its newest syntax is class
 * static blocks (Chrome 94 / Firefox 93 / Safari 16.4), which cannot be detected
 * without `eval`, so two proxies that polyfills don't provide are used:
 * `Intl.supportedValuesOf` (Chrome 99 / Firefox 93) and RegExp lookbehind, which
 * Safari gained in 16.4.
 *
 * @returns {boolean} true if modern syntax is supported, false otherwise
 */
function supportsModernMaplibre() {
  if (typeof Intl?.supportedValuesOf !== 'function') {
    return false
  }
  try {
    return new RegExp('(?<=a)b').test('ab') // eslint-disable-line prefer-regex-literals -- NOSONAR: a literal would be a syntax error in browsers without lookbehind
  } catch (_) {
    // NOSONAR - a SyntaxError means lookbehind is unsupported
    return false
  }
}

/**
 * Returns the reason the device cannot run MapLibre, or undefined if it can.
 *
 * @returns {string|undefined}
 */
function getUnsupportedReason() {
  // documentMode exists only in Internet Explorer
  if (
    /** @type {Document & { documentMode?: number }} */ (document).documentMode
  ) {
    return 'Internet Explorer is not supported'
  }
  const webGL = getWebGL(['webgl2'])
  if (!webGL.isEnabled) {
    return webGL.error
  }
  if (!supportsModernMaplibre()) {
    return 'Browser does not support the JavaScript features MapLibre requires'
  }
  if (!supportsModuleWorkers()) {
    return 'Browser does not support module workers'
  }
  return undefined
}

/**
 * Creates a MapLibre provider descriptor for lazy-loading the map provider.
 *
 * @param {MaplibreProviderConfig} [config={}] - Optional provider configuration overrides.
 * @returns {MapProviderDescriptor} The map provider descriptor.
 */
export default function createMapLibreProvider(config = {}) {
  return {
    checkDeviceCapabilities: () => {
      const error = getUnsupportedReason()
      return {
        isSupported: !error,
        error
      }
    },
    /** @returns {Promise<MapProviderLoadResult>} */
    load: async () => {
      const mapFramework = await import(
        /* webpackChunkName: "im-maplibre-framework" */ 'maplibre-gl'
      )

      const workerUrl =
        config.workerUrl || getWorkerUrl(mapFramework.getVersion())
      if (!config.workerUrl && isUnbundledWorkerUrl(workerUrl)) {
        logger.error(MISSING_WORKER_MESSAGE)
      }
      mapFramework.setWorkerUrl(workerUrl)

      const requestedCrs = config.crs || 'EPSG:4326'
      // A crs MapLibre can't use would otherwise give a lng/lat map that reports another crs
      const crs = SUPPORTED_CRS.has(requestedCrs) ? requestedCrs : 'EPSG:4326'
      if (crs !== requestedCrs) {
        logger.warn(
          `The MapLibre provider doesn't support the crs '${requestedCrs}', so the map uses 'EPSG:4326'. Use 'EPSG:4326' or 'EPSG:27700'.`
        )
      }
      const crsProjection =
        crs === 'EPSG:27700'
          ? await import(
              /* webpackChunkName: "im-maplibre-provider" */ './utils/bngProjection.js'
            ).then(({ registerBngProjection }) =>
              registerBngProjection(mapFramework, config.crsWorkerUrl)
            )
          : null

      const MapProvider = (
        await import(
          /* webpackChunkName: "im-maplibre-provider" */ './maplibreProvider.js'
        )
      ).default

      /** @type {MapProviderConfig & MaplibreProviderConfig & { crsProjection: CrsProjection | null }} */
      const mapProviderConfig = {
        ...config,
        crs,
        crsProjection
      }

      return {
        MapProvider,
        mapProviderConfig,
        mapFramework
      }
    }
  }
}
