import { getQueryParam } from '../utils/queryString.js'
import { isHybridFullscreen } from '../utils/getIsFullscreen.js'
import { updateDOMState } from './domStateManager.js'
import { EVENTS } from '../config/events.js'

/**
 * @import { ResolvedConfig } from '../types.js'
 * @import { BreakpointDetector } from '../utils/detectBreakpoint.js'
 * @import InteractiveMap from './InteractiveMap.js'
 */

// -----------------------------------------------------------------------------
// Public API
// -----------------------------------------------------------------------------

/**
 * Determines whether a component should be loaded based on configuration
 * and the current breakpoint.
 *
 * @param {ResolvedConfig} config - Component configuration: the view/component `id`, the `behaviour`
 *   mode ("buttonFirst", "mapOnly", "inline", "hybrid") and the `mapViewQueryParam`.
 * @returns {boolean} True if the component should be loaded.
 */
function shouldLoadComponent(config) {
  const { id, behaviour } = config
  const hasViewParam = getQueryParam(config.mapViewQueryParam) === id // NOSONAR: not always false; the types are string | null and string | undefined, so both sides can be the same string

  return (
    ['mapOnly', 'inline'].includes(behaviour) ||
    (behaviour === 'hybrid' && !isHybridFullscreen(config)) ||
    hasViewParam
  )
}

/**
 * Sets up component behaviour based on map configuration.
 *
 * For `"buttonFirst"`, subscribes to container breakpoint changes.
 * For `"hybrid"`, subscribes to media query changes based on hybridWidth.
 *
 * @param {InteractiveMap} mapInstance - Map instance containing config, the breakpoint detector, and the
 *   methods that load, show, hide and remove the component.
 * @returns {(() => void) | null} Cleanup function for hybrid media query listener.
 */
function setupBehavior(mapInstance) {
  const { behaviour, hybridWidth, maxMobileWidth } = mapInstance.config

  if (behaviour === 'buttonFirst') {
    // The constructor creates the breakpoint detector before it sets up the behaviour
    const breakpointDetector = /** @type {BreakpointDetector} */ (
      mapInstance._breakpointDetector
    )
    breakpointDetector.subscribe(() => {
      if (shouldLoadComponent(mapInstance.config)) {
        mapInstance.loadApp() // NOSONAR: not handled here; loadApp reports the failure and rethrows it
      } else {
        mapInstance.removeApp()
      }
    })
  }

  if (behaviour === 'hybrid') {
    const threshold = hybridWidth ?? maxMobileWidth
    const mq = window.matchMedia(`(max-width: ${threshold}px)`)

    const handleChange = () => {
      if (shouldLoadComponent(mapInstance.config)) {
        if (mapInstance._isHidden) {
          mapInstance.showApp()
        } else if (mapInstance._root == null) {
          mapInstance.loadApp() // NOSONAR: not handled here; loadApp reports the failure and rethrows it
        } else {
          // Map is showing - update DOM state for fullscreen/inline transition
          const { isFullscreen } = updateDOMState(mapInstance)
          mapInstance.eventBus.emit(EVENTS.APP_FULLSCREEN_CHANGE, {
            isFullscreen
          })
        }
      } else if (mapInstance._root) {
        mapInstance.hideApp()
      } else {
        // No action
      }
    }

    mq.addEventListener('change', handleChange)

    // Return cleanup function
    return () => mq.removeEventListener('change', handleChange)
  }

  return null
}

export { setupBehavior, shouldLoadComponent }
