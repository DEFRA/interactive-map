import { Dataset } from '../../../registry/dataset.js'
import { getValueForStyle } from '../../../../../../src/utils/getValueForStyle.js'

/** @import { EsriRendererDefinition } from '../../../types.js' */

/**
 * Esri implementation of the shared Dataset registry model: vector tile datasets are styled
 * through their style layers' paint properties, and `FeatureService` datasets through a renderer.
 */
export class EsriDataset extends Dataset {
  // Other sublayers of the same parent that drive the same Esri style layer
  /**
   * @returns {EsriDataset[]} the sibling sublayers that share the same esriStyleLayerId
   */
  get _siblingsWithSameEsriStyleLayerId() {
    if (!this.esriStyleLayerId) {
      return []
    }
    const siblings = this.parent?.sublayers || []
    return siblings.filter(
      (sibling) =>
        sibling !== this && sibling.esriStyleLayerId === this.esriStyleLayerId
    )
  }

  /**
   * Sets the dataset's stroke and fill colours, for the current map style, on a style layer's
   * paint properties.
   *
   * @param {Record<string, unknown>} layerPaintProperties - the style layer's paint properties
   * @returns {Record<string, unknown>} the same object
   */
  applyLayerPaintProperties(layerPaintProperties) {
    const { mapStyle } = this._datasetRegistry
    // The style layer is shared, so apply the paint of whichever dataset is visible
    const source =
      this.ownVisibility === 'visible'
        ? this
        : this._siblingsWithSameEsriStyleLayerId.find(
            (sibling) => sibling.ownVisibility === 'visible'
          ) || this
    if (source.hasStroke) {
      layerPaintProperties['line-color'] = getValueForStyle(
        source.style.stroke,
        mapStyle.id
      )
    }
    if (source.hasFill) {
      layerPaintProperties['fill-color'] = getValueForStyle(
        source.style.fill,
        mapStyle.id
      )
    }
    return layerPaintProperties
  }

  /** @returns {string | undefined} */
  get esriGroupId() {
    if (this._datasetDefinition.esriGroupId === undefined) {
      return this.parent?.esriGroupId
    }
    return this._datasetDefinition.esriGroupId
  }

  /** @returns {boolean} */
  get useServerStyle() {
    return Boolean(this._datasetDefinition.esriUseServerStyle)
  }

  /**
   * Esri sub layers can share the same esriStyleLayerId, but have different visibility and style settings,
   * but the Esri map only has a single styleLayer with that id.
   * So when we determine visibility of a style layer, we must only hide that styleLayer if all sublayers
   * with the same esriStyleLayerId are hidden.
   *
   * @returns {'visible' | 'none'} the visibility of the style layer, taking into account sibling sublayers with the same esriStyleLayerId
   */
  get visibility() {
    const thisVisibility = super.visibility
    if (thisVisibility === 'visible' || !this.esriStyleLayerId) {
      return thisVisibility
    }
    const siblingsWithSameEsriStyleLayerId =
      this._siblingsWithSameEsriStyleLayerId

    if (siblingsWithSameEsriStyleLayerId.length > 0) {
      return siblingsWithSameEsriStyleLayerId.some(
        (sibling) => sibling.ownVisibility === 'visible'
      )
        ? 'visible'
        : 'none'
    }
    return thisVisibility
  }

  /**
   * Determines if the dataset should be shown in the map key.
   * @returns {boolean}
   */
  get keyVisibility() {
    return this.showInKey && this.ownVisibility === 'visible'
  }

  /** @returns {EsriRendererDefinition | undefined} */
  get renderer() {
    if (this.type !== 'FeatureService') {
      return undefined
    }
    const rendererDefinition =
      this._datasetDefinition.style?.renderer || this.parent?.renderer
    if (!rendererDefinition) {
      return undefined
    }
    const { mapStyle } = this._datasetRegistry
    const renderer = structuredClone(rendererDefinition)
    if (renderer.symbol?.color) {
      renderer.symbol.color = getValueForStyle(
        renderer.symbol.color,
        mapStyle.id
      )
    }
    if (renderer.symbol?.outline?.color) {
      renderer.symbol.outline.color = getValueForStyle(
        renderer.symbol.outline.color,
        mapStyle.id
      )
    }
    return renderer
  }
}
