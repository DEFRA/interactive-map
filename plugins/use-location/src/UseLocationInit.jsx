// src/plugins/useLocation/UseLocationInit.jsx
import { useEffect } from 'react'
import { attachEvents } from './events.js'

/** @import { UseLocationButton, UseLocationInitProps } from './types.js' */

/**
 * Attaches the location button's click handler once the map is ready.
 *
 * @param {UseLocationInitProps} props
 */
export function UseLocationInit ({ appConfig, appState, pluginState, mapState, mapProvider, buttonConfig }) {
  // The button comes from this plugin's manifest, so it has an id
  const useLocationButton = /** @type {UseLocationButton} */ (buttonConfig.useLocation)

  // Attach events when component mounts
  useEffect(() => {
    if (!mapState.isMapReady) {
      return
    }

    attachEvents({
      appState,
      pluginState,
      mapProvider,
      useLocationButton
    })

    return () => {
      useLocationButton.onClick = null
    }
  }, [mapState.isMapReady])

  return null
}
