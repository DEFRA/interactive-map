import { useEffect, useRef } from 'react'
import { useConfig } from '../../store/configContext'
import { useApp } from '../../store/appContext'
import { useMap } from '../../store/mapContext'
import { useMapStateSync } from '../../hooks/useMapStateSync'
import { useUserMoveTracking } from '../../hooks/useUserMoveTracking'
import { useResetViewTarget } from '../../hooks/useResetViewTarget'
import { useMapURLSync } from '../../hooks/useMapURLSync'
import { useMapAnnouncements } from '../../hooks/useMapAnnouncements'
import { useMapProviderOverrides } from '../../hooks/useMapProviderOverrides'
import { useVisibleGeometry } from '../../hooks/useVisibleGeometry'
import { getInitialMapState } from '../../../utils/mapStateSync'
import { logger } from '../../../services/logger.js'
import { scaleFactor } from '../../../config/appConfig'
import { scalePoints } from '../../../utils/scalePoints.js'

/**
 * @import { RefObject } from 'react'
 * @import { Sides } from '../../../types.js'
 */

/**
 * @typedef {Object} MapControllerProps
 * @property {RefObject<HTMLDivElement | null>} mapContainerRef - the element the map is drawn in
 */

// sonarjs/disable-next-line function-name
/** @param {MapControllerProps} props */
export const MapController = ({ mapContainerRef }) => {
  const config = useConfig()
  const { id, mapProvider } = config
  const { safeZoneInset, breakpoint, isLayoutReady, syncMapPadding } = useApp()
  const { isMapReady, mapStyle, mapSize, center, zoom, bounds } = useMap()

  const isMapInitialized = useRef(false)

  // Determine initial map state based on URL, bounds, or center/zoom
  /** @type {{ center?: [number, number], zoom?: number, bounds?: [number, number, number, number] }} */
  // getInitialMapState types center and zoom as set, but they come from the config, where they are optional
  const initialState = getInitialMapState(
    /** @type {Parameters<typeof getInitialMapState>[0]} */ ({
      id,
      center,
      zoom,
      bounds,
      urlPosition: config.urlPosition
    })
  )

  // Initialize map provider when props are available
  useEffect(() => {
    if (
      !safeZoneInset ||
      !isLayoutReady ||
      !mapStyle ||
      !mapSize ||
      isMapInitialized.current
    ) {
      return undefined
    }

    requestAnimationFrame(() => {
      mapProvider
        .initMap({
          ...config,
          pixelRatio: window.devicePixelRatio * scaleFactor[mapSize],
          container: mapContainerRef.current,
          padding: safeZoneInset,
          center: initialState.center,
          zoom: initialState.zoom,
          bounds: initialState.bounds,
          mapStyle,
          mapSize
        })
        .catch((error) => logger.error('failed to initialise the map', error))
    })

    isMapInitialized.current = true

    return () => {
      // remove event listeners
    }
  }, [safeZoneInset, isLayoutReady, mapStyle, mapSize])

  // Sync React state, handle URL persistence and announce to screen reader
  useMapStateSync()
  useUserMoveTracking()
  useResetViewTarget()
  useMapURLSync()
  useMapAnnouncements()

  // Override mapProvider functions
  useMapProviderOverrides()

  // Pan/zoom to keep visibleGeometry visible when panels open
  useVisibleGeometry()

  // Update padding when breakpoint or mapSize change
  useEffect(() => {
    if (!isMapReady || !syncMapPadding) {
      return
    }
    // The map is only ready once initMap has run, which needs safeZoneInset
    mapProvider.setPadding(
      scalePoints(/** @type {Sides} */ (safeZoneInset), scaleFactor[mapSize])
    )
  }, [isMapReady, mapSize, breakpoint, safeZoneInset])

  return null
}
