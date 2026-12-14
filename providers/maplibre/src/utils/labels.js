import { spatialNavigate } from '../../../../src/utils/spatialNavigate.js'
import { calculateLinearTextSize } from './calculateLinearTextSize.js'
/**
 * @import { Map as MaplibreMap, MapGeoJSONFeature, GeoJSONSource, SymbolLayerSpecification } from 'maplibre-gl'
 * @import { Geometry, GeometryCollection, Position } from 'geojson'
 * @import { EventBus, MapStyleConfig } from '../../../../src/types.js'
 * @import { ZoomStopsFunction } from './calculateLinearTextSize.js'
 */

/**
 * A text-size value: a number, a legacy zoom function or a zoom `interpolate` expression.
 *
 * @typedef {number | ZoomStopsFunction | ['interpolate', unknown, unknown[], ...number[]]} TextSizeValue
 */

/**
 * A symbol layer with a text field, so with a layout.
 *
 * @typedef {SymbolLayerSpecification & { layout: NonNullable<SymbolLayerSpecification['layout']> }} LabelLayer
 */

/**
 * A map label and its screen position.
 *
 * @typedef {Object} Label
 * @property {string} text
 * @property {number} x
 * @property {number} y
 * @property {MapGeoJSONFeature} feature
 * @property {LabelLayer} layer
 */

/**
 * The label navigator's state.
 *
 * @typedef {Object} LabelState
 * @property {boolean} isDarkStyle
 * @property {Label[]} labels
 * @property {{ x: number, y: number } | null} currentPixel
 * @property {string | null} highlightLayerId
 * @property {TextSizeValue | null} highlightedExpr
 */

/**
 * The direction to move the label highlight in.
 *
 * @typedef {Parameters<typeof spatialNavigate>[2]} LabelDirection
 */

const HIGHLIGHT_SCALE_FACTOR = 1.5
const HIGHLIGHT_LABEL_SOURCE = 'highlighted-label'

/**
 * @param {Geometry} geometry
 * @returns {Position | null}
 */
export function getGeometryCenter(geometry) {
  // A geometry collection has no coordinates, and falls through to null
  const { type, coordinates } =
    /** @type {Exclude<Geometry, GeometryCollection>} */ (geometry)
  if (type === 'Point') {
    return coordinates
  }
  if (type === 'MultiPoint') {
    return coordinates[0]
  }
  if (type.includes('LineString')) {
    const coords = /** @type {Position[]} */ (
      type === 'LineString' ? coordinates : coordinates[0]
    )
    return [
      (coords[0][0] + coords[coords.length - 1][0]) / 2,
      (coords[0][1] + coords[coords.length - 1][1]) / 2
    ]
  }
  if (type.includes('Polygon')) {
    const coords = /** @type {Position[]} */ (
      type === 'Polygon' ? coordinates[0] : coordinates[0][0]
    )
    const sum = coords.reduce(
      (acc, c) => [acc[0] + c[0], acc[1] + c[1]],
      [0, 0]
    )
    return [sum[0] / coords.length, sum[1] / coords.length]
  }
  return null
}

/**
 * @param {TextSizeValue} expr
 * @param {number} zoom
 * @returns {number}
 */
export function evalInterpolate(expr, zoom) {
  if (typeof expr === 'number') {
    return expr
  }
  if (!Array.isArray(expr) || expr[0] !== 'interpolate') {
    // Anything else is taken to be a legacy zoom function
    return calculateLinearTextSize(
      /** @type {ZoomStopsFunction} */ (expr),
      zoom
    )
  }
  const [, , input, ...stops] = expr
  if (input[0] !== 'zoom') {
    throw new Error('Only zoom-based expressions supported')
  }
  for (let i = 0; i < stops.length - 2; i += 2) {
    const z0 = stops[i]
    const v0 = stops[i + 1]
    const z1 = stops[i + 2]
    const v1 = stops[i + 3] // NOSONAR: array index offset for interpolation pairs
    if (zoom <= z0) {
      return v0
    }
    if (zoom <= z1) {
      return v0 + (v1 - v0) * ((zoom - z0) / (z1 - z0))
    }
  }
  return stops[stops.length - 1] // NOSONAR array.at() would exclude pre Chrome 92
}

/**
 * @param {boolean} isDarkStyle
 * @returns {{ text: string, halo: string }}
 */
export function getHighlightColors(isDarkStyle) {
  if (isDarkStyle) {
    return { text: '#ffffff', halo: '#000000' }
  }
  return { text: '#000000', halo: '#ffffff' }
}

/**
 * @param {unknown} textField - a symbol layer's text-field
 * @returns {string | null | undefined}
 */
export function extractTextPropertyName(textField) {
  if (typeof textField === 'string') {
    return /^{(.+)}$/.exec(textField)?.[1]
  }
  if (Array.isArray(textField)) {
    /** @type {unknown[]} */
    const parts = textField
    // The element found is a ['get', propertyName] expression
    return /** @type {[string, string] | undefined} */ (
      parts.find((e) => Array.isArray(e) && e[0] === 'get')
    )?.[1]
  }
  return null
}

/**
 * @param {MapGeoJSONFeature} feature
 * @param {LabelLayer} layer
 * @param {string} propName
 * @param {MaplibreMap} map
 * @returns {Label | null}
 */
export function buildLabelFromFeature(feature, layer, propName, map) {
  const center = getGeometryCenter(feature.geometry)
  if (!center) {
    return null
  }
  const projected = map.project({ lng: center[0], lat: center[1] })
  return {
    text: feature.properties[propName],
    x: projected.x,
    y: projected.y,
    feature,
    layer
  }
}

/**
 * @param {MaplibreMap} map
 * @param {SymbolLayerSpecification[]} symbolLayers
 * @param {MapGeoJSONFeature[]} features
 * @returns {Label[]}
 */
export function buildLabelsFromLayers(map, symbolLayers, features) {
  return symbolLayers.flatMap((layer) => {
    const textField = layer.layout?.['text-field']
    const propName = extractTextPropertyName(textField)
    if (!propName) {
      return []
    }
    // The nulls are filtered out
    return /** @type {Label[]} */ (
      features
        .filter((f) => f.layer.id === layer.id && f.properties?.[propName])
        // A layer with a text field has a layout
        .map((f) =>
          buildLabelFromFeature(
            f,
            /** @type {LabelLayer} */ (layer),
            propName,
            map
          )
        )
        .filter(Boolean)
    )
  })
}

/**
 * @param {Label[]} labels
 * @param {{ x: number, y: number }} centerPoint
 * @returns {Label | undefined}
 */
export function findClosestLabel(labels, centerPoint) {
  return labels.reduce(
    (/** @type {{ label: Label, dist: number } | null} */ best, label) => {
      const dist =
        (label.x - centerPoint.x) ** 2 + (label.y - centerPoint.y) ** 2
      if (!best || dist < best.dist) {
        return { label, dist }
      }
      return best
    },
    /** @type {{ label: Label, dist: number } | null} */ (null)
  )?.label
}

/**
 * @param {LabelLayer} sourceLayer
 * @param {number} highlightSize
 * @param {{ text: string, halo: string }} colors
 * @returns {SymbolLayerSpecification}
 */
export function createHighlightLayerConfig(sourceLayer, highlightSize, colors) {
  return {
    id: `highlight-${sourceLayer.id}`,
    type: sourceLayer.type,
    source: HIGHLIGHT_LABEL_SOURCE,
    layout: {
      ...sourceLayer.layout,
      'text-size': highlightSize,
      'text-allow-overlap': true,
      'text-ignore-placement': true,
      'text-max-angle': 90
    },
    paint: {
      ...sourceLayer.paint,
      'text-color': colors.text,
      'text-halo-color': colors.halo,
      'text-halo-width': 3,
      'text-halo-blur': 1,
      'text-opacity': 1
    }
  }
}

/**
 * @param {MaplibreMap} map
 * @param {LabelState} state
 */
export function removeHighlightLayer(map, state) {
  if (state.highlightLayerId && map.getLayer(state.highlightLayerId)) {
    try {
      map.removeLayer(state.highlightLayerId)
    } catch {}
    state.highlightLayerId = null
    state.highlightedExpr = null
  }
}

/**
 * @param {MaplibreMap} map
 * @param {Label | undefined} labelData
 * @param {LabelState} state
 */
export function applyHighlight(map, labelData, state) {
  if (!labelData?.feature?.layer) {
    return
  }
  removeHighlightLayer(map, state)
  const { feature, layer } = labelData
  state.highlightLayerId = `highlight-${layer.id}`

  const { id, type, properties, geometry } = feature
  // initLabelSource() has added the source
  const highlightSource = /** @type {GeoJSONSource} */ (
    map.getSource(HIGHLIGHT_LABEL_SOURCE)
  )
  highlightSource.setData({ id, type, properties, geometry }) // NOSONAR: this promise only signals completion and cannot reject; MapLibre reports failures through the map's error event
  state.highlightedExpr = /** @type {TextSizeValue} */ (
    layer.layout['text-size']
  )

  const zoom = map.getZoom()
  const baseSize = evalInterpolate(state.highlightedExpr, zoom)
  const highlightSize = baseSize * HIGHLIGHT_SCALE_FACTOR
  const colors = getHighlightColors(state.isDarkStyle)
  const layerConfig = createHighlightLayerConfig(layer, highlightSize, colors)

  map.addLayer(layerConfig)
  map.moveLayer(state.highlightLayerId)
}

/**
 * @param {LabelDirection} direction
 * @param {LabelState} state
 * @returns {Label | null}
 */
export function navigateToNextLabel(direction, state) {
  if (!state.currentPixel) {
    return null
  }
  // Checked above
  const currentPixel = /** @type {{ x: number, y: number }} */ (
    state.currentPixel
  )
  const filtered = state.labels
    .map(
      (l, i) =>
        /** @type {{ pixel: [number, number], index: number }} */ ({
          pixel: [l.x, l.y],
          index: i
        })
    )
    .filter(
      (l) => l.pixel[0] !== currentPixel.x || l.pixel[1] !== currentPixel.y
    )
  if (!filtered.length) {
    return null
  }
  const pixelArray = filtered.map((l) => l.pixel)
  let nextFilteredIndex = spatialNavigate(
    [state.currentPixel.x, state.currentPixel.y],
    pixelArray,
    direction
  )
  if (
    nextFilteredIndex == null ||
    nextFilteredIndex < 0 ||
    nextFilteredIndex >= filtered.length
  ) {
    nextFilteredIndex = 0
  }
  return state.labels[filtered[nextFilteredIndex].index]
}

/** @param {MaplibreMap} map */
function initLabelSource(map) {
  if (!map.getSource(HIGHLIGHT_LABEL_SOURCE)) {
    map.addSource(HIGHLIGHT_LABEL_SOURCE, {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] }
    })
  }
}

/** @param {MaplibreMap} map */
function setLineCenterPlacement(map) {
  map
    .getStyle()
    .layers // Only symbol layers have a symbol-placement
    .filter(
      (l) =>
        /** @type {SymbolLayerSpecification} */ (l).layout?.[
          'symbol-placement'
        ] === 'line'
    )
    .forEach((l) =>
      map.setLayoutProperty(l.id, 'symbol-placement', 'line-center')
    )
}

/** @param {MaplibreMap} map */
function setSymbolTextOpacity(map) {
  map
    .getStyle()
    .layers.filter((l) => l.type === 'symbol')
    .forEach((layer) => {
      map.setPaintProperty(layer.id, 'text-opacity', [
        'case',
        ['boolean', ['feature-state', 'highlighted'], false],
        0,
        1
      ])
    })
}

/**
 * @param {MaplibreMap} map
 * @param {MapStyleConfig['mapColorScheme']} mapColorScheme
 * @param {Record<string, string>} events
 * @param {EventBus} [eventBus]
 */
export function createMapLabelNavigator(map, mapColorScheme, events, eventBus) {
  /** @type {LabelState} */
  const state = {
    isDarkStyle: mapColorScheme === 'dark',
    labels: [],
    currentPixel: null,
    highlightLayerId: null,
    highlightedExpr: null
  }

  setLineCenterPlacement(map)
  initLabelSource(map)

  eventBus?.on(
    events.MAP_SET_STYLE,
    (/** @type {MapStyleConfig | undefined} */ style) => {
      map.once('styledata', () =>
        map.once('idle', () => {
          setLineCenterPlacement(map)
          initLabelSource(map)
          state.isDarkStyle = style?.mapColorScheme === 'dark'
        })
      )
    }
  )

  map.on('zoom', () => {
    if (state.highlightLayerId && state.highlightedExpr) {
      const baseSize = evalInterpolate(state.highlightedExpr, map.getZoom())
      map.setLayoutProperty(
        state.highlightLayerId,
        'text-size',
        baseSize * HIGHLIGHT_SCALE_FACTOR
      )
    }
  })

  function refreshLabels() {
    const symbolLayers = /** @type {SymbolLayerSpecification[]} */ (
      map.getStyle().layers.filter((l) => l.type === 'symbol')
    )
    const features = map.queryRenderedFeatures({
      layers: symbolLayers.map((l) => l.id)
    })
    state.labels = buildLabelsFromLayers(map, symbolLayers, features)
  }

  /** @returns {string | null} */
  function highlightCenter() {
    refreshLabels()
    if (!state.labels.length) {
      return null
    }
    const centerPoint = map.project(map.getCenter())
    // There is at least one label
    const closest = /** @type {Label} */ (
      findClosestLabel(state.labels, centerPoint)
    )
    state.currentPixel = { x: closest.x, y: closest.y }
    applyHighlight(map, closest, state)
    return closest.text
  }

  /**
   * @param {string} direction - an arrow key name
   * @returns {string | null}
   */
  function highlightNext(direction) {
    refreshLabels()
    if (!state.labels.length) {
      return null
    }
    if (!state.currentPixel) {
      return highlightCenter()
    }
    const labelData = navigateToNextLabel(
      /** @type {LabelDirection} */ (direction),
      state
    )
    if (!labelData) {
      return null
    }
    state.currentPixel = { x: labelData.x, y: labelData.y }
    applyHighlight(map, labelData, state)
    return labelData.text
  }

  setSymbolTextOpacity(map)

  return {
    refreshLabels,
    highlightNextLabel: highlightNext,
    highlightLabelAtCenter: highlightCenter,
    clearHighlightedLabel: () => removeHighlightLayer(map, state)
  }
}
