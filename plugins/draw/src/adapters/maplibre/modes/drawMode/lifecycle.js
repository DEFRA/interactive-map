import { stopIfGlobalAltKey } from '../../../../../../../src/utils/globalAltShortcuts.js'
import { MAPBOX_DRAW_EVENTS, CUSTOM_DRAW_EVENTS } from '../../drawEvents.js'

/** @import { DrawFeature } from '@mapbox/mapbox-gl-draw' */
/**
 * @import {
 *   DrawEntryOptions, DrawModeListenerName, LifecycleContext, LifecycleDeps, ListenerEntry, ParentDrawState
 * } from './types.js'
 */

/**
 * Setup / teardown for the shared draw mode: binds the window/container/map event
 * handlers on entry and removes them on exit. Part of createDrawMode.
 *
 * @template {ParentDrawState & import('./types.js').DrawSessionFields} S - the full mode state
 * @param {LifecycleDeps<S>} deps
 */
export const createLifecycle = ({
  ParentMode,
  featureProp,
  excludeFeatureIdFromSetup
}) => ({
  /**
   * @this {LifecycleContext<S>}
   * @param {DrawEntryOptions} options
   * @returns {S}
   */
  onSetup(options) {
    const { map } = this

    // Some parent modes (DrawLineString) interpret featureId as "continue existing"
    // rather than "use this ID for new feature"
    const parentOptions = excludeFeatureIdFromSetup
      ? { ...options, featureId: null }
      : options

    // The parent's state and the options; vertexMarker is assigned below
    const state = /** @type {S} */ ({
      ...ParentMode.onSetup.call(this, parentOptions),
      ...options
    })

    // Add initial props (the parent's onSetup created the feature)
    ;/** @type {DrawFeature} */ (state[featureProp]).properties =
      options.properties

    const { container, vertexMarkerId, getInterfaceType } = state
    const currentInterfaceType = getInterfaceType
      ? getInterfaceType()
      : state.interfaceType
    state.interfaceType = currentInterfaceType
    // The marker, when there is one, is an HTML element
    const vertexMarker = /** @type {HTMLElement | null} */ (
      container.querySelector(`#${vertexMarkerId}`)
    )
    state.vertexMarker = vertexMarker
    if (['touch', 'keyboard'].includes(currentInterfaceType)) {
      this._showCrossHair(state)
    } else {
      this._hideCrossHair(state)
    }

    // A single, shared "commit here" entry point for the crosshair button's own onClick
    // (CrossHair.jsx) — the same action Enter/the touch add-vertex button already trigger via
    // _placeAtCrossHair, so a click (real, touch, or Voice Control's "Click Target") does
    // exactly what those already do rather than needing its own separate implementation.
    // Optional chaining: not every mode built on this lifecycle defines _placeAtCrossHair.
    if (state.crossHair) {
      state.crossHair.activate = () => this._placeAtCrossHair?.(state)
    }

    // Bind all handlers once
    /**
     * @param {DrawModeListenerName} name
     * @param {(this: LifecycleContext<S>, state: S, event: never) => void} fn
     */
    const bind = (name, fn) => (this[name] = fn.bind(this, state))
    const handlers = {
      keydownHandler: this.onKeydown,
      keyupHandler: this.onKeyup,
      blurHandler: this.onBlur,
      createHandler: this.onCreate,
      moveHandler: this.onMove,
      pointerdownHandler: this.onPointerdown,
      pointermoveHandler: this.onPointermove,
      pointerupHandler: this.onPointerup,
      vertexButtonClickHandler: this.onVertexButtonClick,
      undoHandler: this.onUndo,
      interfaceTypeChangeHandler: this.onInterfaceTypeChange
    }
    // Object.entries types the keys as strings; they are the keys of handlers
    Object.entries(handlers).forEach(([k, fn]) =>
      bind(/** @type {DrawModeListenerName} */ (k), fn)
    )

    // Register events
    /** @type {ListenerEntry[]} */
    this._listeners = [
      [window, 'keydown', this.keydownHandler],
      [window, 'keyup', this.keyupHandler],
      // Capture phase (unlike keyupHandler above) so it runs before the event ever bubbles to
      // useKeyboardShortcuts.js's app-wide listener — shadows global Alt+<key> shortcuts
      // (src/utils/globalAltShortcuts.js) unconditionally while drawing.
      [window, 'keyup', stopIfGlobalAltKey, { capture: true }],
      [window, 'click', this.vertexButtonClickHandler],
      [container, 'blur', this.blurHandler],
      [container, 'pointermove', this.pointermoveHandler],
      [container, 'pointerup', this.pointerupHandler],
      [map, 'pointerdown', this.pointerdownHandler],
      [map, MAPBOX_DRAW_EVENTS.CREATE, this.createHandler],
      [map, 'move', this.moveHandler],
      [map, CUSTOM_DRAW_EVENTS.UNDO, this.undoHandler],
      [
        map,
        CUSTOM_DRAW_EVENTS.INTERFACE_TYPE_CHANGE,
        this.interfaceTypeChangeHandler
      ]
    ]
    // Each DOM listener receives the DOM event it is registered for
    this._listeners.forEach(([target, eventName, handler, opts]) =>
      target.addEventListener
        ? target.addEventListener(
            eventName,
            /** @type {EventListener} */ (handler),
            opts
          )
        : target.on(eventName, handler)
    )

    return state
  },

  /**
   * @this {LifecycleContext<S>}
   * @param {S} state
   */
  onStop(state) {
    ParentMode.onStop.call(this, state)
    this._listeners.forEach(([target, eventName, handler, opts]) =>
      target.removeEventListener
        ? target.removeEventListener(
            eventName,
            /** @type {EventListener} */ (handler),
            opts
          )
        : target.off(eventName, handler)
    )
    // Don't leave a stale closure over this mode's state on the shared crossHair object once
    // it's gone — the next owner (e.g. interact re-enabling) assigns its own before this one
    // could ever be invoked again, but this avoids relying on that ordering.
    if (state.crossHair?.activate) {
      state.crossHair.activate = null
    }
    // A touch/keyboard session leaving draw mode is about to land in interact mode, which
    // needs the same crosshair to select the just-placed feature — only a mouse session (which
    // selects by direct click) has no further use for it. onCreate's mode change to 'disabled'
    // is itself setTimeout-deferred, landing after interactPlugin's own re-enable has already
    // re-shown the crosshair for touch/keyboard — hiding it here unconditionally would win that
    // race and undo it.
    if (!['touch', 'keyboard'].includes(state.interfaceType)) {
      this._hideCrossHair(state)
    }
    // Sync the final interfaceType from draw mode back to app state so crosshair
    // visibility is correct when exiting draw mode (e.g., if user switched from mouse to keyboard)
    this.map.fire(CUSTOM_DRAW_EVENTS.INTERFACE_TYPE_CHANGE, {
      interfaceType: state.interfaceType
    })
  }
})
