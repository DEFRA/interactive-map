import { transform as projTransform } from 'ol/proj.js'
import { testOLFeature, testRenderFeature, bestOf } from './snapGeometry.js'

/** @import OLMap from 'ol/Map.js' */
/** @import BaseLayer from 'ol/layer/Base.js' */
/** @import Layer from 'ol/layer/Layer.js' */
/** @import VectorTileLayer from 'ol/layer/VectorTile.js' */
/** @import RenderFeature from 'ol/render/Feature.js' */
/** @import Projection from 'ol/proj/Projection.js' */
/** @import TileGrid from 'ol/tilegrid/TileGrid.js' */
/** @import { Coordinate } from 'ol/coordinate.js' */
/** @import { Extent } from 'ol/extent.js' */
/** @import { SnapCandidate, SnapLayer, SnapVectorLayer, SnapResult } from '../types.js' */

/** @typedef {ReturnType<typeof createSnapEngine>} SnapEngine */

/**
 * The style layer a vector tile feature was rendered by (its 'mapbox-layer' property).
 *
 * @typedef {{ id: string, type: string }} StyleLayer
 */

/**
 * @typedef {Object} TileBoundaryState
 * @property {TileGrid} tileGrid
 * @property {Projection} viewProj
 * @property {Projection} sourceProj
 * @property {number} zoom
 */

/**
 * @typedef {Object} ClipContext
 * @property {(coordinate: Coordinate | null | undefined) => Coordinate | null} toSource
 * @property {Coordinate} anchor - the candidate's position in the source projection
 * @property {Extent} extent - the candidate's tile extent
 * @property {number} band
 * @property {number} eps
 */

/**
 * What shouldFilterCandidate needs besides the candidate.
 *
 * @typedef {Object} FilterContext
 * @property {Coordinate} cursorCoord
 * @property {StyleLayer | undefined} mapboxLayer
 * @property {TileBoundaryState | null | undefined} boundaryState
 * @property {OLMap} map
 * @property {BaseLayer[]} vtLayers
 * @property {number} resolution
 */

// VectorTile geometry is clipped to a rectangle (tile extent + buffer), producing fake
// axis-aligned segments — and fake vertices where the clip cut the ring — that don't
// exist in the real data and mustn't be snap targets. They are detected by orientation:
// clip segments are exactly axis-aligned in tile space AND sit near a tile edge, a
// combination real boundaries essentially never produce. This works without knowing
// the exact buffer size the tiler used. Standard MVT buffer is 128/4096 tile units.
const MVT_BUFFER_UNITS = 128
const MVT_TILE_EXTENT = 4096

/**
 * @param {VectorTileLayer} layer
 * @param {OLMap} map
 * @returns {TileBoundaryState | null}
 */
const buildTileBoundaryState = (layer, map) => {
  const source = layer.getSource()
  const tileGrid = source?.getTileGrid()
  if (!tileGrid) {
    return null
  }
  const viewProj = map.getView().getProjection()
  // source is set, since it has a tile grid
  const sourceProj =
    /** @type {NonNullable<typeof source>} */ (source).getProjection() ??
    viewProj
  // Only called from a query, which has already returned when there is no resolution
  const zoom = tileGrid.getZForResolution(
    /** @type {number} */ (map.getView().getResolution()),
    0
  )
  return { tileGrid, viewProj, sourceProj, zoom }
}

// Per-candidate context: the candidate's tile extent plus the two tolerances,
// computed once so both adjacent segments of a vertex reuse it.
/**
 * @param {TileBoundaryState | null | undefined} state
 * @param {Coordinate} coord
 * @returns {ClipContext | null}
 */
const getClipContext = (state, coord) => {
  if (!state) {
    return null
  }
  const { tileGrid, viewProj, sourceProj, zoom } = state
  // Same-code projections need no reprojection — skipping the call also avoids depending
  // on ol/proj's registry having a transform for the pair, which can be missing when the
  // draw plugin and the map provider ship as separate bundles each with their own ol/proj4.
  /**
   * @param {Projection | string} projection
   * @returns {string}
   */
  const codeOf = (projection) =>
    typeof projection === 'string' ? projection : projection.getCode()
  /**
   * @param {Coordinate | null | undefined} coordinate
   * @returns {Coordinate | null}
   */
  const toSource = (coordinate) => {
    if (!coordinate) {
      return null
    }
    return codeOf(sourceProj) === codeOf(viewProj)
      ? coordinate
      : projTransform(coordinate, viewProj, sourceProj)
  }
  // coord is never null, so neither is anchor
  const anchor = /** @type {Coordinate} */ (toSource(coord))
  const tileCoord = tileGrid.getTileCoordForCoordAndZ(anchor, zoom)
  const extent = tileGrid.getTileCoordExtent(tileCoord)
  const tileWidth = extent[2] - extent[0]
  return {
    toSource,
    anchor,
    extent,
    // Coarse gate: within twice the standard MVT buffer of a tile edge. Generous on
    // purpose (the axis-alignment test does the real discrimination) so tilers with
    // a non-standard buffer size are still covered. Relative to tile width, so it is
    // projection-unit independent.
    band: tileWidth * ((2 * MVT_BUFFER_UNITS) / MVT_TILE_EXTENT),
    // MVT coordinates are quantized to 1/4096 of the tile extent; two quantization
    // steps of tolerance decides whether a segment is exactly axis-aligned.
    eps: 2 * (tileWidth / MVT_TILE_EXTENT)
  }
}

/**
 * @param {ClipContext} ctx
 * @param {Coordinate | null} pa
 * @param {Coordinate | null} pb
 * @returns {boolean}
 */
const isArtefactSegment = (ctx, pa, pb) => {
  if (!pa || !pb) {
    return false
  }
  const [minX, minY, maxX, maxY] = ctx.extent
  /**
   * @param {number} v
   * @param {number} lo
   * @param {number} hi
   * @returns {boolean}
   */
  const nearEdge = (v, lo, hi) =>
    Math.min(Math.abs(v - lo), Math.abs(v - hi)) <= ctx.band
  const vertical =
    Math.abs(pa[0] - pb[0]) <= ctx.eps && nearEdge(pa[0], minX, maxX)
  const horizontal =
    Math.abs(pa[1] - pb[1]) <= ctx.eps && nearEdge(pa[1], minY, maxY)
  return vertical || horizontal
}

// Edges: artefact when the snapped segment itself is an axis-aligned boundary segment.
// Vertices: fake vertices are the points where clipping cut the ring, i.e. endpoints
// of artefact segments — test both adjacent segments.
/**
 * @param {TileBoundaryState | null | undefined} state
 * @param {SnapCandidate} candidate
 * @returns {boolean}
 */
const isClipArtefact = (state, candidate) => {
  const ctx = getClipContext(state, candidate.coord)
  if (!ctx) {
    return false
  }
  if (candidate.type === 'edge') {
    // Edge candidates from vector tile features always carry their segment
    const [a, b] = /** @type {[Coordinate, Coordinate]} */ (candidate.seg)
    return isArtefactSegment(ctx, ctx.toSource(a), ctx.toSource(b))
  }
  const [prev, next] = candidate.adjacent ?? []
  return (
    isArtefactSegment(ctx, ctx.anchor, ctx.toSource(prev)) ||
    isArtefactSegment(ctx, ctx.anchor, ctx.toSource(next))
  )
}

// Read at call time so it can be toggled from the console at any point: window.DEBUG_SNAP_VISIBILITY = true
/** @typedef {typeof globalThis & { DEBUG_SNAP_VISIBILITY?: unknown }} DebugGlobal */
const isDebugEnabled = () =>
  /** @type {DebugGlobal} */ (globalThis).DEBUG_SNAP_VISIBILITY === true

// Two same-style fill polygons share an invisible boundary — snapping to it is confusing.
// Detect this by projecting a test point slightly past the snap position (away from the cursor)
// and checking whether the same fill layer covers that side too.
// If it does → same-style invisible boundary → skip.
// If not (empty space, road, different layer) → visible outer edge → include.
const INVISIBLE_FILL_MIN_DIST_SQ = 1 // (1m)² — below this, cursor is on the edge, skip direction check

/**
 * @param {Coordinate} edgeCoord
 * @param {Coordinate} cursorCoord
 * @param {string} layerId - the style layer id
 * @param {OLMap} map
 * @param {BaseLayer[]} vtLayers
 * @param {number} resolution
 * @returns {boolean}
 */
const isInvisibleFillBoundary = (
  edgeCoord,
  cursorCoord,
  layerId,
  map,
  vtLayers,
  resolution
) => {
  const dx = edgeCoord[0] - cursorCoord[0]
  const dy = edgeCoord[1] - cursorCoord[1]
  const distSq = dx * dx + dy * dy
  if (distSq < INVISIBLE_FILL_MIN_DIST_SQ) {
    return false
  }
  const dist = Math.sqrt(distSq)
  const step = resolution * 4
  const testCoord = [
    edgeCoord[0] + (dx / dist) * step,
    edgeCoord[1] + (dy / dist) * step
  ]
  const testPixel = map.getPixelFromCoordinate(testCoord)
  if (!testPixel) {
    return false
  }
  return !!map.forEachFeatureAtPixel(
    testPixel,
    (f) => f.get('mapbox-layer')?.id === layerId,
    { hitTolerance: 2, layerFilter: (l) => vtLayers.includes(l) }
  )
}

/**
 * @param {SnapCandidate} candidate
 * @param {StyleLayer | undefined} mapboxLayer
 */
const logCandidate = (candidate, mapboxLayer) => {
  if (!isDebugEnabled()) {
    return
  }
  console.log('[snap-candidate-found]', {
    type: candidate.type,
    layerId: mapboxLayer?.id,
    layerType: mapboxLayer?.type,
    coord: [candidate.coord[0].toFixed(2), candidate.coord[1].toFixed(2)],
    distSq: candidate.distSq.toFixed(2)
  })
}

// Returns true when the candidate is a rendering artefact rather than a visible
// snap target: either a tile clip artefact, or an invisible same-fill boundary.
/**
 * @param {{ candidate: SnapCandidate } & FilterContext} params
 * @returns {boolean}
 */
const shouldFilterCandidate = ({
  candidate,
  cursorCoord,
  mapboxLayer,
  boundaryState,
  map,
  vtLayers,
  resolution
}) => {
  if (isClipArtefact(boundaryState, candidate)) {
    if (isDebugEnabled()) {
      console.log('[snap-filtered] tile clip artefact', candidate.type)
    }
    return true
  }
  if (
    candidate.type === 'edge' &&
    mapboxLayer?.type === 'fill' &&
    isInvisibleFillBoundary(
      candidate.coord,
      cursorCoord,
      mapboxLayer.id,
      map,
      vtLayers,
      resolution
    )
  ) {
    if (isDebugEnabled()) {
      console.log('[snap-filtered] invisible fill boundary')
    }
    return true
  }
  return false
}

// Folds a feature's candidates into the current best, skipping rendering artefacts
/**
 * @param {SnapCandidate | null} best
 * @param {SnapCandidate[]} candidates
 * @param {FilterContext} context
 * @returns {SnapCandidate | null}
 */
const pickVisibleCandidates = (best, candidates, context) => {
  let result = best
  for (const candidate of candidates) {
    logCandidate(candidate, context.mapboxLayer)
    if (!shouldFilterCandidate({ candidate, ...context })) {
      result = bestOf(result, candidate)
    }
  }
  return result
}

// Collected on each query — VectorTileLayers are replaced when the map style changes.
// Classified by the `layerType` tag the provider sets at creation, not `instanceof
// VectorTileLayer` — this adapter and the provider are independently-bundled scripts in
// a UMD consumer, each with its own copy of ol, so a class reference from this bundle
// never matches an instance the provider built.
/**
 * @param {OLMap} map
 * @returns {BaseLayer[]}
 */
const getVTLayers = (map) => {
  /** @type {BaseLayer[]} */
  const layers = []
  map.getLayers().forEach((l) => {
    if (l.get('layerType') === 'vectorTile') {
      layers.push(l)
    }
  })
  return layers
}

/**
 * @param {OLMap} map
 * @param {SnapLayer[] | null} [snapLayers]
 */
export const createSnapEngine = (map, snapLayers = []) => {
  // Queried with the style layer id of any rendered feature, which may have none
  /** @type {Set<string | undefined>} */
  let vtLayerNames = new Set()
  /** @type {SnapVectorLayer[]} */
  let olLayers = []

  /**
   * @param {SnapLayer[] | null | undefined} layers
   */
  const setLayers = (layers) => {
    vtLayerNames = new Set()
    olLayers = []
    for (const entry of layers ?? []) {
      if (typeof entry === 'string') {
        vtLayerNames.add(entry)
      } else if (typeof entry?.getSource === 'function') {
        // Duck-typed rather than `instanceof VectorLayer` — an entry here can be a live
        // layer object a consumer built themselves with their own copy of ol, which would
        // never satisfy an instanceof check against this bundle's own copy of the class.
        olLayers.push(entry)
      } else {
        // unsupported layer type — skip
      }
    }
  }

  setLayers(snapLayers)

  /**
   * @param {Coordinate} coord
   * @param {number} radiusPx
   * @returns {SnapResult | null}
   */
  const query = (coord, radiusPx) => {
    if (isDebugEnabled()) {
      console.log('[snap-query]', {
        coord: [coord[0].toFixed(2), coord[1].toFixed(2)],
        radiusPx,
        vtLayerCount: vtLayerNames.size,
        olLayerCount: olLayers.length
      })
    }
    const resolution = map.getView().getResolution()
    if (!resolution) {
      return null
    }
    const toleranceMapUnits = radiusPx * resolution
    const toleranceSq = toleranceMapUnits * toleranceMapUnits
    const ext = [
      coord[0] - toleranceMapUnits,
      coord[1] - toleranceMapUnits,
      coord[0] + toleranceMapUnits,
      coord[1] + toleranceMapUnits
    ]

    /** @type {SnapCandidate | null} */
    let best = null

    for (const layer of olLayers) {
      const source = layer.getSource()
      if (!source) {
        continue
      }
      for (const feature of source.getFeaturesInExtent(ext)) {
        best = bestOf(best, testOLFeature(feature, coord, toleranceSq))
      }
    }

    if (vtLayerNames.size > 0) {
      const vtLayers = getVTLayers(map)
      const pixel =
        vtLayers.length > 0 ? map.getPixelFromCoordinate(coord) : null
      if (pixel) {
        /** @type {Map<Layer, TileBoundaryState | null>} */
        const tileBoundaryStates = new Map()
        map.forEachFeatureAtPixel(
          pixel,
          (feature, layer) => {
            /** @type {StyleLayer | undefined} */
            const mapboxLayer = feature.get('mapbox-layer')
            if (!vtLayerNames.has(mapboxLayer?.id)) {
              return
            }
            // The layer filter admits only vector tile layers, which render RenderFeatures
            const candidates = testRenderFeature(
              /** @type {RenderFeature} */ (feature),
              coord,
              toleranceSq
            )
            if (!candidates.length) {
              return
            }
            if (!tileBoundaryStates.has(layer)) {
              tileBoundaryStates.set(
                layer,
                buildTileBoundaryState(
                  /** @type {VectorTileLayer} */ (layer),
                  map
                )
              )
            }
            const boundaryState = tileBoundaryStates.get(layer)
            best = pickVisibleCandidates(best, candidates, {
              cursorCoord: coord,
              mapboxLayer,
              boundaryState,
              map,
              vtLayers,
              resolution
            })
          },
          { hitTolerance: radiusPx, layerFilter: (l) => vtLayers.includes(l) }
        )
      }
    }

    return best ? { type: best.type, coord: best.coord } : null
  }

  return { query, setLayers }
}
