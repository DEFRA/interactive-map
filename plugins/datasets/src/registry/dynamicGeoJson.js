/**
 * @import { FeatureCollection } from 'geojson'
 * @import { DynamicGeoJSONConfig } from '../index.js'
 */

export class DynamicGeoJson {
  /**
   * @param {DynamicGeoJSONConfig & { id: string, minZoom?: number }} dynamicGeoJSONDefinition - the
   *   dataset's `dynamicGeoJSON` config, with the dataset's id and minimum zoom
   */
  constructor(dynamicGeoJSONDefinition) {
    this.id = dynamicGeoJSONDefinition.id
    this.url = dynamicGeoJSONDefinition.url
    this.transformRequest = dynamicGeoJSONDefinition.transformRequest
    this.maxFeatures = dynamicGeoJSONDefinition.maxFeatures
    this.minZoom = dynamicGeoJSONDefinition.minZoom
    this.idProperty = dynamicGeoJSONDefinition.idProperty
    this.hiddenFeaturesIdExpression = ['to-string', ['get', this.idProperty]]
    this.sourceId = `geojson-dynamic-${this.id}`
    /** @type {{ type: 'geojson', data: FeatureCollection, promoteId?: string, generateId?: boolean }} */
    this.source = {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
      ...(this.idProperty
        ? { promoteId: this.idProperty }
        : { generateId: true })
    }
  }
}
