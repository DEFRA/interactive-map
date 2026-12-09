import { Dataset } from '../../../registry/dataset.js'
import { getValueForStyle } from '../../../../../../src/utils/getValueForStyle.js'

/** @import { EsriRendererDefinition } from '../../../types.js' */

/**
 * Esri implementation of the shared Dataset registry model: vector tile datasets are styled
 * through their style layers' paint properties, and `FeatureService` datasets through a renderer.
 */
export class EsriDataset extends Dataset {
  /**
   * Sets the dataset's stroke and fill colours, for the current map style, on a style layer's
   * paint properties.
   *
   * @param {Record<string, unknown>} layerPaintProperties - the style layer's paint properties
   * @returns {Record<string, unknown>} the same object
   */
  applyLayerPaintProperties (layerPaintProperties) {
    const { mapStyle } = this._datasetRegistry
    if (this.hasStroke) {
      layerPaintProperties['line-color'] = getValueForStyle(this.style.stroke, mapStyle.id)
    }
    if (this.hasFill) {
      layerPaintProperties['fill-color'] = getValueForStyle(this.style.fill, mapStyle.id)
    }
    return layerPaintProperties
  }

  /** @returns {string | undefined} */
  get esriGroupId () {
    if (this._datasetDefinition.esriGroupId === undefined) {
      return this.parent?.esriGroupId
    }
    return this._datasetDefinition.esriGroupId
  }

  /** @returns {boolean} */
  get useServerStyle () {
    return Boolean(this._datasetDefinition.esriUseServerStyle)
  }

  /** @returns {EsriRendererDefinition | undefined} */
  get renderer () {
    if (this.type !== 'FeatureService') {
      return undefined
    }
    const rendererDefinition = this._datasetDefinition.style?.renderer || this.parent?.renderer
    if (!rendererDefinition) {
      return undefined
    }
    const { mapStyle } = this._datasetRegistry
    const renderer = structuredClone(rendererDefinition)
    if (renderer.symbol?.color) {
      renderer.symbol.color = getValueForStyle(renderer.symbol.color, mapStyle.id)
    }
    if (renderer.symbol?.outline?.color) {
      renderer.symbol.outline.color = getValueForStyle(renderer.symbol.outline.color, mapStyle.id)
    }
    return renderer
  }
}
