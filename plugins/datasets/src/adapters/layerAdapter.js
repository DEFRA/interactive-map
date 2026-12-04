/** @import { DynamicSource } from '../types.js' */

/**
 * What every layer adapter shares: the dynamic sources, attached once `init` has resolved.
 */
export class LayerAdapter {
  /** @param {Map<string, DynamicSource>} dynamicSources - keyed by dataset id */
  attachDynamicSources (dynamicSources) {
    this._dynamicSources = dynamicSources
  }

  /** @returns {Map<string, DynamicSource> | undefined} */
  get dynamicSources () {
    return this._dynamicSources
  }
}
