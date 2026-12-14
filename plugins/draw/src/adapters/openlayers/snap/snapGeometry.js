/** @import Feature from 'ol/Feature.js' */
/** @import Geometry from 'ol/geom/Geometry.js' */
/** @import Point from 'ol/geom/Point.js' */
/** @import LineString from 'ol/geom/LineString.js' */
/** @import LinearRing from 'ol/geom/LinearRing.js' */
/** @import Polygon from 'ol/geom/Polygon.js' */
/** @import MultiLineString from 'ol/geom/MultiLineString.js' */
/** @import MultiPolygon from 'ol/geom/MultiPolygon.js' */
/** @import RenderFeature from 'ol/render/Feature.js' */
/** @import { Coordinate } from 'ol/coordinate.js' */
/** @import { SnapCandidate } from '../types.js' */

/**
 * Tests one OL geometry against the query point.
 *
 * @typedef {(geom: Geometry, query: Coordinate, toleranceSq: number) => SnapCandidate | null} OLGeomHandler
 */

/**
 * @param {Coordinate} a
 * @param {Coordinate} b
 * @returns {number} The squared distance between a and b
 */
const dist2 = (a, b) => {
  const dx = a[0] - b[0]
  const dy = a[1] - b[1]
  return dx * dx + dy * dy
}

/**
 * @param {Coordinate} p
 * @param {Coordinate} a
 * @param {Coordinate} b
 * @returns {Coordinate} The point on segment a-b closest to p
 */
const closestPointOnSegment = (p, a, b) => {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const lenSq = dx * dx + dy * dy
  if (lenSq === 0) {
    return [a[0], a[1]]
  }
  const t = Math.max(
    0,
    Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq)
  )
  return [a[0] + t * dx, a[1] + t * dy]
}

// Exported for the snap engine to merge candidates across features/layers
/**
 * @param {SnapCandidate | null} current
 * @param {SnapCandidate | null} candidate
 * @returns {SnapCandidate | null}
 */
export const bestOf = (current, candidate) =>
  better(current, candidate) ? candidate : current

/**
 * @param {SnapCandidate | null} a
 * @param {SnapCandidate | null} b
 * @returns {boolean} Whether b is a better snap target than a
 */
const better = (a, b) => {
  if (!a) {
    return !!b
  }
  if (!b) {
    return false
  }
  // Vertex always beats edge — only compare distance within the same type
  if (a.type === 'edge' && b.type === 'vertex') {
    return true
  }
  if (a.type === 'vertex' && b.type === 'edge') {
    return false
  }
  return b.distSq < a.distSq
}

// OL Vector rings duplicate the first coord as last; VectorTile rings do not.
// isClosedRing=true: skip the duplicated last vertex, wrap closing edge back to first.
/**
 * @param {Coordinate[]} coords
 * @param {Coordinate} query
 * @param {number} toleranceSq
 * @param {boolean} isClosedRing
 * @returns {SnapCandidate | null}
 */
const testCoords = (coords, query, toleranceSq, isClosedRing) => {
  /** @type {SnapCandidate | null} */
  let best = null
  const n =
    isClosedRing && coords.length > 1 ? coords.length - 1 : coords.length
  const edgeCount = isClosedRing ? n : n - 1

  for (let i = 0; i < n; i++) {
    const v = coords[i]
    const dSq = dist2(query, v)
    if (dSq <= toleranceSq) {
      best = bestOf(best, { type: 'vertex', coord: [v[0], v[1]], distSq: dSq })
    }
  }

  for (let i = 0; i < edgeCount; i++) {
    const a = coords[i]
    const b = coords[(i + 1) % n]
    const pt = closestPointOnSegment(query, a, b)
    const dSq = dist2(query, pt)
    if (dSq <= toleranceSq) {
      best = bestOf(best, { type: 'edge', coord: pt, distSq: dSq })
    }
  }

  return best
}

// Edge candidates carry their segment endpoints (seg) and vertex candidates their
// neighbouring vertices (adjacent) so the snap engine can test segment orientation —
// used to recognise tile clip artefacts, which are always axis-aligned in tile space.
/**
 * @param {number[]} flat - flat coordinates
 * @param {number} start - offset of the first coordinate in flat
 * @param {number} numPairs - number of coordinates
 * @param {number} edgeCount
 * @param {Coordinate} query
 * @param {number} toleranceSq
 * @returns {SnapCandidate | null}
 */
const getBestEdge = (flat, start, numPairs, edgeCount, query, toleranceSq) => {
  /** @type {SnapCandidate | null} */
  let best = null
  for (let i = 0; i < edgeCount; i++) {
    const ai = start + i * 2
    const bi = start + ((i + 1) % numPairs) * 2
    /** @type {Coordinate} */
    const a = [flat[ai], flat[ai + 1]]
    /** @type {Coordinate} */
    const b = [flat[bi], flat[bi + 1]]
    const pt = closestPointOnSegment(query, a, b)
    const dSq = dist2(query, pt)
    if (dSq <= toleranceSq) {
      best = bestOf(best, { type: 'edge', coord: pt, distSq: dSq, seg: [a, b] })
    }
  }
  return best
}

// Neighbouring vertex indices; closed rings (edgeCount === numPairs) wrap around the ring
/**
 * @param {number} i
 * @param {number} numPairs
 * @param {boolean} wraps
 * @returns {Array<number | null>} The previous and next indices
 */
const adjacentIndices = (i, numPairs, wraps) => {
  const prev = i > 0 ? i - 1 : numPairs - 1
  const next = i < numPairs - 1 ? i + 1 : 0
  return [i > 0 || wraps ? prev : null, i < numPairs - 1 || wraps ? next : null]
}

/**
 * @param {number[]} flat - flat coordinates
 * @param {number} start - offset of the first coordinate in flat
 * @param {number} numPairs - number of coordinates
 * @param {number} edgeCount
 * @param {Coordinate} query
 * @param {number} toleranceSq
 * @returns {SnapCandidate | null}
 */
const getBestVertex = (
  flat,
  start,
  numPairs,
  edgeCount,
  query,
  toleranceSq
) => {
  const wraps = edgeCount === numPairs
  /**
   * @param {number | null} i
   * @returns {Coordinate | null}
   */
  const coordAt = (i) =>
    i === null ? null : [flat[start + i * 2], flat[start + i * 2 + 1]]
  /** @type {SnapCandidate | null} */
  let best = null
  for (let i = 0; i < numPairs; i++) {
    // i is a number, so coordAt returns a coordinate
    const v = /** @type {Coordinate} */ (coordAt(i))
    const dSq = dist2(query, v)
    if (dSq <= toleranceSq) {
      const [prevIdx, nextIdx] = adjacentIndices(i, numPairs, wraps)
      const adjacent = [coordAt(prevIdx), coordAt(nextIdx)]
      best = bestOf(best, { type: 'vertex', coord: v, distSq: dSq, adjacent })
    }
  }
  return best
}

// Returns the best vertex and best edge separately so the caller can filter one
// (e.g. a clip-artefact vertex) while still snapping to the other.
/**
 * @param {number[]} flat - flat coordinates
 * @param {number} start - offset of the first coordinate in flat
 * @param {number} end - offset after the last coordinate in flat
 * @param {Coordinate} query
 * @param {number} toleranceSq
 * @param {boolean} isClosedRing
 * @returns {{ vertex: SnapCandidate | null, edge: SnapCandidate | null }}
 */
const testFlatCoords = (flat, start, end, query, toleranceSq, isClosedRing) => {
  const numPairs = (end - start) / 2
  const edgeCount = isClosedRing ? numPairs : numPairs - 1
  return {
    vertex: getBestVertex(flat, start, numPairs, edgeCount, query, toleranceSq),
    edge: getBestEdge(flat, start, numPairs, edgeCount, query, toleranceSq)
  }
}

// Keyed by geometry type in lower camel case; each handler is only given its own type
/** @type {Record<string, OLGeomHandler>} */
const olGeomHandlers = {
  point: (geom, query, toleranceSq) => {
    const c = /** @type {Point} */ (geom).getCoordinates()
    const dSq = dist2(query, c)
    return dSq <= toleranceSq
      ? { type: 'vertex', coord: [c[0], c[1]], distSq: dSq }
      : null
  },
  lineString: (geom, query, toleranceSq) => {
    return testCoords(
      /** @type {LineString} */ (geom).getCoordinates(),
      query,
      toleranceSq,
      false
    )
  },
  linearRing: (geom, query, toleranceSq) => {
    return testCoords(
      /** @type {LinearRing} */ (geom).getCoordinates(),
      query,
      toleranceSq,
      true
    )
  },
  polygon: (geom, query, toleranceSq) => {
    /** @type {SnapCandidate | null} */
    let best = null
    for (const ring of /** @type {Polygon} */ (geom).getCoordinates()) {
      best = bestOf(best, testCoords(ring, query, toleranceSq, true))
    }
    return best
  },
  multiLineString: (geom, query, toleranceSq) => {
    /** @type {SnapCandidate | null} */
    let best = null
    for (const line of /** @type {MultiLineString} */ (geom).getCoordinates()) {
      best = bestOf(best, testCoords(line, query, toleranceSq, false))
    }
    return best
  },
  multiPolygon: (geom, query, toleranceSq) => {
    /** @type {SnapCandidate | null} */
    let best = null
    for (const polygon of /** @type {MultiPolygon} */ (geom).getCoordinates()) {
      for (const ring of polygon) {
        best = bestOf(best, testCoords(ring, query, toleranceSq, true))
      }
    }
    return best
  }
}

/**
 * @param {Feature} feature
 * @param {Coordinate} query
 * @param {number} toleranceSq
 * @returns {SnapCandidate | null}
 */
export const testOLFeature = (feature, query, toleranceSq) => {
  const geom = feature.getGeometry()
  if (!geom) {
    return null
  }
  const rawType = geom.getType()
  const handler = olGeomHandlers[rawType[0].toLowerCase() + rawType.slice(1)]
  return handler ? handler(geom, query, toleranceSq) : null
}

// Returns an array of candidates (best vertex and best edge, when within tolerance)
// rather than a single winner, so the snap engine can filter clip artefacts per
// candidate and still fall back to the other.
/**
 * @param {RenderFeature} feature
 * @param {Coordinate} query
 * @param {number} toleranceSq
 * @returns {SnapCandidate[]}
 */
export const testRenderFeature = (feature, query, toleranceSq) => {
  const type = feature.getType()
  const flat = feature.getFlatCoordinates()
  /** @type {SnapCandidate | null} */
  let bestVertex = null
  /** @type {SnapCandidate | null} */
  let bestEdge = null

  if (type === 'Point') {
    const dSq = dist2(query, flat)
    if (dSq <= toleranceSq) {
      bestVertex = { type: 'vertex', coord: [flat[0], flat[1]], distSq: dSq }
    }
  } else if (type === 'LineString') {
    ;({ vertex: bestVertex, edge: bestEdge } = testFlatCoords(
      flat,
      0,
      flat.length,
      query,
      toleranceSq,
      false
    ))
  } else if (type === 'Polygon' || type === 'MultiLineString') {
    // Polygon and MultiLineString render features always have ends
    const ends = /** @type {number[]} */ (feature.getEnds())
    let start = 0
    const isClosedRing = type === 'Polygon'
    for (const end of ends) {
      const pair = testFlatCoords(
        flat,
        start,
        end,
        query,
        toleranceSq,
        isClosedRing
      )
      bestVertex = bestOf(bestVertex, pair.vertex)
      bestEdge = bestOf(bestEdge, pair.edge)
      start = end
    }
  } else {
    // MultiPoint / unknown — no snap candidates
  }

  // filter(Boolean) removes the nulls
  return /** @type {SnapCandidate[]} */ ([bestVertex, bestEdge].filter(Boolean))
}
