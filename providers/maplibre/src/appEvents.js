/**
 * @import { Map as MaplibreMap } from 'maplibre-gl'
 * @import { EventBus, MapInitConfig, MapStyleConfig } from '../../../src/types.js'
 */

/**
 * Subscribes the map to the app's style, pixel ratio and map size events.
 *
 * @param {Object} options
 * @param {{ mapSize?: MapInitConfig['mapSize'] }} options.mapProvider - the provider, to record the map size on
 * @param {MaplibreMap} options.map
 * @param {Record<string, string>} options.events - event name constants
 * @param {EventBus} options.eventBus
 * @returns {{ remove: () => void }}
 */
export function attachAppEvents ({
  mapProvider,
  map,
  events,
  eventBus
}) {
  /** @param {MapStyleConfig} mapStyle */
  const handleSetMapStyle = (mapStyle) => {
    map.once('style.load', () => {
      eventBus.emit(events.MAP_STYLE_CHANGE, {
        mapStyleId: mapStyle.id
      })
    })
    map.setStyle(mapStyle.url, { diff: false })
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
    remove () {
      eventBus.off(events.MAP_SET_STYLE, handleSetMapStyle)
      eventBus.off(events.MAP_SET_PIXEL_RATIO, handleSetPixelRatio)
      eventBus.off(events.MAP_SIZE_CHANGE, handleSizeChange)
    }
  }
}
