/**
 * @import VectorTileLayer from '@arcgis/core/layers/VectorTileLayer.js'
 * @import { EventBus, MapStyleConfig } from '../../../src/types.js'
 * @import { EventHandles } from './esriProvider.js'
 */

/**
 * Handles the app events the map responds to.
 *
 * @param {{ baseTileLayer: VectorTileLayer, events: Record<string, string>, eventBus: EventBus }} options
 * @returns {EventHandles}
 */
export function attachAppEvents ({
  baseTileLayer,
  events,
  eventBus
}) {
  /** @param {MapStyleConfig} mapStyle */
  const handleSetMapStyle = mapStyle => {
    baseTileLayer.loadStyle(mapStyle.url).then(() => {
      eventBus.emit(events.MAP_STYLE_CHANGE, {
        mapStyleId: mapStyle.id
      })
    })
  }

  eventBus.on(events.MAP_SET_STYLE, handleSetMapStyle)

  return {
    remove () {
      eventBus.off(events.MAP_SET_STYLE, handleSetMapStyle)
    }
  }
}
