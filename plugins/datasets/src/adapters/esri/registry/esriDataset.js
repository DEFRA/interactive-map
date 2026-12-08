import { Dataset } from '../../../registry/dataset.js'
import { getValueForStyle } from '../../../../../../src/utils/getValueForStyle.js'

export class EsriDataset extends Dataset {
  // Other sublayers of the same parent that drive the same Esri style layer
  get _siblingsWithSameEsriStyleLayerId () {
    if (!this.esriStyleLayerId) {
      return []
    }
    const siblings = this.parent?.sublayers || []
    return siblings.filter(
      (sibling) => sibling !== this && sibling.esriStyleLayerId === this.esriStyleLayerId
    )
  }

  applyLayerPaintProperties (layerPaintProperties) {
    const { mapStyle } = this._datasetRegistry
    // The style layer is shared, so apply the paint of whichever dataset is visible
    const source = this.ownVisibility === 'visible'
      ? this
      : this._siblingsWithSameEsriStyleLayerId.find(sibling => sibling.ownVisibility === 'visible') || this
    if (source.hasStroke) {
      layerPaintProperties['line-color'] = getValueForStyle(source.style.stroke, mapStyle.id)
    }
    if (source.hasFill) {
      layerPaintProperties['fill-color'] = getValueForStyle(source.style.fill, mapStyle.id)
    }
    return layerPaintProperties
  }

  get esriGroupId () {
    if (this._datasetDefinition.esriGroupId === undefined) {
      return this.parent?.esriGroupId
    }
    return this._datasetDefinition.esriGroupId
  }

  get useServerStyle () {
    return Boolean(this._datasetDefinition.esriUseServerStyle)
  }

  // Esri sub layers can share the same esriStyleLayerId, but have different visibility and style settings.
  // But the Esri map only has a single styleLayer with that id.
  // So when we determine visibility of a style layer, we must only hide that styleLayer if all sublayers
  // with the same esriStyleLayerId are hidden.
  get visibility () {
    const thisVisibility = super.visibility
    if (thisVisibility === 'visible' || !this.esriStyleLayerId) {
      return thisVisibility
    }
    const siblingsWithSameEsriStyleLayerId = this._siblingsWithSameEsriStyleLayerId

    if (siblingsWithSameEsriStyleLayerId.length > 0) {
      return siblingsWithSameEsriStyleLayerId.some(sibling => sibling.ownVisibility === 'visible') ? 'visible' : 'none'
    }
    return thisVisibility
  }

  get keyVisibility () {
    return this.showInKey && this.ownVisibility === 'visible'
  }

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
