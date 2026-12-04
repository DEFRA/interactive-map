/**
 * @import VectorTileLayer from 'ol/layer/VectorTile.js'
 * @import VectorTileSource from 'ol/source/VectorTile.js'
 * @import VectorLayer from 'ol/layer/Vector.js'
 * @import VectorSource from 'ol/source/Vector.js'
 * @import Feature from 'ol/Feature.js'
 * @import { FeatureLike } from 'ol/Feature.js'
 */

/**
 * A layer tagged `layerType: 'vectorTile'`. Its features are RenderFeatures for a basemap's MVT
 * tiles (each with a 'mapbox-layer' object), or ol/Feature instances for a tiles-backed dataset.
 *
 * @typedef {VectorTileLayer<VectorTileSource<FeatureLike>, FeatureLike>} TaggedVectorTileLayer
 */

/**
 * A layer tagged `layerType: 'vector'`: a non-tiled vector layer such as the draw layer, a
 * dataset, or the highlight overlay.
 *
 * @typedef {VectorLayer<VectorSource<Feature>, Feature>} TaggedVectorLayer
 */

/**
 * A style layer of a Mapbox GL style, as ol-mapbox-style records it on each feature under
 * 'mapbox-layer'.
 *
 * @typedef {{ id: string, type?: string }} MapboxStyleLayer
 */

// Makes this file a module, so other files can import its types
export {}
