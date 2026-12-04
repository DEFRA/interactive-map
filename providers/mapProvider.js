/**
 * @import { MapStyleConfig, PatternRegistry, PatternStyle, SymbolRegistry, SymbolStyle } from '../src/types.js'
 */

/**
 * The base class for map providers. A subclass implements the methods below; the rest of the
 * provider's methods are described by the MapProvider typedef in src/types.js.
 */
export class MapProvider {
  /**
   * @param {string} method
   * @returns {never}
   */
  _notImplemented (method) {
    // A subclass sets its name, for example `'MapLibreProvider'`. It isn't declared here, as a class field
    // would hide a subclass's name getter.
    const { name } = /** @type {MapProvider & { name?: string }} */ (this)
    throw new Error(`${name} must implement ${method}()`)
  }

  /** @returns {boolean} */
  isBaseMapReady () {
    this._notImplemented('isBaseMapReady')
  }

  /**
   * Rasterises and registers each symbol's normal, active and selected images with the map.
   * Images already registered are reused.
   *
   * @param {SymbolStyle[]} symbolConfigs - symbol styles (symbol/symbolSvgContent plus token overrides)
   * @param {MapStyleConfig} mapStyle - current map style config
   * @param {SymbolRegistry} symbolRegistry
   * @param {number} [pixelRatio] - defaults to the map's current pixel ratio
   * @returns {Promise<void>}
   */
  addSymbolsToMap (symbolConfigs, mapStyle, symbolRegistry, pixelRatio) {
    this._notImplemented('addSymbolsToMap')
  }

  /**
   * Rasterises and registers each pattern's image with the map. Images already registered are
   * reused.
   *
   * @param {PatternStyle[]} patternConfigs - pattern styles (fillPattern/fillPatternSvgContent plus colours)
   * @param {string} mapStyleId
   * @param {PatternRegistry} patternRegistry
   * @param {number} [pixelRatio] - defaults to the map's current pixel ratio
   * @returns {Promise<void>}
   */
  addPatternsToMap (patternConfigs, mapStyleId, patternRegistry, pixelRatio) {
    this._notImplemented('addPatternsToMap')
  }

  /**
   * The imageId of a registered symbol's active (keyboard cursor) variant.
   *
   * @param {string} normalImageId
   * @returns {string|null}
   */
  getActiveSymbolImageId (normalImageId) {
    this._notImplemented('getActiveSymbolImageId')
  }

  /**
   * The imageId of a registered symbol's selected variant.
   *
   * @param {string} normalImageId
   * @returns {string|null}
   */
  getSelectedSymbolImageId (normalImageId) {
    this._notImplemented('getSelectedSymbolImageId')
  }
}
