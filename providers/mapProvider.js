/**
 * @import { MapStyleConfig, PatternRegistry, PatternStyle, SymbolRegistry, SymbolStyle } from '../src/types.js'
 */

/**
 * The base class for map providers. A subclass implements the methods below; the rest of the
 * provider's methods are described by the MapProvider typedef in src/types.js.
 *
 * The parameters here only declare each method's signature for the subclasses, so their names start
 * with an underscore to show they are not used.
 */
export class MapProvider {
  /**
   * @param {string} method
   * @returns {never}
   */
  _notImplemented(method) {
    // A subclass sets its name, for example `'MapLibreProvider'`. It isn't declared here, as a class field
    // would hide a subclass's name getter.
    const { name } = /** @type {MapProvider & { name?: string }} */ (this)
    throw new Error(`${name} must implement ${method}()`)
  }

  /** @returns {boolean} */
  isBaseMapReady() {
    this._notImplemented('isBaseMapReady')
  }

  /**
   * Rasterises and registers each symbol's normal, active and selected images with the map.
   * Images already registered are reused.
   *
   * @param {SymbolStyle[]} _symbolConfigs - symbol styles (symbol/symbolSvgContent plus token overrides)
   * @param {MapStyleConfig} _mapStyle - current map style config
   * @param {SymbolRegistry} _symbolRegistry
   * @param {number} [_pixelRatio] - defaults to the map's current pixel ratio
   * @returns {Promise<void>}
   */
  addSymbolsToMap(_symbolConfigs, _mapStyle, _symbolRegistry, _pixelRatio) {
    this._notImplemented('addSymbolsToMap')
  }

  /**
   * Rasterises and registers each pattern's image with the map. Images already registered are
   * reused.
   *
   * @param {PatternStyle[]} _patternConfigs - pattern styles (fillPattern/fillPatternSvgContent plus colours)
   * @param {string} _mapStyleId
   * @param {PatternRegistry} _patternRegistry
   * @param {number} [_pixelRatio] - defaults to the map's current pixel ratio
   * @returns {Promise<void>}
   */
  addPatternsToMap(
    _patternConfigs,
    _mapStyleId,
    _patternRegistry,
    _pixelRatio
  ) {
    this._notImplemented('addPatternsToMap')
  }

  /**
   * The imageId of a registered symbol's active (keyboard cursor) variant.
   *
   * @param {string} _normalImageId
   * @returns {string|null}
   */
  getActiveSymbolImageId(_normalImageId) {
    this._notImplemented('getActiveSymbolImageId')
  }

  /**
   * The imageId of a registered symbol's selected variant.
   *
   * @param {string} _normalImageId
   * @returns {string|null}
   */
  getSelectedSymbolImageId(_normalImageId) {
    this._notImplemented('getSelectedSymbolImageId')
  }
}
