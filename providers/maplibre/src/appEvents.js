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
  // The listener waiting for the style being loaded. A style set before the last one has loaded
  // replaces it, so only the style that actually loads is announced, and only once.
  /** @type {(() => void) | null} */
  let pendingStyleLoad = null

  const cancelPendingStyleLoad = () => {
    if (pendingStyleLoad) {
      map.off('style.load', pendingStyleLoad)
      pendingStyleLoad = null
    }
  }

  /** @param {MapStyleConfig} mapStyle */
  const handleSetMapStyle = (mapStyle) => {
    cancelPendingStyleLoad()
    const onStyleLoad = () => {
      pendingStyleLoad = null
      eventBus.emit(events.MAP_STYLE_CHANGE, {
        mapStyleId: mapStyle.id
      })
    }
    pendingStyleLoad = onStyleLoad
    map.once('style.load', onStyleLoad)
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
      cancelPendingStyleLoad()
      eventBus.off(events.MAP_SET_STYLE, handleSetMapStyle)
      eventBus.off(events.MAP_SET_PIXEL_RATIO, handleSetPixelRatio)
      eventBus.off(events.MAP_SIZE_CHANGE, handleSizeChange)
    }
  }
}
