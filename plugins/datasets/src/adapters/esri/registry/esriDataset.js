import { Dataset } from '../../../registry/dataset.js'
import { getValueForStyle } from '../../../../../../src/utils/getValueForStyle.js'

export class EsriDataset extends Dataset {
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
    const siblings = this.parent?.sublayers || []
    const siblingsWithSameEsriStyleLayerId = siblings.filter(
      (sibling) => sibling !== this && sibling.esriStyleLayerId === this.esriStyleLayerId
    ) || []

    if (siblingsWithSameEsriStyleLayerId.length > 0) {
      return siblingsWithSameEsriStyleLayerId.some(sibling => sibling.ownVisibility === 'visible') ? 'visible' : 'none'
    }
    return thisVisibility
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
