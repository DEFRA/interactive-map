import { useEffect } from 'react'
import { EVENTS } from '../../../src/config/events.js'
import { createSketchViewModel } from './sketchViewModel.js'
import { attachEvents } from './events.js'

/** @import { DrawEsInitProps } from './types.js' */
/** @import { AttachEventsOptions } from './events.js' */

/**
 * Creates the sketch view model and layers once the map is ready, and attaches the plugin's event
 * handlers. Renders nothing.
 *
 * @param {DrawEsInitProps} props
 */
export const DrawInit = ({
  appState,
  mapState,
  pluginConfig,
  pluginState,
  services,
  mapProvider,
  buttonConfig
}) => {
  const { eventBus } = services
  const { mapColorScheme } = mapState.mapStyle || {}

  // Check if plugin should be active
  const isActive = mapState.isMapReady

  // Initialize sketch components once
  useEffect(() => {
    if (!isActive || mapProvider.sketchViewModel) {
      return
    }

    const { sketchViewModel, sketchLayer, emptySketchLayer } =
      createSketchViewModel({
        pluginState,
        mapProvider,
        eventBus
      })

    mapProvider.sketchViewModel = sketchViewModel
    mapProvider.sketchLayer = sketchLayer
    mapProvider.emptySketchLayer = emptySketchLayer
    eventBus.emit('draw:ready')

    return () => {
      mapProvider.sketchViewModel = null
      mapProvider.sketchLayer = null
      mapProvider.emptySketchLayer = null
    }
  }, [mapState.isMapReady])

  // Attach/detach events
  useEffect(() => {
    if (!isActive || !mapProvider.sketchViewModel) {
      return
    }

    // Casts: the sketch objects are created together, so the provider has them all here, and
    // attachEvents only returns null when there is no sketch view model
    const cleanup = /** @type {() => void} */ (
      attachEvents(
        /** @type {AttachEventsOptions} */ ({
          pluginState,
          mapProvider,
          events: EVENTS,
          eventBus,
          buttonConfig,
          mapColorScheme
        })
      )
    )

    return () => {
      cleanup()
    }
  }, [isActive, mapColorScheme, pluginState])
}
