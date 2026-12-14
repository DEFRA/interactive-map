import { getQueryParam } from '../utils/queryString.js'
import { isHybridFullscreen } from '../utils/getIsFullscreen.js'

/** @import InteractiveMap from './InteractiveMap.js' */

// -----------------------------------------------------------------------------
// Internal helpers
// -----------------------------------------------------------------------------

/**
 * Opens the map application for a given map instance.
 *
 * If the map instance was previously hidden, it restores the existing app.
 * Otherwise, it loads the app for the first time.
 *
 * @param {InteractiveMap} mapInstance
 *   The map instance whose application should be opened.
 */
function openMap(mapInstance) {
  if (mapInstance._isHidden) {
    mapInstance.showApp?.()
  } else {
    mapInstance.loadApp?.() // NOSONAR: not handled here; loadApp reports the failure and rethrows it
  }
}

/**
 * Closes the map application for a given map instance.
 *
 * Depending on the configuration, the map state is either preserved
 * by hiding the app or fully removed from the DOM.
 *
 * @param {InteractiveMap} mapInstance
 *   The map instance whose application should be closed.
 */
function closeMap(mapInstance) {
  if (mapInstance.config.preserveStateOnClose) {
    mapInstance.hideApp?.()
  } else {
    mapInstance.removeApp?.()
  }
}

/**
 * Syncs a single map instance against the current URL view parameter.
 *
 * @param {InteractiveMap} mapInstance
 * @param {string|null} viewId - The current `mv` query param value.
 * @private
 */
function syncMapInstance(mapInstance, viewId) {
  if (mapInstance.config.manageHistoryState === false) {
    return
  }

  mapInstance._isClosingViaBack = false

  const shouldBeOpen = mapInstance.id === viewId
  const isHybridVisible =
    mapInstance.config.behaviour === 'hybrid' &&
    !isHybridFullscreen(mapInstance.config)
  const isOpen = mapInstance.rootEl?.children.length

  if (shouldBeOpen && (!isOpen || mapInstance._isHidden)) {
    openMap(mapInstance)
    return
  }

  if (!shouldBeOpen && isOpen && !isHybridVisible) {
    closeMap(mapInstance)
  }
}

/**
 * Handles the `popstate` event triggered by browser back/forward navigation.
 *
 * - Determines which component should be open based on the `view` query parameter in the URL.
 * - Opens the component if it should be visible but is not currently rendered.
 * - Closes components that should not be visible in the current breakpoint or view.
 * - Preserves hybrid component visibility logic based on the current breakpoint.
 *
 * Note: The `isBack` flag in history.state is not used for navigation logic; it is used solely
 *       for back button UI rendering.
 *
 * @private
 * @returns {void}
 */
function handlePopstate() {
  components.forEach((mapInstance) => {
    const viewId = getQueryParam(mapInstance.config.mapViewQueryParam)
    syncMapInstance(mapInstance, viewId)
  })
}

// -----------------------------------------------------------------------------
// Internal state
// -----------------------------------------------------------------------------

/**
 * Map of registered components by ID.
 *
 * @type {Map<string, InteractiveMap>}
 */
const components = new Map()

/** Tracks whether the popstate listener has been initialized. */
let initialized = false

// -----------------------------------------------------------------------------
// Public
// -----------------------------------------------------------------------------

/**
 * Registers a component for handling history popstate events.
 *
 * If this is the first component registered, sets up a listener for
 * `window.popstate` to handle back/forward navigation.
 *
 * @param {InteractiveMap} component - Component to register: its id, config, root element and the
 *   methods that load, show, hide and remove the app.
 * @returns {void}
 */
function register(component) {
  if (!initialized) {
    globalThis.addEventListener('popstate', handlePopstate)
    initialized = true
  }

  components.set(component.id, component)
}

/**
 * Unregisters a previously registered component.
 *
 * @param {Pick<InteractiveMap, 'id'>} component - Component to unregister, by its unique ID.
 * @returns {void}
 */
function unregister(component) {
  components.delete(component.id)

  if (components.size === 0) {
    globalThis.removeEventListener('popstate', handlePopstate)
    initialized = false
  }
}

// -----------------------------------------------------------------------------
// Exports
// -----------------------------------------------------------------------------

export default {
  register,
  unregister
}
