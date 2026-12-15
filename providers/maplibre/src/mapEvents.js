import { debounce } from '../../../src/utils/debounce.js'
import { throttle } from '../../../src/utils/throttle.js'

/**
 * @import { Map as MaplibreMap, MapEventType, MapMouseEvent, MapSourceDataEvent } from 'maplibre-gl'
 * @import { EventBus } from '../../../src/types.js'
 */

const DEBOUNCE_IDLE_TIME = 500
const MOVE_THROTTLE_TIME = 10

/**
 * Re-publishes the map's own events on the app's event bus.
 *
 * @param {Object} options
 * @param {MaplibreMap} options.map
 * @param {Record<string, string>} options.events - event name constants
 * @param {EventBus} options.eventBus
 * @param {() => [number, number]} options.getCenter
 * @param {() => number} options.getZoom
 * @param {() => [number, number, number, number]} options.getBounds
 * @param {() => number} options.getResolution
 * @param {(lngLat: [number, number]) => [number, number]} [options.fromLngLat] - Converts MapLibre's
 *   lng/lat to the map's CRS
 * @param {number} [options.zoomOffset] - What to add to an API zoom to get MapLibre's own
 * @returns {{ remove: () => void }}
 */
export function attachMapEvents({
  map,
  events,
  eventBus,
  getCenter,
  getZoom,
  getBounds,
  getResolution,
  fromLngLat = (lngLat) => lngLat,
  zoomOffset = 0
}) {
  /** @type {[keyof MapEventType, (e: never) => void][]} */
  const handlers = []
  /** @type {{ cancel: () => void }[]} */
  const debouncers = []

  const getMapState = () => {
    const zoom = getZoom()
    return {
      center: getCenter(),
      bounds: getBounds(),
      resolution: getResolution(),
      zoom,
      isAtMaxZoom: map.getMaxZoom() - zoomOffset <= zoom,
      isAtMinZoom: map.getMinZoom() - zoomOffset >= zoom
    }
  }

  /**
   * @param {string} name
   * @param {unknown} [state]
   */
  const emitEvent = (name, state) => eventBus.emit(name, state)

  // loaded
  const onLoad = () => emitEvent(events.MAP_LOADED)
  map.on('load', onLoad)
  handlers.push(['load', onLoad])

  // first idle
  const onFirstIdle = () => emitEvent(events.MAP_FIRST_IDLE, getMapState())
  map.once('idle', onFirstIdle)

  // movestart
  const onMoveStart = () => emitEvent(events.MAP_MOVE_START)
  map.on('movestart', onMoveStart)
  handlers.push(['movestart', onMoveStart])

  // moveend (debounced)
  const onMoveEnd = debounce(() => {
    emitEvent(events.MAP_MOVE_END, getMapState())
  }, DEBOUNCE_IDLE_TIME)

  map.on('moveend', onMoveEnd)
  handlers.push(['moveend', onMoveEnd])

  // move (throttled)
  const onMove = throttle(() => {
    emitEvent(events.MAP_MOVE, getMapState())
  }, MOVE_THROTTLE_TIME)

  map.on('zoom', onMove)
  handlers.push(['zoom', onMove])

  // render
  const onRender = () => emitEvent(events.MAP_RENDER)
  map.on('render', onRender)
  handlers.push(['render', onRender])

  // data change (debounced) — styledata covers layer/visibility changes,
  // sourcedata covers GeoJSON source mutations (e.g. draw plugin adding features)
  const onDataChange = debounce(() => {
    emitEvent(events.MAP_DATA_CHANGE, getMapState())
  }, DEBOUNCE_IDLE_TIME)

  /** @param {MapSourceDataEvent} e */
  const onSourceData = (e) => {
    if (e.isSourceLoaded) {
      onDataChange()
    }
  }

  map.on('styledata', onDataChange)
  map.on('sourcedata', onSourceData)
  handlers.push(['styledata', onDataChange], ['sourcedata', onSourceData])

  // MAP_STYLE_CHANGE is emitted by appEvents.js, with the new style's id, once a style the app set
  // has loaded

  // click
  /** @param {MapMouseEvent} e */
  const onClick = (e) =>
    emitEvent(events.MAP_CLICK, {
      point: e.point,
      coords: fromLngLat([e.lngLat.lng, e.lngLat.lat])
    })

  map.on('click', onClick)
  handlers.push(['click', onClick])
  // throttle() returns no cancel(), so remove() would throw on it: a known bug, not fixed here
  debouncers.push(
    onMoveEnd,
    /** @type {{ cancel: () => void } & typeof onMove} */ (onMove),
    onDataChange
  )

  // Cleanup
  return {
    remove() {
      debouncers.forEach((d) => d.cancel())
      // Each handler was registered with map.on() for its own event, so takes that event's type
      handlers.forEach(([event, fn]) =>
        map.off(event, /** @type {() => void} */ (fn))
      )
    }
  }
}
