import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { useConfig } from '../store/configContext.js'
import { useMap } from '../store/mapContext.js'
import { useService } from '../store/serviceContext.js'
import { scaleFactor } from '../../config/appConfig.js'
import { EVENTS as events } from '../../config/events.js'

/**
 * @import { RefObject } from 'react'
 * @import { EventBus, MapProvider, MapStateValues, MarkerConfig, MarkerItem, MarkersState } from '../../types.js'
 */

/**
 * Returns the ref callback for a marker's element. The callback stores the element, and returns a function
 * that stops repositioning it.
 *
 * @typedef {(id: string) => (el: HTMLElement | SVGSVGElement | null) => (() => void) | undefined} MarkerRef
 */

/**
 * Projects geographic coordinates to screen pixel position, scaled for the
 * current map size. Anchor alignment is handled in CSS by the Markers component.
 *
 * @param {[number, number]} coords - [lng, lat] geographic coordinates
 * @param {MapProvider | null} mapProvider - Map provider instance with `mapToScreen` method
 * @param {MapStateValues['mapSize']} mapSize - Current map size key (e.g. 'small', 'medium', 'large')
 * @param {boolean} isMapReady - Whether the map has finished initialising
 * @returns {{ x: number, y: number }} Screen position in pixels
 */
export const projectCoords = (coords, mapProvider, mapSize, isMapReady) => {
  if (!mapProvider || !isMapReady) {
    return { x: 0, y: 0 }
  }
  const { x, y } = mapProvider.mapToScreen(coords)
  return {
    x: x * scaleFactor[mapSize],
    y: y * scaleFactor[mapSize]
  }
}

/**
 * Reprojects and repositions all marker DOM elements to their current screen
 * coordinates. Called on map render and resize events.
 *
 * @param {MarkerItem[]} items - Marker state items from the store
 * @param {Map<string, HTMLElement>} markerRefs - Map of marker id to DOM element
 * @param {MapProvider} mapProvider - Map provider instance
 * @param {MapStateValues['mapSize']} mapSize - Current map size key
 * @param {boolean} isMapReady - Whether the map has finished initialising
 */
const updateMarkerPositions = (
  items,
  markerRefs,
  mapProvider,
  mapSize,
  isMapReady
) => {
  items.forEach((marker) => {
    const ref = markerRefs.get(marker.id)
    if (!ref || !marker.coords) {
      return
    }

    const { x, y } = projectCoords(
      marker.coords,
      mapProvider,
      mapSize,
      isMapReady
    )
    ref.style.transform = `translate(${x}px, ${y}px)`
    ref.style.display = 'block'
  })
}

/**
 * Registers event bus listeners for adding, updating and removing markers via
 * APP_ADD_MARKER, APP_UPDATE_MARKER and APP_REMOVE_MARKER events.
 *
 * @param {EventBus} eventBus - Application event bus
 * @param {RefObject<Required<MarkersState>>} markersRef - Ref to the markers API object with `add`, `update`
 *   and `remove` methods
 */
const useMarkerEventListeners = (eventBus, markersRef) => {
  useEffect(() => {
    /** @param {Partial<MarkerConfig>} [payload] */
    const handleAddMarker = (payload = {}) => {
      if (!payload?.id || !payload?.coords) {
        return
      }
      const { id, coords, options } = payload
      markersRef.current.add(id, coords, options)
    }
    eventBus.on(events.APP_ADD_MARKER, handleAddMarker)

    /** @param {Partial<MarkerConfig>} [payload] */
    const handleUpdateMarker = (payload = {}) => {
      if (!payload?.id) {
        return
      }
      const { id, options } = payload
      markersRef.current.update(id, options)
    }
    eventBus.on(events.APP_UPDATE_MARKER, handleUpdateMarker)

    /** @param {string} [id] */
    const handleRemoveMarker = (id) => {
      if (!id) {
        return
      }
      markersRef.current.remove(id)
    }
    eventBus.on(events.APP_REMOVE_MARKER, handleRemoveMarker)

    return () => {
      eventBus.off(events.APP_ADD_MARKER, handleAddMarker)
      eventBus.off(events.APP_UPDATE_MARKER, handleUpdateMarker)
      eventBus.off(events.APP_REMOVE_MARKER, handleRemoveMarker)
    }
  }, [])
}

/**
 * Hook that provides the markers API and ref callback for positioning marker
 * elements on the map. Attaches `add`, `update`, `remove`, and `getMarker` methods
 * to the markers store object and keeps marker positions in sync with map render and
 * resize events.
 *
 * @returns {{ markers: MarkersState, markerRef: MarkerRef }}
 */
export const useMarkers = () => {
  const { mapProvider } = useConfig()
  const { eventBus } = useService()
  const { markers, dispatch, mapSize, isMapReady } = useMap()
  const markerRefs = useRef(/** @type {Map<string, HTMLElement>} */ (new Map()))
  const markersRef = useRef(markers)

  // Attach add, remove, and getMarker methods to the markers store object.
  // useLayoutEffect ensures these are assigned before paint so rapid clicks can't
  // arrive between a render (new markers object) and the async useEffect assignment.
  useLayoutEffect(() => {
    if (!mapProvider) {
      return
    }

    markersRef.current = markers
    markers.markerRefs = markerRefs.current

    markers.add = (id, coords, options) => {
      const { x, y } = projectCoords(coords, mapProvider, mapSize, isMapReady)
      dispatch({
        type: 'UPSERT_LOCATION_MARKER',
        payload: { id, coords, ...options, x, y, isVisible: true }
      })
    }

    markers.update = (id, options = {}) => {
      const existing = markers.items.find((m) => m.id === id)
      if (!existing) {
        return
      }
      const { coords, ...rest } = options
      const resolvedCoords = coords ?? existing.coords
      const { x, y } = projectCoords(
        resolvedCoords,
        mapProvider,
        mapSize,
        isMapReady
      )
      dispatch({
        type: 'UPSERT_LOCATION_MARKER',
        payload: { id, coords: resolvedCoords, ...rest, x, y }
      })
    }

    markers.remove = (id) => {
      dispatch({ type: 'REMOVE_LOCATION_MARKER', payload: id })
    }

    markers.getMarker = (id) => {
      return markers.items.find((marker) => marker.id === id)
    }
  }, [mapProvider, markers, dispatch, mapSize])

  // Ref callback: stores marker DOM refs and subscribes to MAP_RENDER for repositioning
  /** @type {MarkerRef} */
  const markerRef = useCallback(
    (id) => (el) => {
      if (!el) {
        markerRefs.current.delete(id)
        return undefined
      }
      // A symbol marker's element is an <svg>. The map is typed for HTML elements, but only their style and
      // position are used, which SVG elements have too.
      markerRefs.current.set(id, /** @type {HTMLElement} */ (el))

      const updateMarkers = () => {
        if (!isMapReady || !mapProvider) {
          return
        }
        updateMarkerPositions(
          markers.items,
          markerRefs.current,
          mapProvider,
          mapSize,
          isMapReady
        )
      }
      eventBus.on(events.MAP_RENDER, updateMarkers)

      return () => {
        eventBus.off(events.MAP_RENDER, updateMarkers)
      }
    },
    [markers, mapProvider, isMapReady, mapSize]
  )

  // Reproject all markers when the map size changes
  useEffect(() => {
    if (!isMapReady || !mapProvider) {
      return
    }

    updateMarkerPositions(
      markers.items,
      markerRefs.current,
      mapProvider,
      mapSize,
      isMapReady
    )
  }, [mapSize, markers.items, mapProvider, isMapReady])

  // The methods are attached in the layout effect above, before any marker event can arrive
  useMarkerEventListeners(
    eventBus,
    /** @type {RefObject<Required<MarkersState>>} */ (markersRef)
  )

  return { markers, markerRef }
}
