import Fill from 'ol/style/Fill.js'
import { RecentImageSets } from '../../../../src/utils/recentImageSets.js'

/**
 * @import { PatternRegistry, PatternStyle } from '../../../../src/types.js'
 */

/**
 * The OpenLayers provider's pattern fills: each pattern image as an ol/style/Fill whose colour
 * is a CanvasPattern, cached by the imageId patternRegistry computes. A CanvasPattern built
 * straight from the pixelRatio-scaled image stays crisp at any pixel ratio, which a flat style's
 * fill-pattern-src can't — it crops the pattern to its display size rather than scaling it.
 *
 * Fills are kept for the current and previous map size and style; ones only older sizes and
 * styles used are dropped, so they don't build up as the map size or style changes.
 */
export class PatternImageCache {
  /** @type {Map<string, Fill>} */
  fills = new Map() // imageId → Fill
  recentImageSets = new RecentImageSets()

  /**
   * Synchronous lookup for style functions — undefined until the pattern has been registered.
   *
   * @param {string} imageId
   * @returns {Fill | undefined}
   */
  getFill(imageId) {
    return this.fills.get(imageId)
  }

  /**
   * @param {string} imageId
   * @param {ImageData} imageData
   */
  addFill(imageId, imageData) {
    const source = document.createElement('canvas')
    source.width = imageData.width
    source.height = imageData.height
    // A new canvas always has a 2D context
    const sourceContext = /** @type {CanvasRenderingContext2D} */ (
      source.getContext('2d')
    )
    sourceContext.putImageData(imageData, 0, 0)
    const patternContext = /** @type {CanvasRenderingContext2D} */ (
      document.createElement('canvas').getContext('2d')
    )
    const pattern = patternContext.createPattern(source, 'repeat')
    this.fills.set(imageId, new Fill({ color: pattern }))
  }

  /**
   * Rasterises and caches each pattern's fill. Fills already cached are reused, and styles that
   * resolve to the same image are only rasterised once.
   *
   * @param {PatternStyle[]} styles - pattern style configs (fillPattern/fillPatternSvgContent plus colours)
   * @param {string} mapStyleId
   * @param {PatternRegistry} patternRegistry
   * @param {number} pixelRatio
   * @returns {Promise<void>}
   */
  async registerPatterns(styles, mapStyleId, patternRegistry, pixelRatio) {
    /** @type {Map<string, PatternStyle>} */
    const stylesByImageId = new Map()
    styles.forEach((style) => {
      const imageId = patternRegistry.getPatternImageId(
        style,
        mapStyleId,
        pixelRatio
      )
      if (imageId && !stylesByImageId.has(imageId)) {
        stylesByImageId.set(imageId, style)
      }
    })
    await Promise.all(
      Array.from(stylesByImageId, async ([imageId, style]) => {
        if (this.fills.has(imageId)) {
          return
        }
        const result = await patternRegistry.rasterisePatternImage(
          style,
          mapStyleId,
          pixelRatio
        )
        if (result && !this.fills.has(result.imageId)) {
          this.addFill(result.imageId, result.imageData)
        }
      })
    )
    this.recentImageSets
      .add(`${mapStyleId}|${pixelRatio}`, Array.from(stylesByImageId.keys()))
      .forEach((imageId) => this.fills.delete(imageId))
  }
}
