import VectorSource from 'ol/source/Vector.js'
import GeoJSON from 'ol/format/GeoJSON.js'

/** @import Feature from 'ol/Feature.js' */
/** @import { DrawGeoJSONFeature } from '../types.js' */

/** @typedef {ReturnType<typeof createFeatureStore>} FeatureStore */

/** @typedef {string | number} FeatureId */

const PROJECTION = 'EPSG:27700'

// No coordinate transformation: data and map both use BNG.
const format = new GeoJSON({
  dataProjection: PROJECTION,
  featureProjection: PROJECTION
})

/**
 * Wraps an OL VectorSource with a GeoJSON-oriented API keyed by feature ID.
 * All GeoJSON in and out uses EPSG:27700 coordinates (BNG easting/northing).
 */
export const createFeatureStore = () => {
  /** @type {VectorSource<Feature>} */
  const source = new VectorSource()

  return {
    /** The underlying VectorSource, passed to OL interactions and layers. */
    source,

    /**
     * Get the raw OL Feature by ID, or null.
     *
     * @param {FeatureId | null | undefined} id
     * @returns {Feature | null}
     */
    getOL(id) {
      return source.getFeatureById(String(id)) ?? null
    },

    /**
     * Add or replace a GeoJSON feature. Returns the OL Feature.
     *
     * @param {DrawGeoJSONFeature} geojsonFeature
     * @returns {Feature}
     */
    add(geojsonFeature) {
      const existing = this.getOL(geojsonFeature.id)
      if (existing) {
        source.removeFeature(existing)
      }
      // A single GeoJSON Feature reads as a single OL Feature
      const olFeature = /** @type {Feature} */ (
        format.readFeature(geojsonFeature)
      )
      source.addFeature(olFeature)
      return olFeature
    },

    /**
     * Get a GeoJSON feature by ID, or null.
     *
     * @param {FeatureId} id
     * @returns {DrawGeoJSONFeature | null}
     */
    get(id) {
      const feature = this.getOL(id)
      return feature ? format.writeFeatureObject(feature) : null
    },

    /** Remove one feature, or several, by ID. Matches mapbox-gl-draw's delete(ids),
     * which accepts a single id or an array — deleteFeature.js passes either.
     *
     * @param {FeatureId | FeatureId[]} id
     */
    remove(id) {
      const ids = Array.isArray(id) ? id : [id]
      for (const featureId of ids) {
        const feature = this.getOL(featureId)
        if (feature) {
          source.removeFeature(feature)
        }
      }
    },

    /** Remove all features. */
    clear() {
      source.clear()
    },

    /**
     * Convert an OL Feature to a GeoJSON object.
     *
     * @param {Feature} olFeature
     * @returns {DrawGeoJSONFeature}
     */
    toGeoJSON(olFeature) {
      return format.writeFeatureObject(olFeature)
    },

    /**
     * Convert a GeoJSON object to an OL Feature (no side effects).
     *
     * @param {DrawGeoJSONFeature} geojsonFeature
     * @returns {Feature}
     */
    fromGeoJSON(geojsonFeature) {
      // A single GeoJSON Feature reads as a single OL Feature
      return /** @type {Feature} */ (format.readFeature(geojsonFeature))
    }
  }
}
