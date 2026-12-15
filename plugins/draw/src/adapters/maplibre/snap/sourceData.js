/** @import { Source } from 'maplibre-gl' */

/**
 * The data MapboxSnap reads from a source's `_data`.
 *
 * @typedef {{ type: string, features: unknown[] }} SourceData
 */

/**
 * A MapLibre source that patchSourceData gives a `_data` property.
 *
 * @typedef {Source & { _data?: Partial<SourceData> }} PatchableSource
 */

/**
 * Poll until checkFn returns truthy, then call onSuccess with the result.
 * A `null` result signals to stop polling; any other falsy value keeps polling.
 *
 * @template T
 * @param {() => T | null | undefined} checkFn
 * @param {(result: T) => void} onSuccess
 */
export function pollUntil(checkFn, onSuccess) {
  ;(function poll() {
    const result = checkFn()
    if (result === null) {
      return
    }
    result ? onSuccess(result) : requestAnimationFrame(poll)
  })()
}

/**
 * Patch a GeoJSON source to expose _data for MapboxSnap compatibility.
 * MapboxSnap expects source._data.features but MapLibre doesn't expose this.
 *
 * @param {PatchableSource | null | undefined} source
 */
export function patchSourceData(source) {
  if (!source || (source._data && Array.isArray(source._data?.features))) {
    return
  }

  /** @type {SourceData} */
  let dataCache = { type: 'FeatureCollection', features: [] }
  Object.defineProperty(source, '_data', {
    get: () => dataCache,
    /** @param {Partial<SourceData> | null} val */
    set: (val) => {
      // The features check makes val a complete SourceData
      dataCache =
        val && typeof val === 'object' && Array.isArray(val.features)
          ? /** @type {SourceData} */ (val)
          : { type: 'FeatureCollection', features: [] }
    },
    configurable: true
  })
}
