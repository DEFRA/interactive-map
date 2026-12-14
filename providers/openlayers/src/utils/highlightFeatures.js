import VectorLayer from 'ol/layer/Vector.js'
import VectorSource from 'ol/source/Vector.js'
import Feature from 'ol/Feature.js'
import GeoJSON from 'ol/format/GeoJSON.js'
import Style from 'ol/style/Style.js'
import Stroke from 'ol/style/Stroke.js'
import Fill from 'ol/style/Fill.js'
import Icon from 'ol/style/Icon.js'
import { collectTileFragments } from './vtTileFragments.js'
import { hasSymbol } from '../../../../src/utils/symbolUtils.js'

/**
 * @import OlMap from 'ol/Map.js'
 * @import OlGeometry from 'ol/geom/Geometry.js'
 * @import { StyleFunction } from 'ol/style/Style.js'
 * @import { Geometry, Position } from 'geojson'
 * @import { HighlightFeature, HighlightStyle } from '../../../../src/types.js'
 * @import { SymbolImageCache } from './symbolImages.js'
 * @import { TaggedVectorLayer, TaggedVectorTileLayer } from '../types.js'
 */

/**
 * A vector tile layer, with the style it had before highlighting and the highlight style
 * function installed on it.
 *
 * @typedef {TaggedVectorTileLayer & {
 *   _highlightOriginalStyle?: StyleFunction,
 *   _highlightWrappedStyle?: StyleFunction
 * }} HighlightedVectorTileLayer
 */

/**
 * The symbol properties of a drawn point, set by the draw plugin.
 *
 * @typedef {Object} SymbolFeatureProperties
 * @property {unknown} [symbol]
 * @property {unknown} [symbolSvgContent]
 * @property {string} [symbolActiveImageId]
 * @property {string} [symbolSelectedImageId]
 * @property {number[]} [symbolImageAnchor] - [x, y] as fractions from the top left
 * @property {number} [symbolPixelRatio]
 */

/**
 * The resolved normal symbol image of a dataset layer, tagged on the layer as 'symbolMeta' by the
 * datasets plugin.
 *
 * @typedef {{ imageId: string, anchor: number[], pixelRatio: number }} SymbolMeta
 */

const CRS = 'EPSG:27700'
const geoJsonFormat = new GeoJSON({
  dataProjection: CRS,
  featureProjection: CRS
})

const HIGHLIGHT_MARKER = '_highlight'
const HIGHLIGHT_Z = 999

// Layers are classified by a `layerType` tag ('vector' | 'vectorTile') set at creation,
// not `instanceof VectorLayer`/`VectorTileLayer` — a UMD consumer loads this provider and
// other plugins (e.g. draw) as independently-bundled scripts, each with its own copy of
// ol, so a class reference from this bundle never matches an instance built by another.

/**
 * @param {HighlightStyle | undefined} styleEntry
 * @param {boolean} isActive
 * @returns {Style[]}
 */
const buildHighlightStyles = (styleEntry, isActive) => {
  if (!styleEntry) {
    return []
  }
  const { stroke, selectionStroke, fill, strokeWidth, activeStrokeWidth } =
    styleEntry

  if (isActive) {
    return [
      new Style({
        stroke: new Stroke({ color: stroke, width: activeStrokeWidth }),
        zIndex: HIGHLIGHT_Z
      }),
      new Style({
        stroke: new Stroke({ color: selectionStroke, width: strokeWidth }),
        zIndex: HIGHLIGHT_Z + 1
      })
    ]
  }

  const styles = [
    new Style({
      stroke: new Stroke({ color: selectionStroke, width: strokeWidth }),
      zIndex: HIGHLIGHT_Z
    })
  ]
  if (fill && fill !== 'transparent') {
    styles.push(
      new Style({ fill: new Fill({ color: fill }), zIndex: HIGHLIGHT_Z })
    )
  }
  return styles
}

/**
 * @param {Style | Style[] | void} style
 * @returns {Style[]}
 */
const toStyleArray = (style) => {
  if (!style) {
    return []
  }
  return Array.isArray(style) ? style : [style]
}

// A drawn point renders as a real symbol icon, not Stroke/Fill, so its selected/active ring is
// the active/selected variant of that same icon instead — with the anchor and pixel ratio draw
// resolved it at. Returns null (not []) for a non-symbol feature so the caller falls through to
// buildHighlightStyles.
/**
 * @param {SymbolFeatureProperties | undefined} properties
 * @param {boolean} isActive
 * @param {SymbolImageCache | undefined} symbolImages
 * @returns {Style[] | null}
 */
const buildSymbolHighlightStyle = (properties, isActive, symbolImages) => {
  if (!properties || !hasSymbol(properties)) {
    return null
  }
  const imageId = isActive
    ? properties.symbolActiveImageId
    : properties.symbolSelectedImageId
  const canvas = imageId && symbolImages?.getImage(imageId)
  if (!canvas || !properties.symbolImageAnchor) {
    return null
  }
  // The cached canvas is rasterised at symbolPixelRatio for crispness — ol/style/Icon draws
  // it at native size, so the inverse scale keeps the displayed size correct.
  const scale = 1 / (properties.symbolPixelRatio || 1)
  return [
    new Style({
      image: new Icon({
        img: canvas,
        anchor: properties.symbolImageAnchor,
        scale
      }),
      zIndex: HIGHLIGHT_Z
    })
  ]
}

// ---------------------------------------------------------------------------
// VectorTileLayer: style-function wrap
// Evaluated per feature per tile at render time — automatically covers all
// tiles including those that load after selection, matching MapLibre's
// filter-based behaviour.
// ---------------------------------------------------------------------------

/**
 * @param {HighlightFeature[] | null | undefined} features
 * @returns {{ keys: Set<string>, idProps: Record<string, string> }}
 */
const buildFeatureKeyIndex = (features) => {
  /** @type {Set<string>} */
  const keys = new Set()
  /** @type {Record<string, string>} */
  const idProps = {} // styleLayerId → idProperty

  for (const { layerId, featureId, idProperty } of features ?? []) {
    keys.add(`${layerId}:${featureId}`)
    if (idProperty) {
      idProps[layerId] = idProperty
    }
  }

  return { keys, idProps }
}

/**
 * @param {OlMap} map
 * @param {Set<string>} selectedKeys
 * @param {Set<string>} activeKeys
 * @param {Record<string, string>} idPropsMap - style layer id → id property
 * @param {Record<string, HighlightStyle> | null | undefined} stylesMap
 */
const wrapVtLayers = (map, selectedKeys, activeKeys, idPropsMap, stylesMap) => {
  map.getLayers().forEach((mapLayer) => {
    if (mapLayer.get('layerType') !== 'vectorTile') {
      return
    }
    const layer = /** @type {HighlightedVectorTileLayer} */ (mapLayer)

    const hasSelection = selectedKeys.size > 0 || activeKeys.size > 0

    if (!hasSelection) {
      if (layer._highlightOriginalStyle) {
        layer.setStyle(layer._highlightOriginalStyle)
        delete layer._highlightOriginalStyle
      }
      return
    }

    // A restyle made directly via layer.setStyle() while a selection stays active (e.g. a
    // theme switch) replaces our wrap with a fresh style function — comparing against our own
    // last-installed wrap detects this and re-captures the new live style instead of going stale.
    if (
      !layer._highlightOriginalStyle ||
      layer.getStyleFunction() !== layer._highlightWrappedStyle
    ) {
      layer._highlightOriginalStyle = layer.getStyleFunction()
    }
    // Set just above; a vector tile layer always has a style function
    const orig = /** @type {StyleFunction} */ (layer._highlightOriginalStyle)

    /** @type {StyleFunction} */
    const wrappedStyle = (feature, resolution) => {
      const base = orig(feature, resolution)
      // draw-ol's MVT tiles carry a 'mapbox-layer' object; tiles-backed datasets tag the OL
      // layer itself with 'layerId' instead.
      const styleLayerId =
        feature.get('mapbox-layer')?.id ?? layer.get('layerId')
      if (!styleLayerId) {
        return base
      }

      const idProp = idPropsMap[styleLayerId]
      const fid = idProp ? feature.get(idProp) : feature.getId()
      const key = `${styleLayerId}:${fid}`

      const isActive = activeKeys.has(key)
      const isSelected = !isActive && selectedKeys.has(key)
      if (!isActive && !isSelected) {
        return base
      }

      const highlightStyles = buildHighlightStyles(
        stylesMap?.[styleLayerId],
        isActive
      )
      if (!highlightStyles.length) {
        return base
      }

      return [...toStyleArray(base), ...highlightStyles]
    }
    layer._highlightWrappedStyle = wrappedStyle
    layer.setStyle(wrappedStyle)
    // setStyle() calls layer.changed() internally — no source.changed() needed
    // (source.changed() works but causes a visible flicker on selection)
  })
}

// ---------------------------------------------------------------------------
// VectorLayer: overlay approach
// Non-tiled vector layers (e.g. the draw layer) have no tile-boundary issue,
// so a simple overlay Feature works correctly and needs no style-wrap.
// ---------------------------------------------------------------------------

/**
 * @param {OlMap} map
 * @returns {TaggedVectorLayer}
 */
const getOrCreateHighlightLayer = (map) => {
  let layer = /** @type {TaggedVectorLayer | undefined} */ (
    map
      .getLayers()
      .getArray()
      .find((mapLayer) => mapLayer.get(HIGHLIGHT_MARKER))
  )
  if (!layer) {
    layer = new VectorLayer({
      source: new VectorSource(),
      zIndex: HIGHLIGHT_Z + 2
    })
    layer.set(HIGHLIGHT_MARKER, true)
    layer.set('layerType', 'vector')
    map.addLayer(layer)
  }
  return layer
}

/**
 * @param {OlMap} map
 * @param {string} layerId
 * @returns {TaggedVectorLayer | undefined}
 */
const findVectorLayer = (map, layerId) =>
  /** @type {TaggedVectorLayer | undefined} */ (
    map
      .getLayers()
      .getArray()
      .find(
        (mapLayer) =>
          mapLayer.get('layerType') === 'vector' &&
          !mapLayer.get(HIGHLIGHT_MARKER) &&
          mapLayer.get('layerId') === layerId
      )
  )

// interact's selectedFeatures carry a `properties` snapshot taken at selection time, which
// goes stale for the symbol icon path once a map style change re-resolves the point's image
// ids — reading straight off the live feature avoids showing the previous theme's variant.
/**
 * @param {OlMap} map
 * @param {string} layerId
 * @param {string | number | null | undefined} featureId
 * @returns {SymbolFeatureProperties | undefined}
 */
const getLiveProperties = (map, layerId, featureId) => {
  if (featureId == null) {
    return undefined
  }
  const feature = findVectorLayer(map, layerId)
    ?.getSource()
    ?.getFeatureById(String(featureId))
  return feature?.getProperties()
}

// A dataset symbol point (unlike a drawn one) has no active/selected id of its own — every
// feature in the layer shares one base imageId, so the variant is resolved from that instead.
/**
 * @param {OlMap} map
 * @param {string} layerId
 * @param {boolean} isActive
 * @param {SymbolImageCache | undefined} symbolImages
 * @returns {Style[] | null}
 */
const buildDatasetSymbolHighlightStyle = (
  map,
  layerId,
  isActive,
  symbolImages
) => {
  /** @type {SymbolMeta | null | undefined} */
  const symbolMeta = findVectorLayer(map, layerId)?.get('symbolMeta')
  if (!symbolMeta || !symbolImages) {
    return null
  }
  const targetId = isActive
    ? symbolImages.getActiveImageId(symbolMeta.imageId)
    : symbolImages.getSelectedImageId(symbolMeta.imageId)
  const canvas = targetId && symbolImages.getImage(targetId)
  if (!canvas) {
    return null
  }
  return [
    new Style({
      image: new Icon({
        img: canvas,
        anchor: symbolMeta.anchor,
        scale: 1 / symbolMeta.pixelRatio
      }),
      zIndex: HIGHLIGHT_Z
    })
  ]
}

/**
 * @param {OlMap} map
 * @param {VectorSource} source - the highlight overlay's source
 * @param {HighlightFeature[]} features
 * @param {boolean} isActive
 * @param {Record<string, HighlightStyle> | null | undefined} stylesMap
 * @param {SymbolImageCache | undefined} symbolImages
 */
const addVectorHighlights = (
  map,
  source,
  features,
  isActive,
  stylesMap,
  symbolImages
) => {
  for (const { layerId, featureId, geometry } of features ?? []) {
    if (!geometry) {
      continue
    }
    const liveProperties = getLiveProperties(map, layerId, featureId)
    const styles =
      buildSymbolHighlightStyle(liveProperties, isActive, symbolImages) ??
      buildDatasetSymbolHighlightStyle(map, layerId, isActive, symbolImages) ??
      buildHighlightStyles(stylesMap?.[layerId], isActive)
    if (styles.length) {
      // A GeoJSON geometry always reads as an OpenLayers geometry
      const olGeometry = /** @type {OlGeometry} */ (
        geoJsonFormat.readGeometry(geometry)
      )
      const olFeature = new Feature({ geometry: olGeometry })
      olFeature.setStyle(styles)
      source.addFeature(olFeature)
    }
  }
}

// ---------------------------------------------------------------------------
// Bounds
// ---------------------------------------------------------------------------

/**
 * Calls `cb` with each position of a GeoJSON geometry.
 *
 * @param {{ type: string, coordinates?: unknown }} geometry
 * @param {(x: number, y: number) => void} cb
 */
const expandBoundsFromGeometry = (geometry, cb) => {
  const { type, coordinates } = geometry
  /** @param {Position} position */
  const visitCoord = ([x, y]) => cb(x, y)
  /** @param {Position[]} ring */
  const visitRing = (ring) => ring.forEach(visitCoord)

  // The type says what shape the coordinates have
  if (type === 'Point') {
    visitCoord(/** @type {Position} */ (coordinates))
  } else if (type === 'MultiPoint' || type === 'LineString') {
    ;/** @type {Position[]} */ (coordinates).forEach(visitCoord)
  } else if (type === 'MultiLineString' || type === 'Polygon') {
    ;/** @type {Position[][]} */ (coordinates).forEach(visitRing)
  } else if (type === 'MultiPolygon') {
    ;/** @type {Position[][][]} */ (coordinates).forEach((poly) =>
      poly.forEach(visitRing)
    )
  } else {
    // unsupported/unrecognised geometry type — nothing to expand bounds by
  }
}

/**
 * @param {OlMap} map
 * @param {HighlightFeature} feature
 * @returns {Geometry[]}
 */
const resolveGeometries = (
  map,
  { layerId, featureId, idProperty, geometry }
) => {
  if (featureId != null) {
    const fragments = collectTileFragments(map, layerId, featureId, idProperty)
    if (fragments.length > 0) {
      return fragments
    }
  }
  return geometry ? [geometry] : []
}

/**
 * @param {Geometry[]} geometries
 * @returns {[number, number, number, number] | null}
 */
const computeBounds = (geometries) => {
  if (!geometries.length) {
    return null
  }

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  for (const geometry of geometries) {
    expandBoundsFromGeometry(geometry, (x, y) => {
      if (x < minX) {
        minX = x
      }
      if (y < minY) {
        minY = y
      }
      if (x > maxX) {
        maxX = x
      }
      if (y > maxY) {
        maxY = y
      }
    })
  }

  return minX === Infinity ? null : [minX, minY, maxX, maxY]
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Highlight selected/active features.
 * - VectorTileLayers: style-function wrap so all tiles (including those that
 *   load after selection) render the highlight automatically.
 * - VectorLayers (draw etc.): overlay Feature at zIndex 1001.
 * Returns EPSG:27700 bounds [minX, minY, maxX, maxY] for selected features, or null.
 *
 * @param {OlMap | null | undefined} map
 * @param {HighlightFeature[] | null | undefined} selectedFeatures
 * @param {HighlightFeature[] | null | undefined} activeFeatures
 * @param {Record<string, HighlightStyle> | null | undefined} stylesMap
 * @param {SymbolImageCache} [symbolImages]
 * @returns {[number, number, number, number] | null}
 */
export const updateHighlightedFeatures = (
  map,
  selectedFeatures,
  activeFeatures,
  stylesMap,
  symbolImages
) => {
  if (!map) {
    return null
  }

  // Determine which layerIds belong to plain VectorLayers vs VT layers
  /** @type {Set<string>} */
  const vectorLayerIds = new Set()
  map.getLayers().forEach((l) => {
    if (l.get('layerType') === 'vector' && !l.get(HIGHLIGHT_MARKER)) {
      const id = l.get('layerId')
      if (id) {
        vectorLayerIds.add(id)
      }
    }
  })

  // VT layers — style-wrap
  const { keys: selectedKeys, idProps: selectedIdProps } =
    buildFeatureKeyIndex(selectedFeatures)
  const { keys: activeKeys, idProps: activeIdProps } =
    buildFeatureKeyIndex(activeFeatures)
  const idPropsMap = { ...selectedIdProps, ...activeIdProps }
  wrapVtLayers(map, selectedKeys, activeKeys, idPropsMap, stylesMap)

  // VectorLayers — overlay
  const hlLayer = getOrCreateHighlightLayer(map)
  // The highlight layer is created with a source
  const hlSource = /** @type {VectorSource} */ (hlLayer.getSource())
  hlSource.clear()

  const vecSelected = (selectedFeatures ?? []).filter((f) =>
    vectorLayerIds.has(f.layerId)
  )
  const vecActive = (activeFeatures ?? []).filter((f) =>
    vectorLayerIds.has(f.layerId)
  )

  // VT features are handled by style-wrap; only add vector features to overlay
  addVectorHighlights(map, hlSource, vecActive, true, stylesMap, symbolImages)
  addVectorHighlights(
    map,
    hlSource,
    vecSelected,
    false,
    stylesMap,
    symbolImages
  )

  // Bounds from all tile fragments of selected features
  const allGeoms = (selectedFeatures ?? []).flatMap((feat) =>
    resolveGeometries(map, feat)
  )
  return computeBounds(allGeoms)
}
