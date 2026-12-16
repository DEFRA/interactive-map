// src/InteractiveMap/InteractiveMap.js

/**
 * @typedef {import('../types.js').ApplicationModeOptions} ApplicationModeOptions
 * @typedef {import('../types.js').ButtonDefinition} ButtonDefinition
 * @typedef {import('../types.js').ControlDefinition} ControlDefinition
 * @typedef {import('../types.js').HintOptions} HintOptions
 * @typedef {import('../types.js').InteractiveMapConfig} InteractiveMapConfig
 * @typedef {import('../types.js').MarkerOptions} MarkerOptions
 * @typedef {import('../types.js').PanelDefinition} PanelDefinition
 */

import '../scss/main.scss'
import historyManager from './historyManager.js'
import { parseDataProperties } from './parseDataProperties.js'
import { checkDeviceSupport } from './deviceChecker.js'
import { createButton } from './buttonManager.js'
import { setupBehavior, shouldLoadComponent } from './behaviourController.js'
import {
  getIsFullscreen,
  updateDOMState,
  removeLoadingState,
  showPageIfMapInline
} from './domStateManager.js'
import { renderError } from './renderError.js'
import { mergeConfig } from '../config/mergeConfig.js'
import { createBreakpointDetector } from '../utils/detectBreakpoint.js'
import {
  createInterfaceDetector,
  getInterfaceType
} from '../utils/detectInterfaceType.js'
import { createReverseGeocode } from '../services/reverseGeocode.js'
import { EVENTS as events } from '../config/events.js'
import { createEventBus } from '../services/eventBus.js'
import { toggleInertElements } from '../utils/toggleInertElements.js'
import { createLoadingOverlay } from './mapLoadingOverlay.js'

// Polyfills to ensure entry point works on all devices
import './polyfills.js'

/**
 * @import { Feature, FeatureCollection, Geometry } from 'geojson'
 * @import { Root } from 'react-dom/client'
 * @import { MapLoadingOverlay, ResolvedConfig } from '../types.js'
 * @import { EventHandler } from '../services/eventBus.js'
 * @import { Breakpoint, BreakpointDetector } from '../utils/detectBreakpoint.js'
 */

/**
 * Main entry point for the Interactive Map component.
 * Handles initialization, lifecycle, and public API methods.
 */
export default class InteractiveMap {
  /** @type {HTMLAnchorElement | null} */
  _openButton = null
  /** @type {Root | null} */
  _root = null // keep react root internally
  /** @type {BreakpointDetector | null} */
  _breakpointDetector = null
  /** @type {(() => void) | null} */
  _interfaceDetectorCleanup = null
  /** @type {(() => void) | null} */
  _hybridBehaviourCleanup = null
  _isHidden = false // tracks if map is hidden but preserved (hybrid mode)
  _isClosingViaBack = false // prevents double history.back() while popstate is pending
  _isLoading = false // prevents concurrent loadApp() calls

  /**
   * Create a new InteractiveMap instance.
   *
   * @param {string} id - The DOM element ID to mount the map into.
   * @param {Partial<InteractiveMapConfig>} [props={}] - Configuration options.
   */
  constructor(id, props = {}) {
    this.id = id
    // The constructor throws below if there is no element
    this.rootEl = /** @type {HTMLElement} */ (document.getElementById(id))

    if (!this.rootEl) {
      throw new Error(`Element with id "${id}" not found`)
    }

    // Create app local event bus
    this.eventBus = createEventBus()

    this.config = this._buildConfig(props)

    if (!checkDeviceSupport(this.rootEl, this.config)) {
      return
    }

    if (['buttonFirst', 'hybrid'].includes(this.config.behaviour)) {
      historyManager.register(this)
    }

    this._breakpointDetector = createBreakpointDetector({
      maxMobileWidth: this.config.maxMobileWidth,
      minDesktopWidth: this.config.minDesktopWidth,
      containerEl: this.rootEl
    })
    this._interfaceDetectorCleanup = createInterfaceDetector()

    this._initialize()
  }

  /**
   * @param {Partial<InteractiveMapConfig>} props
   * @returns {ResolvedConfig}
   */
  _buildConfig(props) {
    // The data-* attributes are the same options as props, written as JSON. They are the page's own markup,
    // so they are trusted to have the documented types.
    const parsedDataset = /** @type {Partial<InteractiveMapConfig>} */ (
      parseDataProperties(this.rootEl)
    )
    return mergeConfig({
      id: this.id,
      title: document.title,
      ...parsedDataset,
      ...props
    })
  }

  _initialize() {
    if (['buttonFirst', 'hybrid'].includes(this.config.behaviour)) {
      this._openButton = createButton(this.config, this.rootEl, (e) => {
        this._handleButtonClick(e)
      })
    }

    this._setupMapLoading()

    this._hybridBehaviourCleanup = setupBehavior(this)

    if (shouldLoadComponent(this.config)) {
      showPageIfMapInline(this)
      this.loadApp() // NOSONAR: Not changing for now as used in production
    } else {
      removeLoadingState()
    }
  }

  /**
   * Create the loading overlay and dismiss it when the map first finishes
   * loading, or after mapLoadingTimeout.
   *
   * @private
   */
  _setupMapLoading() {
    if (!this.config.enableMapLoading) {
      return
    }
    const mapLoading = createLoadingOverlay({
      text: this.config.mapLoadingText,
      timeout: this.config.mapLoadingTimeout
    })
    /** @type {MapLoadingOverlay | undefined} */
    this._mapLoading = mapLoading
    this.eventBus.on(events.MAP_FIRST_IDLE, () => mapLoading.dismiss())
  }

  /** @param {MouseEvent} e */
  _handleButtonClick(e) {
    // The listener is on the open button
    const button = /** @type {HTMLAnchorElement} */ (e.currentTarget)
    if (this._isHidden) {
      if (this.config.manageHistoryState) {
        history.pushState({ isBack: true }, '', button.getAttribute('href'))
      }
      this.showApp()
      // App is already mounted, so focus the viewport directly rather than via a mount effect.
      // The viewport is an HTML element
      const viewport = /** @type {HTMLElement | null} */ (
        this.rootEl.querySelector('[role="application"]')
      )
      viewport?.focus()
    } else if (this._root) {
      // app already open — no-op, no push
    } else {
      if (this.config.manageHistoryState) {
        history.pushState({ isBack: true }, '', button.getAttribute('href'))
      }
      // Only a genuine launcher click moves focus into the map — never a resize/breakpoint transition.
      this.loadApp({ focusOnMount: true }) // NOSONAR: Not changing for now as used in production
    }
  }

  /**
   * @param {string} href
   * @param {string} key
   * @returns {string}
   */
  _removeMapParamFromUrl(href, key) {
    const regex = new RegExp(`[?&]${key}=[^&]*(&|$)`)

    if (!regex.test(href)) {
      return href
    }

    return href
      .replace(regex, (/** @type {string} */ _, /** @type {string} */ p1) => {
        return p1 === '&' ? '?' : ''
      })
      .replace(/\?$/, '')
  }

  _handleExitClick() {
    if (!this.config.manageHistoryState) {
      if (this.config.preserveStateOnClose) {
        this.hideApp()
      } else {
        this.removeApp()
      }
      return
    }

    // If this history entry was pushed by the map's open button, go back so the
    // ?mv= entry is preserved as a forward entry (browser forward re-opens the map).
    // Don't close synchronously here — let the popstate handler (syncMapInstance →
    // closeMap) do it. This prevents a race where the button becomes clickable before
    // history.back() resolves, which would push a ghost ?mv= entry into history.
    if (history.state?.isBack) {
      if (this._isClosingViaBack) {
        return
      }
      this._isClosingViaBack = true
      history.back()
      // Safety net: clear flag if popstate never fires (e.g. nothing to go back to)
      setTimeout(() => {
        this._isClosingViaBack = false
      }, 1000)
    } else {
      // Direct URL / bookmark: no popstate coming, so close immediately.
      if (this.config.preserveStateOnClose) {
        this.hideApp()
      } else {
        this.removeApp()
      }
      const key = this.config.mapViewQueryParam
      const newUrl = this._removeMapParamFromUrl(location.href, key)
      history.replaceState(history.state, '', newUrl)
    }
  }

  /**
   * Load and initialize the map application.
   *
   * @internal Not intended for end-user use.
   * @param {Object} [options]
   * @param {boolean} [options.focusOnMount=false] - Focus the viewport once mounted; only set by a genuine launcher click.
   * @returns {Promise<void>}
   */
  async loadApp({ focusOnMount = false } = {}) {
    if (this._root || this._isLoading) {
      return
    }
    this._isLoading = true

    this._mapLoading?.show({
      container: this.rootEl,
      isFullscreen: getIsFullscreen(this.config)
    })

    if (this._openButton) {
      this._openButton.style.display = 'none'
    }

    try {
      const { initialiseApp } = await import(
        /* webpackChunkName: "im-core" */ '../App/initialiseApp.js'
      )
      const { mapProvider } = this.config
      if (!mapProvider) {
        // Reading load() of a missing provider threw a TypeError here; this names the problem instead
        throw new Error('InteractiveMap: no mapProvider is configured')
      }
      const { MapProvider, mapFramework, mapProviderConfig } =
        await mapProvider.load()

      // Initialise reverseGeocode service if provided, using crs from mapProvider
      if (this.config.reverseGeocodeProvider) {
        createReverseGeocode(
          this.config.reverseGeocodeProvider,
          mapProviderConfig.crs
        )
      }

      // The constructor stops before creating the detector on an unsupported device. Reading
      // getBreakpoint() of the missing detector threw a TypeError here; this names the problem instead.
      if (!this._breakpointDetector) {
        throw new Error('InteractiveMap: the device is not supported')
      }

      // Initialise App
      const appInstance = await initialiseApp(this.rootEl, {
        id: this.id,
        // Given the root element as its container, the detector measures it straight away, so the
        // breakpoint is never 'unknown'
        initialBreakpoint: /** @type {Breakpoint} */ (
          this._breakpointDetector.getBreakpoint()
        ),
        initialInterfaceType: getInterfaceType(),
        focusOnMount,
        ...this.config,
        MapProvider,
        mapProviderConfig,
        mapFramework,
        eventBus: this.eventBus,
        mapLoading: this._mapLoading,
        breakpointDetector: this._breakpointDetector,
        handleExitClick: this._handleExitClick.bind(this)
      })

      // Merge returned APIs (plugins etc.)
      // initialiseApp always sets _root
      this._root = /** @type {Root} */ (appInstance._root)
      delete appInstance._root

      // Only assign properties but don't eventBus methods
      const protectedKeys = new Set(['on', 'off', 'emit'])
      Object.assign(
        this,
        Object.fromEntries(
          Object.entries(appInstance).filter(([key]) => !protectedKeys.has(key))
        )
      )

      const { isFullscreen } = updateDOMState(this)
      this.eventBus.emit(events.APP_OPENED, {
        statePreserved: false,
        isFullscreen
      })
    } catch (err) {
      this._mapLoading?.dismiss()
      this._openButton?.removeAttribute('style')
      renderError(this.rootEl, this.config.genericErrorText)
      console.error(err)
      throw err
    } finally {
      this._isLoading = false
    }
  }

  /**
   * Remove the map application and restore the initial state.
   *
   * @internal Not intended for end-user use.
   */
  removeApp() {
    this._mapLoading?.dismiss()

    // loadApp copies the app's unmount onto the instance
    const { unmount } =
      /** @type {InteractiveMap & { unmount?: () => void }} */ (this)
    if (this._root && typeof unmount === 'function') {
      unmount()
      this._root = null
    }

    if (this._openButton) {
      this._openButton.removeAttribute('style')
      this._openButton.focus()
    }

    updateDOMState(this, { isFullscreen: false })

    this.eventBus.emit(events.APP_CLOSED, { statePreserved: false })
    this.eventBus.emit(events.MAP_DESTROY, { mapId: this.id })
  }

  /**
   * Hide the map application without destroying it (preserves state).
   * Used in hybrid mode when resizing below breakpoint.
   *
   * @internal Not intended for end-user use.
   */
  hideApp() {
    this._isHidden = true
    this.rootEl.style.display = 'none'

    // Restore inert elements before focusing button
    toggleInertElements({ containerEl: this.rootEl, isFullscreen: false })

    if (this._openButton) {
      this._openButton.removeAttribute('style')
      this._openButton.focus()
    }

    // Remove fullscreen classes
    document.documentElement.classList.remove('im-is-fullscreen')
    this.rootEl.classList.remove('im-is-fullscreen')

    // Reset page title (remove prepended map title)
    const parts = document.title.split(': ')
    if (parts.length > 1) {
      // There is more than one part, so there is a last part
      document.title = /** @type {string} */ (parts.at(-1))
    }

    this.eventBus.emit(events.APP_CLOSED, { statePreserved: true })
  }

  /**
   * Show a previously hidden map application.
   * Used in hybrid mode when resizing above breakpoint or clicking button.
   *
   * @internal Not intended for end-user use.
   */
  showApp() {
    this._isHidden = false
    this.rootEl.style.display = ''

    if (this._openButton) {
      this._openButton.style.display = 'none'
    }

    const { isFullscreen } = updateDOMState(this)

    this.eventBus.emit(events.APP_OPENED, {
      statePreserved: true,
      isFullscreen
    })
  }

  /**
   * Destroy the map instance and clean up all resources.
   *
   * @internal Not intended for end-user use.
   */
  destroy() {
    this.removeApp()
    this._breakpointDetector?.destroy()
    this._interfaceDetectorCleanup?.()
    this._hybridBehaviourCleanup?.()
    historyManager.unregister(this)
    this.eventBus.destroy()
  }

  /**
   * Subscribe to an event.
   *
   * @param {string} eventName - Event name. See {@link events Events} for the event names.
   * @param {EventHandler} handler - Event handler.
   */
  on(eventName, handler) {
    this.eventBus.on(eventName, handler)
  }

  /**
   * Unsubscribe from an event.
   *
   * @param {string} eventName - Event name.
   * @param {EventHandler} handler - The event handler to remove.
   */
  off(eventName, handler) {
    this.eventBus.off(eventName, handler)
  }

  /**
   * Emit an event.
   *
   * @param {string} event - Event name.
   * @param {...unknown} data - Event data.
   */
  emit(event, ...data) {
    this.eventBus.emit(event, ...data)
  }

  /**
   * Add a marker to the map.
   *
   * @param {string} id - Unique marker identifier.
   * @param {[number, number]} coords - Coordinates [lng, lat] or [easting, northing] depending on CRS.
   * @param {MarkerOptions} [options] - Marker appearance options. See {@link MarkerOptions}.
   */
  addMarker(id, coords, options) {
    this.eventBus.emit(events.APP_ADD_MARKER, { id, coords, options })
  }

  /**
   * Update an existing marker's properties. Does nothing if the marker id is not found.
   *
   * Merges the provided options into the existing marker — unspecified properties are preserved. Pass
   * `coords` inside `options` to move the marker to new coordinates.
   *
   * @param {string} id - Marker identifier to update.
   * @param {MarkerOptions & { coords?: [number, number] }} [options] - Properties to merge into the marker.
   */
  updateMarker(id, options) {
    this.eventBus.emit(events.APP_UPDATE_MARKER, { id, options })
  }

  /**
   * Remove a marker from the map.
   *
   * @param {string} id - Marker identifier to remove.
   */
  removeMarker(id) {
    this.eventBus.emit(events.APP_REMOVE_MARKER, id)
  }

  /**
   * Add a button to the UI at runtime.
   *
   * @param {string} id - Unique button identifier.
   * @param {Omit<ButtonDefinition, 'id'>} config - Button configuration. See {@link ButtonDefinition}.
   */
  addButton(id, config) {
    this.eventBus.emit(events.APP_ADD_BUTTON, { id, config })
  }

  /**
   * Set or toggle a button state. Where applicable the corresponding ARIA attribute is updated —
   * `aria-pressed`, `aria-disabled`, or `aria-expanded`.
   *
   * @param {string} id - Button identifier.
   * @param {'hidden' | 'pressed' | 'disabled' | 'expanded'} prop - The button state to change.
   * @param {boolean} [value] - If provided, sets state explicitly; otherwise toggles.
   */
  toggleButtonState(id, prop, value) {
    this.eventBus.emit(events.APP_TOGGLE_BUTTON_STATE, { id, prop, value })
  }

  /**
   * Enable or disable the Continue button added by {@link InteractiveMapConfig.backAndContinue
   * backAndContinue}. Use this for imperative control — for example, enabling Continue after an async
   * operation or in response to an external event. For reactive state-derived conditions, prefer the
   * `continueEnabledWhen` function in `backAndContinue` instead.
   *
   * @param {boolean} enabled - `true` to enable the Continue button, `false` to disable it.
   */
  setContinueEnabled(enabled) {
    this.toggleButtonState('journeyContinue', 'disabled', !enabled)
  }

  /**
   * Adds a new panel with content to the UI at runtime. Focus is moved to the panel by default — set
   * `focus: false` in the config to suppress this when adding panels on page load.
   *
   * @param {string} id - Unique panel identifier.
   * @param {Omit<PanelDefinition, 'id'>} config - Panel configuration. See {@link PanelDefinition}.
   */
  addPanel(id, config) {
    this.eventBus.emit(events.APP_ADD_PANEL, { id, config })
  }

  /**
   * Removes a panel from the UI entirely. Use {@link hidePanel} instead if you want to show it again
   * later.
   *
   * @param {string} id - Panel identifier to remove.
   */
  removePanel(id) {
    this.eventBus.emit(events.APP_REMOVE_PANEL, id)
  }

  /**
   * Shows a panel that already exists but is hidden. Focus is moved to the panel by default — set
   * `focus: false` to suppress this, useful when you want focus to remain on the triggering button.
   *
   * When the panel is later closed, focus returns to `triggeringElement` if one is given or can be
   * inferred, falling back to the map viewport otherwise. If `triggeringElement` isn't passed, whatever
   * has focus at the time is used (e.g. a selected item in the map features list). Pass it when the
   * panel is opened from something that doesn't hold focus at the time, e.g. a timer, or a mouse click,
   * which doesn't reliably focus its target in every browser.
   *
   * @param {string} id - Panel identifier to show.
   * @param {Object} [options] - Focus options.
   * @param {boolean} [options.focus=true] - Whether to move focus to the panel.
   * @param {HTMLElement} [options.triggeringElement] - Element to return focus to when the panel closes. Defaults to the focused element.
   */
  showPanel(id, { focus = true, triggeringElement } = {}) {
    const resolvedTriggeringElement =
      triggeringElement ??
      (document.activeElement && document.activeElement !== document.body
        ? document.activeElement
        : undefined)
    this.eventBus.emit(events.APP_SHOW_PANEL, {
      id,
      focus,
      triggeringElement: resolvedTriggeringElement
    })
  }

  /**
   * Hides a panel without removing it, preserving its content for when it is shown again.
   *
   * If focus is inside the panel, it moves to the element that opened the panel, or to the map if that
   * element is no longer on the page. Otherwise focus stays where it is.
   *
   * @param {string} id - Panel identifier to hide.
   */
  hidePanel(id) {
    this.eventBus.emit(events.APP_HIDE_PANEL, id)
  }

  /**
   * Enters an application mode — for example for a step in a journey that needs a pared-down interface.
   * Modes form a stack: the new mode goes on top, and setting a mode that's already on the stack
   * replaces its lists and moves it to the top. Only the current mode, the top of the stack, applies:
   * the app root gets the class `im-o-app--mode-{id}`, and modes underneath wait until they're current
   * again. Hidden items stay mounted, so their state is preserved, and modal panels are never hidden.
   *
   * @param {string} id - Mode id, used as-is in the class, so keep it class-safe.
   * @param {Object} [options] - Lists for this call, applied last, after the plugins' manifests and the `applicationModes` option. See {@link ApplicationModeOptions}.
   * @param {string[] | null} [options.include] - Buttons, panels and controls to keep visible. If nothing else defines the mode, only these stay visible.
   * @param {string[] | null} [options.exclude] - Buttons, panels and controls to hide.
   */
  setApplicationMode(id, { include = null, exclude = null } = {}) {
    this.eventBus.emit(events.APP_SET_APPLICATION_MODE, {
      id,
      include,
      exclude
    })
  }

  /**
   * Leaves an application mode, removing it from the stack so the mode underneath (if any) takes over.
   *
   * @param {string} id - Mode id.
   */
  clearApplicationMode(id) {
    this.eventBus.emit(events.APP_CLEAR_APPLICATION_MODE, id)
  }

  /**
   * Add a custom control to the UI at runtime.
   *
   * @param {string} id - Unique control identifier. Also the id to list in an application mode's `include`/`exclude`, e.g. in {@link InteractiveMapConfig.applicationModes applicationModes}.
   * @param {Omit<ControlDefinition, 'id'>} config - Control configuration. See {@link ControlDefinition}.
   */
  addControl(id, config) {
    this.eventBus.emit(events.APP_ADD_CONTROL, { id, config })
  }

  /**
   * Show a toast hint, announced to screen readers. Replaces any hint currently showing and restarts its
   * dismiss timer — there is only ever one hint visible at a time.
   *
   * @param {string} text - Hint text. May contain simple HTML (e.g. `<kbd>`).
   * @param {HintOptions} [options] - How long the hint shows, and what's announced.
   */
  showHint(text, options) {
    this.eventBus.emit(events.APP_SHOW_HINT, { text, options })
  }

  /**
   * Dismiss the active toast hint, if any. No-op if no hint is showing. Mainly useful for hints shown
   * with `{ duration: 0 }`, which otherwise persist indefinitely.
   */
  dismissHint() {
    this.eventBus.emit(events.APP_DISMISS_HINT)
  }

  /**
   * Fit the map view to a bounding box or GeoJSON geometry. Safe zone padding is automatically applied
   * so the content remains fully visible.
   *
   * @param {[number, number, number, number] | Feature | FeatureCollection | Geometry} bounds - Bounds as [west, south, east, north] or [minX, minY, maxX, maxY] depending on CRS, or a GeoJSON Feature, FeatureCollection, or geometry, whose bbox is computed automatically.
   * @param {import('../types.js').FitToBoundsOptions} [options] - How the bounds are fitted.
   */
  fitToBounds(bounds, options) {
    this.eventBus.emitWhenReady(events.MAP_FIT_TO_BOUNDS, bounds, options)
  }

  /**
   * Set the map center and zoom. Safe zone padding is automatically applied.
   *
   * @param {Object} options - View options.
   * @param {[number, number]} [options.center] - Center [lng, lat] or [easting, northing] depending on CRS. NOTE - if value is null/undefined/0/false/etc this becomes a no-op
   * @param {number} [options.zoom] - Zoom level.
   */
  setView(options) {
    this.eventBus.emitWhenReady(events.MAP_SET_VIEW, options)
  }

  /**
   * Move the map to the configured `bounds` or `extent`, or to `center` and `zoom` if no bounds are set.
   * Ignores any view read from the URL when the map loaded. Safe zone padding is automatically applied.
   */
  resetView() {
    this.eventBus.emitWhenReady(events.MAP_RESET_VIEW)
  }

  /**
   * Programmatically open the map. Equivalent to the user clicking the open button. If the map has been
   * hidden (e.g. in hybrid mode), it will be shown; otherwise the app will be loaded for the first time.
   */
  open() {
    if (this._isHidden) {
      this.showApp()
    } else if (this._root) {
      // App is already open — no-op
    } else {
      this.loadApp() // NOSONAR: Not changing for now as used in production
    }
  }

  /**
   * Programmatically close the map. Triggers the same logic as the exit button. If
   * `preserveStateOnClose` is `true`, the map is hidden but not destroyed; otherwise the app is removed
   * entirely.
   */
  close() {
    this._handleExitClick()
  }
}
