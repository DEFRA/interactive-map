/**
 * @import { Feature, FeatureCollection } from 'geojson'
 * @import { DynamicGeoJSONConfig } from '../index.js'
 */

/**
 * @typedef {NonNullable<DynamicGeoJSONConfig['transformRequest']>} TransformRequest
 */

/**
 * Fetch GeoJSON from URL with transformRequest
 * @param {string} baseUrl - Base URL for the GeoJSON endpoint
 * @param {Parameters<TransformRequest>[1]} context - { bbox, zoom, dataset }
 * @param {TransformRequest} transformRequest - Function to transform the request (builds URL with bbox, adds headers)
 * @param {AbortSignal} signal - aborts the request
 * @returns {Promise<FeatureCollection>} GeoJSON FeatureCollection
 */
export const fetchGeoJSON = async (
  baseUrl,
  context,
  transformRequest,
  signal
) => {
  const result = transformRequest(baseUrl, context)

  // Handle both string and object return values
  const config = typeof result === 'string' ? { url: result } : result
  const { url, headers = {} } = config

  const response = await fetch(url, { headers, signal })

  if (!response.ok) {
    throw new Error(
      `Failed to fetch GeoJSON: ${response.status} ${response.statusText}`
    )
  }

  // The checks below reject a response that is not one of these
  const data =
    /** @type {FeatureCollection | Feature | (Feature[] & { type?: undefined })} */ (
      await response.json()
    )

  // Ensure we have a FeatureCollection
  if (data.type === 'FeatureCollection') {
    return data
  }

  // Wrap single feature or array of features
  if (data.type === 'Feature') {
    return { type: 'FeatureCollection', features: [data] }
  }

  if (Array.isArray(data)) {
    return { type: 'FeatureCollection', features: data }
  }

  throw new Error('Invalid GeoJSON response')
}
