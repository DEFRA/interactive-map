import XYZ from 'ol/source/XYZ.js'
import TileWMS from 'ol/source/TileWMS.js'
import VectorTileSource from 'ol/source/VectorTile.js'
import TileLayer from 'ol/layer/Tile.js'
import VectorTileLayer from 'ol/layer/VectorTile.js'
import OGCVectorTile from 'ol/source/OGCVectorTile.js'
import MVT from 'ol/format/MVT.js'
import TileGrid from 'ol/tilegrid/TileGrid.js'
import TileState from 'ol/TileState.js'
import { stylefunction, recordStyleLayer } from 'ol-mapbox-style'
import {
  TILE_GRID_RESOLUTIONS,
  TILE_GRID_ORIGIN,
  TILE_SIZE
} from '../defaults.js'

/**
 * @import ImageTile from 'ol/ImageTile.js'
 * @import { LoadFunction } from 'ol/Tile.js'
 * @import { TileCoord } from 'ol/tilecoord.js'
 * @import { Extent } from 'ol/extent.js'
 * @import { Size } from 'ol/size.js'
 * @import { Options as OGCVectorTileOptions } from 'ol/source/OGCVectorTile.js'
 * @import { MapStyleConfig, MapTransformRequestFn } from '../../../../src/types.js'
 */

/**
 * The URL and headers to use for a request, returned by a map request transform.
 *
 * @typedef {{ url?: string, headers?: Record<string, string> }} MapRequestParameters
 */

/**
 * The map's `transformRequest` option.
 *
 * @typedef {MapTransformRequestFn} MapRequestTransform
 */

/**
 * The parts of a Mapbox GL style document that this module reads.
 *
 * @typedef {Object} MapboxStyleJson
 * @property {Record<string, { url: string }>} sources
 * @property {string} sprite
 * @property {Array<{ paint?: { 'icon-color'?: string } }>} layers
 */

/**
 * The parts of an ArcGIS VectorTileServer service document that this module reads.
 *
 * @typedef {Object} VectorTileServiceJson
 * @property {{ xmin: number, ymin: number, xmax: number, ymax: number }} fullExtent
 * @property {{
 *   origin: { x: number, y: number },
 *   lods: Array<{ resolution: number }>,
 *   rows: number
 * }} tileInfo
 * @property {string[]} tiles
 */

/**
 * A link in an OGC API document.
 *
 * @typedef {{ rel: string, href: string }} OgcLink
 */

/**
 * The parts of an OGC API tile matrix set document that this module reads.
 *
 * @typedef {Object} TileMatrixSetJson
 * @property {Array<{
 *   cellSize: number,
 *   pointOfOrigin: number[],
 *   tileHeight: number,
 *   tileWidth: number
 * }>} tileMatrices
 */

// Enable style-layer name recording so feature.get('mapbox-layer').id returns the
// style layer name — required for snap layer filtering by style layer name.
recordStyleLayer(true)

const CRS = 'EPSG:27700'
const SUPPORTED_MAP_STYLE_TYPES = new Set(['vector', 'raster', 'wms', 'ogc-vt'])

/**
 * @param {string} url
 * @param {string} resourceType
 * @param {MapRequestTransform} [transformRequest]
 * @returns {Promise<Response>}
 */
export function fetchWithTransform(url, resourceType, transformRequest) {
  const result = transformRequest
    ? transformRequest(url, resourceType) || {}
    : {}
  return fetch(result.url || url, { headers: result.headers || {} })
}

/**
 * @param {MapRequestTransform} transformRequest
 * @returns {LoadFunction}
 */
const createTileLoadFunction = (transformRequest) => (tile, src) => {
  const result = transformRequest(src, 'Tile') || {}
  const url = result.url || src
  const headers = result.headers || {}
  fetch(url, { headers })
    .then((r) => r.blob())
    // Raster and WMS sources load image tiles, whose image is an <img> element
    .then((blob) => {
      const image = /** @type {HTMLImageElement} */ (
        /** @type {ImageTile} */ (tile).getImage()
      )
      image.src = URL.createObjectURL(blob)
    })
    .catch(() => tile.setState(TileState.ERROR))
}

/**
 * @param {Extent} [extent]
 * @returns {TileGrid}
 */
function createTileGrid(extent) {
  return new TileGrid({
    resolutions: TILE_GRID_RESOLUTIONS,
    origin: TILE_GRID_ORIGIN,
    tileSize: TILE_SIZE,
    ...(extent && { extent })
  })
}

/**
 * @param {string} url
 * @param {Record<string, string>} params - WMS request parameters
 * @param {MapRequestTransform} [transformRequest]
 * @returns {TileWMS}
 */
export function createWMSTileSource(url, params, transformRequest) {
  const tileGrid = createTileGrid()

  return new TileWMS({
    url,
    params,
    projection: CRS,
    tileGrid,
    tileLoadFunction: transformRequest
      ? createTileLoadFunction(transformRequest)
      : undefined
  })
}

// `extent` has no discovery protocol to fetch it from for a bare XYZ template — unlike the
// other map style types, only the consumer configuring this particular tile service can supply
// it, via `mapStyle.extent` ([minX, minY, maxX, maxY] in EPSG:27700). Omitted → no extent, same
// as before: OL requests tiles for the whole tile grid regardless of real coverage.
/**
 * @param {string} url - an XYZ URL template with {z}, {x} and {y} placeholders
 * @param {MapRequestTransform} [transformRequest]
 * @param {Extent} [extent]
 * @returns {XYZ}
 */
export function createTileSource(url, transformRequest, extent) {
  const tileGrid = createTileGrid(extent)

  /** @param {TileCoord} tileCoord */
  const tileUrlFunction = ([z, x, y]) =>
    url
      .replace('{z}', String(z))
      .replace('{x}', String(x))
      .replace('{y}', String(y))

  return new XYZ({
    projection: CRS,
    tileGrid,
    tileUrlFunction,
    tileLoadFunction: transformRequest
      ? createTileLoadFunction(transformRequest)
      : undefined
  })
}

/**
 * @param {MapStyleConfig} mapStyle
 * @param {MapRequestTransform} [transformRequest]
 */
export async function createMapStyleLayer(mapStyle, transformRequest) {
  if (mapStyle.type && !SUPPORTED_MAP_STYLE_TYPES.has(mapStyle.type)) {
    throw new Error(`Unsupported map style type: '${mapStyle.type}'`)
  }

  if (mapStyle.type === 'wms') {
    const source = createWMSTileSource(
      mapStyle.url,
      mapStyle.params || {},
      transformRequest
    )
    return { layer: new TileLayer({ source }), source }
  }

  if (mapStyle.type === 'raster') {
    const source = createTileSource(
      mapStyle.url,
      transformRequest,
      mapStyle.extent
    )
    return { layer: new TileLayer({ source }), source }
  }

  if (mapStyle.type === 'ogc-vt') {
    return createOGCVectorTileLayer(mapStyle.url, transformRequest, mapStyle)
  }

  return createVectorTileLayer(mapStyle.url, transformRequest, mapStyle)
}

// Insert extension before any query string to match Mapbox GL sprite convention
/**
 * @param {string} spriteBase
 * @param {MapRequestTransform} [transformRequest]
 * @returns {{ jsonUrl: string, pngUrl: string, fetch: () => Promise<unknown> }}
 */
function resolveSprite(spriteBase, transformRequest) {
  const queryIdx = spriteBase.indexOf('?')
  const [spritePath, spriteQuery] =
    queryIdx >= 0
      ? [spriteBase.slice(0, queryIdx), spriteBase.slice(queryIdx)]
      : [spriteBase, '']
  const jsonUrl = `${spritePath}.json${spriteQuery}`
  const pngUrl = `${spritePath}.png${spriteQuery}`
  return {
    jsonUrl,
    pngUrl,
    fetch: () =>
      fetchWithTransform(jsonUrl, 'SpriteJSON', transformRequest).then((r) =>
        r.json()
      )
  }
}

// The OS VTS styles are designed to work with the limited ArcGIS/ESRI SDK, which does not support
// icon-color for sprite tinting. OS works around this by setting icon-color alpha to 0 (a no-op
// in the ESRI renderer) so the sprite renders as-is. ol-mapbox-style interprets the colour
// literally though, making icons invisible. Fix by setting alpha to 1 (opaque tint).
/** @param {MapboxStyleJson} styleJson */
function fixIconOpacity(styleJson) {
  styleJson.layers.forEach((styleLayer) => {
    if (styleLayer.paint?.['icon-color']) {
      styleLayer.paint['icon-color'] = styleLayer.paint['icon-color'].replace(
        ',0)',
        ',1)'
      )
    }
  })
}

/**
 * @param {string} url - the Mapbox GL style URL
 * @param {MapRequestTransform} [transformRequest]
 * @param {{ renderMode?: 'hybrid' | 'vector' }} [options]
 */
export async function createVectorTileLayer(
  url,
  transformRequest,
  { renderMode } = {}
) {
  /** @type {MapboxStyleJson} */
  const styleJson = await fetchWithTransform(
    url,
    'Style',
    transformRequest
  ).then((r) => r.json())

  const sourceId = Object.keys(styleJson.sources)[0]
  const capabilitiesUrl = styleJson.sources[sourceId].url
  /** @type {VectorTileServiceJson} */
  const serviceJson = await fetchWithTransform(
    capabilitiesUrl,
    'Source',
    transformRequest
  ).then((r) => r.json())

  const extent = [
    serviceJson.fullExtent.xmin,
    serviceJson.fullExtent.ymin,
    serviceJson.fullExtent.xmax,
    serviceJson.fullExtent.ymax
  ]
  const origin = [serviceJson.tileInfo.origin.x, serviceJson.tileInfo.origin.y]
  const resolutions = serviceJson.tileInfo.lods
    .map((l) => l.resolution)
    .slice(0, 16)
  const tileSize = serviceJson.tileInfo.rows
  const tileUrl = serviceJson.tiles[0]

  const sprite = resolveSprite(styleJson.sprite, transformRequest)
  const spritesJson = await sprite.fetch()

  fixIconOpacity(styleJson)

  const tileGrid = new TileGrid({ extent, origin, resolutions, tileSize })

  // Tile URL from capabilities already includes the API key — no custom tileLoadFunction needed
  const source = new VectorTileSource({
    format: new MVT(),
    url: tileUrl,
    projection: CRS,
    tileGrid
  })
  const layer = new VectorTileLayer({
    source,
    declutter: true,
    ...(renderMode && { renderMode })
  })
  // Tagged rather than left to `instanceof VectorTileLayer` — a UMD consumer loads this
  // provider and other plugins as independently-bundled scripts, each with its own copy
  // of ol, so a class reference from one bundle never matches an instance from another.
  layer.set('layerType', 'vectorTile')

  stylefunction(
    layer,
    styleJson,
    sourceId,
    resolutions,
    spritesJson,
    sprite.pngUrl
  )

  return { layer, source }
}

/**
 * @param {string} url - the Mapbox GL style URL
 * @param {MapRequestTransform} [transformRequest]
 * @param {{ renderMode?: 'hybrid' | 'vector' }} [options]
 */
export async function createOGCVectorTileLayer(
  url,
  transformRequest,
  { renderMode } = {}
) {
  /** @type {MapboxStyleJson} */
  const styleJson = await fetchWithTransform(
    url,
    'Style',
    transformRequest
  ).then((r) => r.json())

  const sourceId = Object.keys(styleJson.sources)[0]
  const tilesUrl = styleJson.sources[sourceId].url

  // Fetch tileset descriptor to get the tile matrix set URL (includes API key), in parallel with sprites
  const sprite = resolveSprite(styleJson.sprite, transformRequest)
  /** @type {{ links?: OgcLink[] }} */
  const tilesetJson = await fetchWithTransform(
    tilesUrl,
    'Source',
    transformRequest
  ).then((r) => r.json())
  // The code assumes the tileset links its tiling scheme; if it does not, reading `href` throws
  const tmsLink = /** @type {OgcLink} */ (
    tilesetJson.links?.find(
      (l) => l.rel === 'http://www.opengis.net/def/rel/ogc/1.0/tiling-scheme'
    )
  )
  /** @type {[TileMatrixSetJson, unknown]} */
  const [tmsJson, spritesJson] = await Promise.all([
    fetchWithTransform(tmsLink.href, 'Source', transformRequest).then((r) =>
      r.json()
    ),
    sprite.fetch()
  ])

  const resolutions = tmsJson.tileMatrices.map((m) => m.cellSize)
  const origin = tmsJson.tileMatrices[0].pointOfOrigin
  /** @type {Size} */
  const tileSize = [
    tmsJson.tileMatrices[0].tileHeight,
    tmsJson.tileMatrices[0].tileWidth
  ]

  // OS NGD returns tiles as 'application/octet-stream' rather than the standard MVT media type
  const format = new MVT()
  format.supportedMediaTypes.push('application/octet-stream')

  const tileGrid = new TileGrid({ resolutions, origin, tileSize })
  // OGCVectorTile takes its tile grid from the tile matrix set and ignores a `tileGrid` option
  /** @type {OGCVectorTileOptions & { tileGrid: TileGrid }} */
  const sourceOptions = { url: tilesUrl, format, tileGrid, projection: CRS }
  const source = new OGCVectorTile(sourceOptions)
  const layer = new VectorTileLayer({
    source,
    declutter: true,
    ...(renderMode && { renderMode })
  })
  layer.set('layerType', 'vectorTile')

  stylefunction(
    layer,
    styleJson,
    sourceId,
    resolutions,
    spritesJson,
    sprite.pngUrl
  )

  return { layer, source }
}
