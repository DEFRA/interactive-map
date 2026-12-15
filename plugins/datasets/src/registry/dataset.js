import {
  datasetDefaults,
  hasCustomVisualStyle,
  applyStyleDefaults
} from '../initialise/defaults.js'
import { hasPattern } from '../../../../src/utils/patternUtils.js'
import { hasSymbol } from '../../../../src/utils/symbolUtils.js'
import { DynamicGeoJson } from './dynamicGeoJson.js'
import { calculateOpacity } from './globalDataset.js'

/**
 * @import { DatasetDefinition, DatasetRegistry, ResolvedDatasetStyle, KeyDefinition } from '../types.js'
 * @import { DatasetVisibleWhen, DynamicGeoJSONConfig, FilterExpression } from '../index.js'
 */

/**
 * A dataset or sublayer in the registry: reads its definition from the plugin state, and works out
 * the values it inherits from its parent dataset and the globals.
 */
export class Dataset {
  /**
   * @param {DatasetDefinition} dataset
   * @param {DatasetRegistry} datasetRegistry
   */
  constructor(dataset, datasetRegistry) {
    this._datasetDefinition = dataset
    this._datasetRegistry = datasetRegistry
  }

  get id() {
    return this._datasetDefinition.id
  }

  get label() {
    return this._datasetDefinition.label
  }

  get hasSymbol() {
    return !this.hasSublayers && hasSymbol(this.style)
  }

  get hasPattern() {
    return !this.hasSublayers && !this.hasSymbol && hasPattern(this.style)
  }

  get hasFill() {
    return (
      !this.hasSublayers &&
      !this.hasSymbol &&
      (this.hasPattern ||
        (this.style?.fill && this.style?.fill !== 'transparent'))
    )
  }

  get hasStroke() {
    return !this.hasSublayers && !this.hasSymbol && Boolean(this.style?.stroke)
  }

  get tiles() {
    return this._datasetDefinition.tiles
  }

  get tileMatrixSet() {
    return this._datasetDefinition.tileMatrixSet
  }

  get geojson() {
    return this._datasetDefinition.geojson
  }

  get idProperty() {
    return this._datasetDefinition.idProperty
  }

  get generateIds() {
    return this._datasetDefinition.generateIds
  }

  get parentId() {
    return this._datasetDefinition.parentId
  }

  /** @returns {number | undefined} */
  get minZoom() {
    return this._datasetDefinition.minZoom || this.parent?.minZoom
  }

  /** @returns {number | undefined} */
  get maxZoom() {
    return this._datasetDefinition.maxZoom || this.parent?.maxZoom
  }

  /** @returns {string | undefined} */
  get type() {
    return this._datasetDefinition.type || this.parent?.type
  }

  /** @returns {boolean} */
  get showInKey() {
    const own = this._datasetDefinition.showInKey
    if (own !== undefined) {
      return own
    }
    return this.parent?.showInKey ?? false
  }

  // Note visibleWhen is used in combination with visible.
  // both must be true for the dataset to be visible.
  // visibleWhen is used to show/hide datasets based on mapStyle.
  /** @returns {DatasetVisibleWhen | undefined} */
  get visibleWhen() {
    if (this._datasetDefinition.visibleWhen === undefined) {
      return this.parent?.visibleWhen
    }
    return this._datasetDefinition.visibleWhen
  }

  // A sublayer effectively has a groupLabel, even if it or its parent doesn't,
  // as it will be grouped with its siblings under the parents label if it doesn't.
  /** @returns {string | undefined} */
  get groupLabel() {
    return (
      this._datasetDefinition.groupLabel ||
      this.parent?.groupLabel ||
      this.parent?.label
    )
  }

  /** @returns {string | null} */
  get groupId() {
    const groupId = this._datasetDefinition.groupId || this.parent?.groupId
    if (groupId) {
      return groupId
    }
    return this.groupLabel
      ? this.groupLabel.toLowerCase().replace(/\s+/g, '-')
      : null
  }

  get opacity() {
    const myOpacity = this.style?.opacity
    const parentOpacity = this.parent?.style?.opacity
    return calculateOpacity(
      this._datasetRegistry.globals,
      myOpacity,
      parentOpacity
    )
  }

  get hasDynamicGeoJSON() {
    return Boolean(this._datasetDefinition.dynamicGeoJSON)
  }

  // Only read when hasDynamicGeoJSON is true
  get dynamicGeoJSON() {
    const dynamicGeoJSONConfig = /** @type {DynamicGeoJSONConfig} */ (
      this._datasetDefinition.dynamicGeoJSON
    )
    return new DynamicGeoJson({
      ...dynamicGeoJSONConfig,
      id: this.id,
      minZoom: this.minZoom
    })
  }

  get hiddenFeatures() {
    return this._datasetDefinition.hiddenFeatures
  }

  /** @returns {boolean} */
  get hasHiddenFeatures() {
    return Boolean(
      (this.hiddenFeatures?.length ?? 0) > 0 || this.parent?.hasHiddenFeatures
    )
  }

  /** @returns {FilterExpression | null} */
  get filter() {
    return null
  }

  // Returns true if either the parent (if it has one) or global visibility is hidden , otherwise returns true.
  // This is used to determine whether to show a tooltip
  get isHiddenByInheritance() {
    if (this.isSublayer) {
      return !this.parent?.visible
    }
    return !this._datasetRegistry.globals.visible
  }

  // Returns true if this dataset is visible based on its own visibility setting,
  // even if globalVisibility is false or its parent is not visible.
  // This is used to determine whether the dataset is rendered as checked when
  // disabled in the layers menu.
  get isLocallyVisible() {
    // Known issue: no class defines isVisible, so this is always undefined (visible may be meant)
    if (/** @type {Dataset & { isVisible?: boolean }} */ (this).isVisible) {
      return true
    }
    return this._datasetDefinition.visible
  }

  /** @returns {boolean | undefined} */
  get visible() {
    if (this.isSublayer) {
      return this._datasetDefinition.visible && this.parent?.visible
    }
    return (
      this._datasetDefinition.visible && this._datasetRegistry.globals.visible
    )
  }

  get esriStyleLayerId() {
    return this._datasetDefinition.esriStyleLayerId
  }

  /** @returns {'visible' | 'none'} */
  get visibility() {
    return this.ownVisibility
  }

  // Visibility based only on this dataset's own settings, not overridden by subclasses.
  get ownVisibility() {
    const { visible, visibleWhen } = this
    if (visible && visibleWhen) {
      return this._datasetRegistry.isVisibleWhen(visibleWhen)
        ? 'visible'
        : 'none'
    }
    return visible ? 'visible' : 'none'
  }

  /**
   * Determines if the dataset should be shown in the map key.
   * @returns {boolean}
   */
  get keyVisibility() {
    return this.showInKey && this.visibility === 'visible'
  }

  /** @returns {[number, number] | undefined} */
  get symbolAnchor() {
    if (this.style?.symbolAnchor) {
      return this.style.symbolAnchor
    }
    return this.parent?.symbolAnchor
  }

  /** @returns {string | undefined} */
  get sourceLayer() {
    if (this.isSublayer) {
      // A sublayer's parent is in the registry
      return /** @type {Dataset} */ (this.parent).sourceLayer
    }
    if (this.tiles) {
      return this._datasetDefinition.sourceLayer
    }
    return undefined
  }

  get isSublayer() {
    return Boolean(this._datasetDefinition.parentId)
  }

  get hasSublayers() {
    return (this._datasetDefinition.sublayerIds?.length ?? 0) > 0
  }

  get sublayerIds() {
    return this._datasetDefinition.sublayerIds
  }

  // Every dataset in a registry is created by the same factory, so a dataset's sublayers and
  // parent are of its own class. A dataset's sublayers are removed with it.
  /** @returns {this[]} */
  get sublayers() {
    const { sublayerIds } = this
    if (sublayerIds) {
      return sublayerIds.map(
        (id) => /** @type {this} */ (this._datasetRegistry.getDataset(id))
      )
    }
    return []
  }

  /** @returns {this | undefined} */
  get parent() {
    if (this._datasetDefinition.parentId) {
      return /** @type {this | undefined} */ (
        this._datasetRegistry.getDataset(this._datasetDefinition.parentId)
      )
    }
    return undefined
  }

  // The style as configured, merged with the parent's for a sublayer, before defaults are applied
  /** @returns {DatasetDefinition['style'] & {}} */
  get inheritedStyle() {
    const ownStyle = this._datasetDefinition.style || {}
    const parent = this.parent
    if (!parent) {
      return ownStyle
    }
    // Here - we must set the merge styles opacity to undefined before the specific child opacity
    // so that we can correctly calculate opacity in the Dataset.opacity getter
    // - otherwise if opacity mode multiply is set,
    // any child with a parent opacity only would be multiplied by itself
    return {
      ...parent.inheritedStyle,
      opacity: undefined, // NOSONAR - we need to set this to undefined so that the opacity getter can calculate the correct opacity
      ...ownStyle
    }
  }

  /** @returns {ResolvedDatasetStyle} */
  get style() {
    return {
      ...applyStyleDefaults(this.inheritedStyle),
      symbolDescription: this.symbolDescription
    }
  }

  get hasCustomVisualStyle() {
    return hasCustomVisualStyle(this._datasetDefinition.style || {})
  }

  /** @returns {string | Record<string, string> | undefined} */
  get symbolDescription() {
    if (this._datasetDefinition.style?.symbolDescription) {
      return this._datasetDefinition.style.symbolDescription
    }
    if (this.hasCustomVisualStyle) {
      return undefined
    }
    return this.parent
      ? this.parent.symbolDescription
      : datasetDefaults.style.symbolDescription
  }

  /** @returns {ResolvedDatasetStyle[]} */
  get patternConfigs() {
    const stylePatterns = this.hasPattern ? [this.style] : []
    if (this.hasSublayers) {
      return [
        ...stylePatterns,
        ...this.sublayers.flatMap((sublayer) => sublayer.patternConfigs)
      ]
    }
    return stylePatterns
  }

  /** @returns {ResolvedDatasetStyle[]} */
  get symbolConfigs() {
    const styleSymbols = this.hasSymbol ? [this.style] : []
    if (this.hasSublayers) {
      return [
        ...styleSymbols,
        ...this.sublayers.flatMap((sublayer) => sublayer.symbolConfigs)
      ]
    }
    return styleSymbols
  }

  /** @returns {KeyDefinition} */
  get keyDefinition() {
    return {
      id: this.id,
      type: 'dataset',
      label: this.label,
      hasSymbol: this.hasSymbol,
      hasPattern: this.hasPattern,
      style: this.style,
      symbolDescription: this.symbolDescription
    }
  }
}
