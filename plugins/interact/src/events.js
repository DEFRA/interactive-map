/**
 * @import { RefObject } from 'react'
 * @import { AppState, EventBus } from '../../../src/types.js'
 * @import { EVENTS } from '../../../src/config/events.js'
 * @import { ToggleSelectedFeaturesPayload } from './reducer.js'
 * @import { HandleInteraction, InteractButton, InteractionEvent, InteractMapState, InteractPluginState } from './types.js'
 */

/**
 * The payload of the `interact:selectFeature` and `interact:unselectFeature` events.
 *
 * @typedef {Omit<ToggleSelectedFeaturesPayload, 'addToExisting'>} FeatureEventArgs
 */

// Helper for feature toggling logic
/**
 * @param {InteractMapState} mapState
 * @param {() => InteractPluginState} getPluginState
 * @returns {(args: FeatureEventArgs, addToExisting: boolean) => void}
 */
const createFeatureHandler =
  (mapState, getPluginState) => (args, addToExisting) => {
    const pluginState = getPluginState()
    mapState.markers.remove('location')
    pluginState.dispatch({
      type: 'TOGGLE_SELECTED_FEATURES',
      payload: {
        multiSelect: pluginState.multiSelect,
        addToExisting,
        ...args
      }
    })
  }

// A modified Enter (Alt+Enter, Ctrl+Enter, etc.) is a different shortcut, not a
// select-at-target trigger — e.g. Alt+Enter is core's highlightLabelAtCenter.
/** @param {KeyboardEvent} event */
const isPlainEnter = (event) =>
  event.key === 'Enter' &&
  !event.altKey &&
  !event.ctrlKey &&
  !event.metaKey &&
  !event.shiftKey

/**
 * @param {RefObject<HTMLDivElement | null>} viewportRef
 * @param {() => void} onSelectAtTarget
 */
const createKeyboardHandlers = (viewportRef, onSelectAtTarget) => {
  let enterOnViewport = false
  /** @param {KeyboardEvent} event */
  const handleKeydown = (event) => {
    enterOnViewport =
      isPlainEnter(event) && viewportRef.current === event.target
  }
  /** @param {KeyboardEvent} event */
  const handleKeyup = (event) => {
    if (isPlainEnter(event) && enterOnViewport) {
      event.preventDefault()
      onSelectAtTarget()
    }
  }
  return { handleKeydown, handleKeyup }
}

/**
 * Attaches the map click, keyboard, select-feature event and Select button handlers.
 *
 * @param {Object} options
 * @param {() => AppState} options.getAppState
 * @param {InteractMapState} options.mapState
 * @param {() => InteractPluginState} options.getPluginState
 * @param {Record<string, InteractButton>} options.buttonConfig - the plugin's buttons; `selectAtTarget` is changed
 * @param {typeof EVENTS} options.events
 * @param {EventBus} options.eventBus
 * @param {HandleInteraction} options.handleInteraction
 * @param {RefObject<boolean>} options.clickReadyRef - whether map clicks are handled yet
 * @returns {() => void} removes the handlers
 */
export function attachEvents({
  getAppState,
  mapState,
  getPluginState,
  buttonConfig,
  events,
  eventBus,
  handleInteraction,
  clickReadyRef
}) {
  const { selectAtTarget } = buttonConfig

  const handleSelectAtTarget = () =>
    handleInteraction(mapState.crossHair.getDetail())
  /** @param {InteractionEvent} mapEvent */
  const handleMapClick = (mapEvent) => {
    if (clickReadyRef.current) {
      handleInteraction(mapEvent)
    }
  }

  const { handleKeydown, handleKeyup } = createKeyboardHandlers(
    getAppState().layoutRefs.viewportRef,
    handleSelectAtTarget
  )

  const toggleFeature = createFeatureHandler(mapState, getPluginState)
  /** @param {FeatureEventArgs} args */
  const handleSelect = (args) => toggleFeature(args, true)
  /** @param {FeatureEventArgs} args */
  const handleUnselect = (args) => toggleFeature(args, false)

  document.addEventListener('keydown', handleKeydown)
  document.addEventListener('keyup', handleKeyup)
  eventBus.on(events.MAP_CLICK, handleMapClick)
  eventBus.on('interact:selectFeature', handleSelect)
  eventBus.on('interact:unselectFeature', handleUnselect)
  selectAtTarget.onClick = handleSelectAtTarget
  // The crosshair's own "Click Target" (Voice Control) is wired separately, in
  // useAttachEvents.js — mapState.crossHair is dispatch-managed state that gets replaced by a
  // new object on almost every render, which a plain assignment made only once here (this
  // function only re-runs when pluginState.enabled/buttonConfig/eventBus change, not when
  // crossHair itself does) can't keep up with.

  return () => {
    selectAtTarget.onClick = null
    document.removeEventListener('keydown', handleKeydown)
    document.removeEventListener('keyup', handleKeyup)
    eventBus.off(events.MAP_CLICK, handleMapClick)
    eventBus.off('interact:selectFeature', handleSelect)
    eventBus.off('interact:unselectFeature', handleUnselect)
  }
}
