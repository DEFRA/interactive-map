import { watch, when, once } from '@arcgis/core/core/reactiveUtils.js'
import { debounce } from '../../../src/utils/debounce.js'
import { throttle } from '../../../src/utils/throttle.js'

/**
 * @import EsriMap from '@arcgis/core/Map.js'
 * @import MapView from '@arcgis/core/views/MapView.js'
 * @import VectorTileLayer from '@arcgis/core/layers/VectorTileLayer.js'
 * @import { ResourceHandle } from '@arcgis/core/core/Handles.js'
 * @import { EventBus } from '../../../src/types.js'
 * @import EsriProvider from './esriProvider.js'
 * @import { EventHandles } from './esriProvider.js'
 */

/**
 * The options of `attachMapEvents()`.
 *
 * @typedef {Object} AttachMapEventsOptions
 * @property {EsriProvider & { crs?: string, sketchViewModel?: { state: string } }} mapProvider - The provider.
 *   A plugin can set `sketchViewModel` while it draws or edits.
 * @property {EsriMap} [map]
 * @property {MapView} view
 * @property {VectorTileLayer} baseTileLayer
 * @property {Record<string, string>} events
 * @property {EventBus} eventBus
 * @property {() => number} getZoom
 * @property {() => [number, number]} getCenter
 * @property {() => [number, number, number, number]} getBounds
 * @property {() => number} getResolution
 */

const DEBOUNCE_IDLE_TIME = 500
const MOVE_THROTTLE_TIME = 10
const ZOOM_TOLERANCE = 0.01

/**
 * Emits the map events on the event bus.
 *
 * @param {AttachMapEventsOptions} options
 * @returns {EventHandles}
 */
export function attachMapEvents({
  mapProvider,
  view,
  baseTileLayer,
  events,
  eventBus,
  getZoom,
  getCenter,
  getBounds,
  getResolution
}) {
  let destroyed = false
  /** @type {ResourceHandle[]} */
  const handlers = []
  /** @type {Array<{ cancel: () => void }>} */
  const debouncers = []

  const getMapState = () => {
    if (destroyed || !view || view.destroyed || !view.extent) {
      return null
    }

    const { maxZoom, minZoom } = view.constraints

    return {
      center: getCenter(),
      bounds: getBounds(),
      resolution: getResolution(),
      zoom: getZoom(),
      isAtMaxZoom: view.zoom + ZOOM_TOLERANCE >= maxZoom,
      isAtMinZoom: view.zoom - ZOOM_TOLERANCE <= minZoom
    }
  }

  /** @param {string} name */
  const emit = (name) => {
    const state = getMapState()
    if (state) {
      eventBus.emit(name, state)
    }
  }

  // loaded
  when(
    () => baseTileLayer.loaded && view.resolution > 0,
    () => emit(events.MAP_LOADED)
  )

  // ready
  once(() => view.ready).then(() => {
    if (!destroyed) {
      mapProvider.setBaseMapReady(true)
      eventBus.emit(events.MAP_READY, {
        map: mapProvider.map,
        view: mapProvider.view,
        mapStyleId: mapProvider.mapStyleId,
        mapSize: mapProvider.mapSize,
        crs: mapProvider.crs
      })
    }
  })

  // first idle
  once(() => view.stationary).then(() => emit(events.MAP_FIRST_IDLE))

  // movestart + moveend
  const emitMoveEnd = debounce(
    () => emit(events.MAP_MOVE_END),
    DEBOUNCE_IDLE_TIME
  )
  debouncers.push(emitMoveEnd)

  handlers.push(
    watch(
      () => [view.interacting, view.animation],
      ([interacting, animation]) => {
        if (interacting || animation) {
          eventBus.emit(events.MAP_MOVE_START)
        }
        if (!interacting && !animation) {
          emitMoveEnd()
        }
      }
    )
  )

  // move
  const emitMove = throttle(() => emit(events.MAP_MOVE), MOVE_THROTTLE_TIME)
  // throttle() returns no cancel(), so remove() throws when it reaches this entry
  debouncers.push(
    /** @type {typeof emitMove & { cancel: () => void }} */ (emitMove)
  )

  handlers.push(watch(() => view.zoom, emitMove))

  // render
  handlers.push(
    watch(
      () => view.extent,
      () => eventBus.emit(events.MAP_RENDER),
      { initial: false }
    )
  )

  // datachange
  const emitDataChange = debounce(
    () => emit(events.MAP_DATA_CHANGE),
    DEBOUNCE_IDLE_TIME
  )
  debouncers.push(emitDataChange)

  handlers.push(
    watch(
      () => view.updating,
      (updating) => !updating && emitDataChange()
    )
  )

  // Click
  // handlers.push(view.on('click', e => {
  //   const mapPoint = e.mapPoint
  //   const screenPoint = { x: e.x, y: e.y }
  //   eventBus.emit(events.MAP_CLICK, { point: screenPoint, coords: [mapPoint.x, mapPoint.y] })
  // }))

  // Using pointer-up instead of click/immediate-click — significantly more responsive as it
  // bypasses ArcGIS's internal hit-testing pipeline. Track pointer-down position to suppress
  // pointer-up after a drag/pan. Also suppress when SketchViewModel is active so draw/edit
  // vertex clicks don't leak through to the map click handler.
  const DRAG_TOLERANCE = 6
  /** @type {number | null} */
  let pointerDownX = null
  /** @type {number | null} */
  let pointerDownY = null

  handlers.push(
    view.on('pointer-down', (e) => {
      pointerDownX = e.x
      pointerDownY = e.y
    })
  )

  handlers.push(
    view.on('pointer-up', (e) => {
      if (e.button !== 0) {
        return
      }
      // Before any pointer-down the positions are null, which subtract as 0
      if (
        Math.hypot(
          e.x - /** @type {number} */ (pointerDownX),
          e.y - /** @type {number} */ (pointerDownY)
        ) > DRAG_TOLERANCE
      ) {
        return
      }
      if (mapProvider.sketchViewModel?.state === 'active') {
        return
      }
      const screenPoint = { x: e.x, y: e.y }
      const mapPoint = view.toMap(screenPoint)
      if (!mapPoint) {
        return
      }
      eventBus.emit(events.MAP_CLICK, {
        point: screenPoint,
        coords: [mapPoint.x, mapPoint.y]
      })
    })
  )

  // Cleanup
  return {
    remove() {
      destroyed = true
      debouncers.forEach((d) => d.cancel())
      handlers.forEach((h) => h.remove())
    }
  }
}
