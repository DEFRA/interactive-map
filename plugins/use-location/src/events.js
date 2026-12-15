import { errorMessages } from './defaults.js'

/**
 * @import { AppState, MapProvider } from '../../../src/types.js'
 * @import { UseLocationButton } from './types.js'
 */
/** @import { UseLocationPluginState } from './types.js' */

/**
 * Sets the location button's click handler, which centres the map on the user's location or opens
 * the error panel when the location can't be found.
 *
 * @param {Object} options
 * @param {AppState} options.appState
 * @param {UseLocationPluginState} options.pluginState
 * @param {MapProvider} options.mapProvider
 * @param {UseLocationButton} options.useLocationButton - the button's registered config, which is changed
 * @returns {{ startTracking: () => void, stopTracking: () => void }} helpers for live tracking (unused)
 */

export function attachEvents({
  appState,
  pluginState,
  mapProvider,
  useLocationButton
}) {
  const { dispatch: appDispatch, buttonRefs } = appState
  const { dispatch: pluginDispatch } = pluginState

  // ---- Friendly error translation --------------------------------
  /**
   * @param {GeolocationPositionError | null} err
   * @returns {string}
   */
  const getFriendlyError = (err) => {
    if (!err || typeof err.code !== 'number') {
      return errorMessages.FALLBACK
    }

    return errorMessages[err.code] || errorMessages.FALLBACK
  }

  // ---- One-time "Use My Location" handler -------------------------
  useLocationButton.onClick = () => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords

        try {
          mapProvider.setView({
            center: [longitude, latitude],
            zoom: 12
          })
        } catch (e) {
          console.log('Map provider failed to pan:', e)
        }
      },
      (err) => {
        const message = getFriendlyError(err)
        const triggeringElement = buttonRefs.current[useLocationButton.id]
        pluginDispatch({ type: 'SET_ERROR_MESSAGE', payload: message })
        appDispatch({
          type: 'OPEN_PANEL',
          payload: { panelId: 'useLocation', props: { triggeringElement } }
        })
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 10000
      }
    )
  }

  // ---- OPTIONAL: Live tracking (ready but disabled) ----------------
  // Call this manually if you want tracking mode later.
  /** @type {number | null} */
  let watchId = null

  const startTracking = () => {
    if (!navigator.geolocation) {
      console.log('Geolocation is not supported.')
      return
    }

    watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords
        console.log('Tracking update:', latitude, longitude)

        try {
          // Cast: no map provider has a panTo method, so this throws and is caught below
          ;/** @type {MapProvider & { panTo: (options: { lat: number, lng: number, animate: boolean }) => void }} */
          (mapProvider).panTo({
            lat: latitude,
            lng: longitude,
            animate: false // smoother for continuous updates
          })
        } catch (e) {
          console.log('Map provider failed to pan:', e)
        }
      },
      (err) => {
        console.log('Tracking error:', getFriendlyError(err))
      },
      {
        enableHighAccuracy: true
      }
    )
  }

  const stopTracking = () => {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId)
      watchId = null
      console.log('Tracking stopped.')
    }
  }

  // Return helpers in case you want them in future
  return { startTracking, stopTracking }
}
