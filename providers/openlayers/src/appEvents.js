import {
  createTileSource,
  createVectorTileLayer,
  createOGCVectorTileLayer,
  createMapStyleLayer
} from './utils/tileLayers.js'

/**
 * @import OlMap from 'ol/Map.js'
 * @import Source from 'ol/source/Source.js'
 * @import { EventBus, MapInitConfig, MapStyleConfig } from '../../../src/types.js'
 * @import { MapRequestTransform } from './utils/tileLayers.js'
 */

/**
 * @typedef {Object} AppEventsOptions
 * @property {{ mapSize: MapInitConfig['mapSize'], reapplyHighlights: () => void }} mapProvider
 * @property {MapRequestTransform} [transformRequest]
 * @property {Record<string, string>} events
 * @property {EventBus} eventBus
 * @property {OlMap} map
 * @property {(source: Source) => void} onBaseSourceChange - called with the source of a new map style
 */

export {
  createTileSource,
  createVectorTileLayer,
  createOGCVectorTileLayer,
  createMapStyleLayer
}

/**
 * Listens for the app events that change the map style, pixel ratio and map size.
 *
 * @param {AppEventsOptions} options
 * @returns {{ remove: () => void }}
 */
export function attachAppEvents({
  mapProvider,
  transformRequest,
  events,
  eventBus,
  map,
  onBaseSourceChange
}) {
  /** @param {MapStyleConfig} mapStyle */
  const handleSetMapStyle = async (mapStyle) => {
    const { layer, source } = await createMapStyleLayer(
      mapStyle,
      transformRequest
    )
    map.getLayers().setAt(0, layer)
    onBaseSourceChange(source)
    eventBus.emit(events.MAP_STYLE_CHANGE, { mapStyleId: mapStyle.id })
    // MAP_DATA_CHANGE is driven by the original source's tileloadend and won't fire
    // for the new source, so re-apply highlights directly on the new layer.
    mapProvider.reapplyHighlights()
  }

  /** @param {number} pixelRatio */
  const handleSetPixelRatio = (pixelRatio) => {
    map.setPixelRatio(pixelRatio)
  }

  /** @param {{ mapSize: MapInitConfig['mapSize'] }} payload */
  const handleSizeChange = ({ mapSize }) => {
    mapProvider.mapSize = mapSize
  }

  eventBus.on(events.MAP_SET_STYLE, handleSetMapStyle)
  eventBus.on(events.MAP_SET_PIXEL_RATIO, handleSetPixelRatio)
  eventBus.on(events.MAP_SIZE_CHANGE, handleSizeChange)

  return {
    remove() {
      eventBus.off(events.MAP_SET_STYLE, handleSetMapStyle)
      eventBus.off(events.MAP_SET_PIXEL_RATIO, handleSetPixelRatio)
      eventBus.off(events.MAP_SIZE_CHANGE, handleSizeChange)
    }
  }
}
