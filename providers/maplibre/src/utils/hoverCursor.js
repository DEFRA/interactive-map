import { siblingDrawLayerId } from './drawLayerBuckets.js'
/**
 * @import { Map as MaplibreMap, MapMouseEvent, PointLike, StyleLayer } from 'maplibre-gl'
 */

// layerIds is a config-derived list, built once and never refreshed as features move between
// mapbox-gl-draw's cold/hot buckets (see drawLayerBuckets.js) — adding each sibling keeps a
// query finding a feature that has since moved to the other bucket.
/**
 * @param {string[]} layerIds
 * @returns {string[]}
 */
const expandDrawLayerSiblings = (layerIds) => {
  const expanded = new Set(layerIds)
  layerIds.forEach((id) => {
    const sibling = siblingDrawLayerId(id)
    if (sibling) {
      expanded.add(sibling)
    }
  })
  return [...expanded]
}

/**
 * @param {MaplibreMap} map
 * @param {string[]} layerIds - ids of layers the map has
 * @returns {{ lineLayers: string[], otherLayers: string[] }}
 */
const splitLayers = (map, layerIds) => {
  /** @type {string[]} */
  const lineLayers = []
  /** @type {string[]} */
  const otherLayers = []
  for (const id of layerIds) {
    // The caller passes only layers the map has
    const type = /** @type {StyleLayer} */ (map.getLayer(id)).type
    if (type === 'line') {
      const fillId = id.endsWith('-stroke') ? id.slice(0, -7) : null // NOSONAR
      const hasFillCompanion = fillId !== null && layerIds.includes(fillId)
      if (!hasFillCompanion) {
        lineLayers.push(id)
      }
    } else {
      otherLayers.push(id)
    }
  }
  return { lineLayers, otherLayers }
}

/**
 * Attaches a mousemove listener that changes the map cursor to a pointer when
 * hovering over any of the specified layers.
 *
 * Line layers use a 10px tolerance bbox. Stroke layers that have a companion
 * fill layer are skipped — the fill handles hover. Fill and symbol layers use
 * exact point hit-testing.
 *
 * @param {MaplibreMap} map - MapLibre map instance
 * @param {string[] | undefined} layerIds - Layer IDs to watch
 * @param {((e: MapMouseEvent) => void) | null | undefined} prevHandler - Previous mousemove handler to remove
 * @returns {((e: MapMouseEvent) => void) | null} The new handler, or null if layerIds is empty
 */
export const setupHoverCursor = (map, layerIds, prevHandler) => {
  const canvas = map.getCanvas()

  if (prevHandler) {
    map.off('mousemove', prevHandler)
  }

  if (!layerIds?.length) {
    canvas.style.cursor = ''
    return null
  }

  /** @param {MapMouseEvent} e */
  const handler = (e) => {
    const existingLayers = expandDrawLayerSiblings(layerIds).filter((id) =>
      map.getLayer(id)
    )
    if (existingLayers.length === 0) {
      canvas.style.cursor = ''
      return
    }

    const { lineLayers, otherLayers } = splitLayers(map, existingLayers)
    const { x, y } = e.point
    /** @type {[PointLike, PointLike]} */
    const bbox = [
      [x - 10, y - 10],
      [x + 10, y + 10]
    ]
    const lineHit =
      lineLayers.length > 0 &&
      map.queryRenderedFeatures(bbox, { layers: lineLayers }).length > 0
    const otherHit =
      otherLayers.length > 0 &&
      map.queryRenderedFeatures(e.point, { layers: otherLayers }).length > 0
    canvas.style.cursor = lineHit || otherHit ? 'pointer' : ''
  }

  map.on('mousemove', handler)
  return handler
}
