/**
 * Button and map-event wiring for the draw plugin.
 *
 * Uses the normalised adapter interface (draw.on/off, draw.done(), draw.cancel(),
 * draw.setSnapEnabled(), etc.) so this file is map-framework-agnostic.
 * All MapLibre / OL specifics live in the adapter.
 */
import { ADAPTER_EVENTS } from './adapterEvents.js'
import {
  getCommitChecks,
  isSameGeometry,
  canFinishCheck
} from './validation/commitChecks.js'
import { MIN_VERTICES_REASONS } from './validation/rules.js'
import { stripInternalProperties } from './utils/stripInternalProperties.js'
import { mergeFeatureProperties } from './utils/mergeFeatureProperties.js'
import { mapStyleIds } from './utils/flattenStyleProperties.js'
import { isEditMode, isCheckedMode } from './utils/drawModes.js'

/**
 * @import { Feature } from 'geojson'
 * @import {
 *   AppConfig, AppState, EventBus, Hints, MapProvider, MapState, PluginAction, PluginServices, RegisteredButton
 * } from '../../../src/types.js'
 * @import {
 *   AdapterEventMap, CheckContext, CheckFeature, CheckState, CheckStatus, ConsumerCheck, DrawAdapter, DrawFeature,
 *   DrawMapProvider, DrawPluginState, DrawReadyMapProvider, PlacementBlockedEvent, ValidationResult
 * } from './types.js'
 */

/**
 * What attachEvents is given. The handler factories below take parts of it.
 *
 * @typedef {Object} EventsContext
 * @property {AppState} appState
 * @property {AppConfig} appConfig
 * @property {MapState} mapState
 * @property {DrawPluginState} pluginState
 * @property {DrawMapProvider} mapProvider - its draw adapter is loaded (DrawInit checks this first)
 * @property {Record<string, RegisteredButton>} buttonConfig - the plugin's buttons
 * @property {EventBus} eventBus
 * @property {Hints} hints
 * @property {PluginServices['announce']} [announce]
 * @property {typeof import('../../../src/config/events.js').EVENTS} [events] - passed by DrawInit, but not
 *   read here
 */

/** @typedef {(action: PluginAction) => void} Dispatch */

/**
 * What emitGeometryInvalid is given: the draw:geometryinvalid payload, plus an `announcement`, which is
 * not emitted.
 *
 * @typedef {Partial<CheckContext> & {
 *   reason?: string | null,
 *   source?: 'rules' | 'callback',
 *   announcement?: string,
 *   feature?: CheckFeature | null
 * }} GeometryInvalidPayload
 */

const EDIT_VERTEX_MODE = 'edit_vertex'
const GEOMETRY_INVALID_EVENT = 'draw:geometryinvalid'
const CREATED_EVENT = 'draw:created'

// A shape that finished without a passing check is reopened in edit mode, and its
// eventual edit-finish must report as a creation. Kept per draw adapter, not in
// createHandlers, which is rebuilt on every plugin state change.
/** @type {WeakMap<DrawAdapter, string>} */
const pendingCreateIds = new WeakMap()

// While editing, Done pressed during a pending check waits for that check (by revision): the
// edit finishes if it passes, and stays open if it fails or the shape changes again. Kept
// apart from a held new shape, which a new session discards — an edited feature must stay.
/** @type {WeakMap<DrawAdapter, number>} */
const editFinishRevisions = new WeakMap()

// A finished shape is checked again, rather than reusing the latest result, when there's an
// onGeometryFinish, or the result asked for it (recheckOnFinish, deprecated). Never on that
// finishing check itself. onGeometryFinish runs the finishing check; without it, onGeometryChange.
/** @type {Set<string | undefined>} */
const FINISH_PHASES = new Set(['create', 'edit-finish'])
/**
 * @param {DrawAdapter} draw
 * @param {Pick<CheckState, 'result' | 'context'>} state - the latest check state
 * @returns {boolean}
 */
const needsFinishCheck = (draw, { result, context }) =>
  !FINISH_PHASES.has(context?.phase) &&
  (typeof draw._finishValidator === 'function' || !!result?.recheckOnFinish)
/**
 * @param {DrawAdapter} draw
 * @returns {ConsumerCheck | null | undefined}
 */
const finishValidatorFor = (draw) =>
  draw._finishValidator ?? draw._commitValidator

// The latest onGeometryFinish result, if it passed for this shape; otherwise null.
// onGeometryChange standing in for it, or a result for different geometry, doesn't count.
/**
 * @param {DrawAdapter} draw
 * @param {CheckState} state - the latest check state
 * @param {CheckFeature | null | undefined} feature - the finished shape
 * @returns {ValidationResult | null}
 */
const getPassingFinishResult = (
  draw,
  { status, result, context, feature: checkedFeature },
  feature
) => {
  const isPassingFinishResult =
    typeof draw._finishValidator === 'function' &&
    FINISH_PHASES.has(context?.phase) &&
    status === 'valid' &&
    isSameGeometry(checkedFeature, feature)
  return isPassingFinishResult ? result : null
}

// A passing onGeometryFinish result's properties are merged into the finished shape, in
// draw's store, before any listener sees it. Called before resetState(), which ends the
// check session. Returns the shape to emit.
/**
 * @param {DrawAdapter} draw
 * @param {DrawFeature} feature - the finished shape
 * @param {MapState} mapState
 * @returns {Feature | null | undefined}
 */
const applyFinishProperties = (draw, feature, mapState) => {
  const properties = getPassingFinishResult(
    draw,
    getCommitChecks(draw).state,
    feature
  )?.properties
  if (!properties) {
    return feature
  }
  mergeFeatureProperties(draw, feature.id, properties, {
    caller: 'onGeometryFinish',
    styleIds: mapStyleIds(mapState)
  })
  return draw.get(feature.id)
}

// Ends the session for a finished shape: its finish properties are applied, the plugin state is
// reset and the map leaves draw mode. Returns the shape to emit.
/**
 * @param {Pick<EventsContext, 'mapState'> & { draw: DrawAdapter, resetState: () => void }} context
 * @param {DrawFeature} feature - the finished shape
 * @returns {Feature | null | undefined}
 */
const completeFeature = ({ draw, mapState, resetState }, feature) => {
  const finished = applyFinishProperties(draw, feature, mapState)
  resetState()
  setTimeout(() => draw.changeMode('disabled'), 0)
  return finished
}

// The Done button and the map's finish gestures (double-click, clicking the first vertex)
// follow the same check state
/**
 * @param {DrawAdapter} draw
 * @param {Dispatch} dispatch
 * @param {CheckState} state - the latest check state
 */
const applyCanFinish = (draw, dispatch, state) => {
  const canFinish = canFinishCheck(state)
  draw.setCanFinish?.(canFinish)
  dispatch({ type: 'SET_CAN_FINISH', payload: canFinish })
}

// A shape that simply hasn't reached its minimum vertex count yet isn't a mistake —
// it's the normal, expected state of "still being drawn" — so it's excluded below
// even though it's a genuine COMMIT_RULES failure like any other.
/**
 * @param {string} reason
 * @returns {boolean}
 */
const isIncompleteShape = (reason) =>
  Object.values(MIN_VERTICES_REASONS).includes(reason)

// A discrete, one-shot invalid result (a rejected placement, a finished-but-invalid
// shape, or a completed commit that failed validation — never a continuous live-drag
// flip, which goes via onValidityChange/CAN_PLACE_CHANGE instead) gets a hint toast
// alongside the existing public event, so the reason is visible without every
// consumer having to wire up their own listener for it. The public event still
// fires either way — only the hint is skipped for an incomplete shape.
// A result with its own `announcement` is presented by the consumer, so it gets no hint.
/**
 * @param {EventBus} eventBus
 * @param {Hints} hints
 * @returns {(payload: GeometryInvalidPayload) => void}
 */
const createGeometryInvalidEmitter =
  (eventBus, hints) =>
  ({ announcement, ...payload }) => {
    eventBus.emit(GEOMETRY_INVALID_EVENT, payload)
    if (!announcement && payload.reason && !isIncompleteShape(payload.reason)) {
      hints.show(payload.reason)
    }
  }

// Claims MapControls' D-pad for the currently selected vertex — see the generic
// mapProvider.activeMoveTarget contract (MapControls.jsx). Any plugin could use
// this slot; the draw plugin is just its first consumer.
/**
 * @param {DrawAdapter} draw
 * @returns {NonNullable<MapProvider['activeMoveTarget']>}
 */
const buildVertexMoveTarget = (draw) => ({
  move: (dx, dy, isLargeStep) => draw.nudgeSelectedVertex(dx, dy, isLargeStep),
  label: 'vertex'
})

// Vertex-selection handlers: sync pluginState.selectedVertexIndex, and claim/release
// MapControls' D-pad via buildVertexMoveTarget above.
/**
 * @param {Pick<EventsContext, 'pluginState' | 'mapProvider' | 'eventBus'> & { draw: DrawAdapter }} params
 * @returns {{
 *   onVertexSelection: (event: AdapterEventMap['vertexselection']) => void,
 *   onVertexChange: (event: AdapterEventMap['vertexchange']) => void
 * }}
 */
const createVertexSelectionHandlers = ({
  draw,
  pluginState,
  mapProvider,
  eventBus
}) => ({
  onVertexSelection: (event) => {
    pluginState.dispatch({ type: 'SET_SELECTED_VERTEX_INDEX', payload: event })
    mapProvider.activeMoveTarget =
      event.index >= 0 ? buildVertexMoveTarget(draw) : null
    eventBus.emit('draw:vertexselection', event)
  },
  onVertexChange: (event) => {
    pluginState.dispatch({
      type: 'SET_SELECTED_VERTEX_INDEX',
      payload: { index: -1, numVertices: event.numVertices }
    })
    mapProvider.activeMoveTarget = null
  }
})

// Re-open a feature in edit mode (used when a drawn shape finishes and its check is
// invalid or errored). Mirrors the options built by api/editFeature.js. Edit-mode Done is
// gated by the same check, so the shape can't be finished until it passes.
// Emits draw:reopened so a consumer knows to show the shape's issues.
/**
 * @param {Pick<EventsContext, 'appState' | 'appConfig' | 'mapState' | 'eventBus'> & {
 *   draw: DrawAdapter,
 *   dispatch: Dispatch
 * }} params
 * @param {string} featureId
 * @param {string | undefined} geometryType - the shape's GeoJSON geometry type
 */
const enterEditMode = (
  { draw, appState, appConfig, mapState, dispatch, eventBus },
  featureId,
  geometryType
) => {
  const mode = geometryType === 'Point' ? 'edit_point' : EDIT_VERTEX_MODE
  draw.changeMode(mode, {
    container: appState?.layoutRefs?.viewportRef?.current,
    deleteVertexButtonId: `${appConfig?.id}-draw-delete-point`,
    undoButtonId: `${appConfig?.id}-draw-undo`,
    isPanEnabled: appState?.interfaceType !== 'keyboard',
    interfaceType: appState?.interfaceType,
    scale: mapState?.mapSizeScale,
    featureId,
    getSnapEnabled: () => draw.isSnapEnabled()
  })
  const editing = draw.get(featureId)
  const state = getCommitChecks(draw).state
  const { status, result } = state
  dispatch({
    type: 'SET_FEATURE',
    payload: { feature: editing, tempFeature: editing }
  })
  dispatch({ type: 'SET_MODE', payload: mode })
  dispatch({ type: 'SET_VALIDATION_STATUS', payload: status })
  applyCanFinish(draw, dispatch, state)
  draw.setInvalid?.(status === 'invalid')
  eventBus.emit('draw:reopened', {
    feature: stripInternalProperties(editing),
    status,
    reason: result?.reason ?? null
  })
}

// Screen reader messages for a slow check (see SLOW_CHECK_MS). A check that settles quickly
// says nothing new — Done enabling, or the hint for a failure, is enough. A result's own
// `announcement` replaces these, however quickly it settles.
/** @type {Partial<Record<CheckStatus, string>>} */
const CHECK_MESSAGES = {
  pending: 'Checking shape',
  valid: 'Shape check passed',
  invalid: 'Shape check failed',
  error: 'Shape could not be checked'
}

// Announced as an 'action' so a run of quick changes collapses to the latest message,
// and so the failure hint's own ambient announcement yields rather than repeating it.
/**
 * @param {PluginServices['announce'] | undefined} announce
 * @param {CheckState} state - the settled check state
 */
const announceCheck = (announce, { status, result, slow, afterPending }) => {
  if (result?.announcement) {
    announce?.(result.announcement, 'action')
  } else if (status === 'pending') {
    if (slow) {
      announce?.(CHECK_MESSAGES.pending, 'action')
    }
  } else if (afterPending) {
    // Cast: an invalid check always has a result
    announce?.(
      (status === 'invalid' &&
        /** @type {ValidationResult} */ (result).reason) ||
        CHECK_MESSAGES[status],
      'action'
    )
  } else {
    // Settled straight away
  }
}

// Applies each settled commit-level check (validation/commitChecks.js). Only the
// latest revision ever reaches here, so a stale reply can't change the Done gate.
/**
 * @param {object} params
 * @param {DrawAdapter} params.draw
 * @param {Dispatch} params.dispatch
 * @param {(payload: GeometryInvalidPayload) => void} params.emitGeometryInvalid
 * @param {PluginServices['announce']} [params.announce]
 * @returns {(state: CheckState) => void}
 */
const createCheckStateHandler =
  ({ draw, dispatch, emitGeometryInvalid, announce }) =>
  (state) => {
    const { status, result, context, feature } = state
    const valid = status === 'valid'
    // A slow check is the same pending check, now shown as "Checking…"
    dispatch(
      state.slow
        ? { type: 'SET_CHECK_SLOW' }
        : { type: 'SET_VALIDATION_STATUS', payload: status }
    )
    announceCheck(announce, state)
    // A shape finished while its check is pending is held until it settles (see
    // createFinishHandlers).
    applyCanFinish(draw, dispatch, state)
    if (status === 'pending' || status === 'error') {
      return
    }
    // The invalid stroke is committed-validity-driven in edit mode only; in draw mode the
    // adapters drive it live from the displayed geometry (placed vertices + cursor).
    if (isEditMode(draw.getMode())) {
      draw.setInvalid?.(!valid)
    }
    // edit-start is the baseline check on opening a feature, not a change the user made
    if (!valid && context?.phase !== 'edit-start') {
      // Cast: an invalid check always has a result
      const { reason, source, announcement } = /** @type {ValidationResult} */ (
        result
      )
      emitGeometryInvalid({
        reason,
        source,
        announcement,
        ...context,
        feature: stripInternalProperties(feature)
      })
    }
  }

// Finishing a new shape: created when its check passes, otherwise reopened in edit mode —
// as is a shape whose passing onGeometryFinish result asks to reopen it. A shape finished
// while its check is pending is held until it settles, with Done reading "Checking…" — for
// a point, Done shows just for that.
/**
 * @param {Pick<EventsContext, 'appState' | 'appConfig' | 'mapState' | 'eventBus'> & {
 *   draw: DrawAdapter,
 *   dispatch: Dispatch,
 *   resetState: () => void
 * }} params
 * @returns {{
 *   onCreate: (feature: DrawFeature) => void,
 *   onCheckSettled: (state: CheckState) => void,
 *   onEditFinish: (feature: DrawFeature) => void
 * }}
 */
function createFinishHandlers({
  appState,
  appConfig,
  mapState,
  draw,
  dispatch,
  eventBus,
  resetState
}) {
  const checks = getCommitChecks(draw)

  /** @param {DrawFeature} feature */
  const createFeature = (feature) => {
    const finished = completeFeature({ draw, mapState, resetState }, feature)
    eventBus.emit(CREATED_EVENT, stripInternalProperties(finished))
  }

  /**
   * @param {string} featureId
   * @param {string | undefined} geometryType
   */
  const reopenFeature = (featureId, geometryType) => {
    pendingCreateIds.set(draw, featureId)
    setTimeout(
      () =>
        enterEditMode(
          { draw, appState, appConfig, mapState, dispatch, eventBus },
          featureId,
          geometryType
        ),
      0
    )
  }

  // A passing result creates the shape, unless its onGeometryFinish result asked to reopen it,
  // valid. Finishing it again, unchanged, creates it from that same result.
  /**
   * @param {DrawFeature} feature
   * @param {CheckState} state - the settled check state
   */
  const createOrReopenFeature = (feature, state) => {
    const shouldReopen =
      state.context?.phase === 'create' &&
      !!getPassingFinishResult(draw, state, feature)?.reopen
    if (shouldReopen) {
      reopenFeature(feature.id, feature.geometry?.type)
    } else {
      createFeature(feature)
    }
  }

  // The map leaves draw mode; Done stays, disabled and reading "Checking…" once the check is slow
  /** @param {string} featureId */
  const holdFeature = (featureId) => {
    checks.hold(featureId)
    dispatch({ type: 'SET_HOLDING', payload: true })
    setTimeout(() => draw.changeMode('disabled'), 0)
  }

  // A shape can be finished by the Done button OR a map gesture (double-click, clicking
  // the first vertex, Enter), so the latest check is re-applied here — a shape without a
  // passing check must never be finalised. A passing or still-pending result for this
  // same geometry is reused, so finishing doesn't repeat a server call; otherwise (a
  // point, which has no commits before it's created, a failed result, or a finishing check
  // — see needsFinishCheck) the shape is checked now with phase 'create'.
  /**
   * @param {DrawFeature} feature
   * @returns {CheckState}
   */
  const checkFinishedFeature = (feature) => {
    const { status, feature: checkedFeature } = checks.state
    const isReusable =
      (status === 'valid' || status === 'pending') &&
      isSameGeometry(checkedFeature, feature) &&
      !needsFinishCheck(draw, checks.state)
    if (!isReusable) {
      // Cast: a new shape is finished in a draw mode
      checks.run({
        feature,
        context: {
          phase: 'create',
          mode: /** @type {string} */ (draw.getMode())
        },
        consumerCheck: finishValidatorFor(draw)
      })
    }
    return checks.state
  }

  /** @param {DrawFeature} feature */
  const finishFeature = (feature) => {
    const state = checkFinishedFeature(feature)
    if (state.status === 'valid') {
      createOrReopenFeature(feature, state)
    } else if (state.status === 'pending') {
      holdFeature(feature.id)
    } else {
      reopenFeature(feature.id, feature.geometry?.type)
    }
  }

  return {
    onCreate: finishFeature,
    // A held shape is created once its check passes, or reopened in edit mode. A result that
    // needs a finishing check, unknown until the pending check settled, is checked again.
    onCheckSettled: (state) => {
      const heldId = checks.heldId
      if (heldId === undefined || state.status === 'pending') {
        return
      }
      checks.release()
      // Cast: a held shape stays in draw's store until a new session or a cancel discards it, and draw's
      // features have string IDs
      const finished = /** @type {DrawFeature} */ (draw.get(heldId))
      if (needsFinishCheck(draw, state)) {
        finishFeature(finished)
      } else if (state.status === 'valid') {
        createOrReopenFeature(finished, state)
      } else {
        reopenFeature(heldId, finished?.geometry?.type)
      }
    },
    onEditFinish: (feature) => {
      const finished = completeFeature({ draw, mapState, resetState }, feature)
      // A shape that was drawn-then-fixed reports as a creation, not an edit.
      if (pendingCreateIds.get(draw) === feature.id) {
        pendingCreateIds.delete(draw)
        eventBus.emit(CREATED_EVENT, stripInternalProperties(finished))
      } else {
        eventBus.emit('draw:edited', stripInternalProperties(finished))
      }
    }
  }
}

// Done, and finishing an edit: pressed while editing with a check pending, Done waits for
// that check (see editFinishRevisions above) instead of finishing straight away. With an
// onGeometryFinish, or a result asking for recheckOnFinish, the shape is checked again first,
// with phase 'edit-finish' — straight away for onGeometryFinish, which decides on its own.
/**
 * @param {object} params
 * @param {DrawAdapter} params.draw
 * @param {Dispatch} params.dispatch
 * @returns {{ handleDone: () => void, onEditCheckSettled: (state: CheckState) => void }}
 */
function createEditFinishHandlers({ draw, dispatch }) {
  const checks = getCommitChecks(draw)

  /** @param {number} revision - the revision of the check to wait for */
  const waitFor = (revision) => {
    editFinishRevisions.set(draw, revision)
    dispatch({ type: 'SET_HOLDING', payload: true })
  }

  /** @param {CheckState} state - the latest check state */
  const finishEdit = (state) => {
    if (state.status === 'pending' && !draw._finishValidator) {
      waitFor(state.revision)
      return
    }
    if (!needsFinishCheck(draw, state)) {
      draw.done()
      return
    }
    // Casts: an edit session starts by checking the feature (phase 'edit-start'), so the state has a
    // feature, and the mode is an edit mode
    checks.run({
      feature: /** @type {CheckFeature} */ (state.feature),
      context: {
        phase: 'edit-finish',
        mode: /** @type {string} */ (draw.getMode())
      },
      consumerCheck: finishValidatorFor(draw)
    })
    const next = checks.state
    if (next.status === 'pending') {
      waitFor(next.revision)
    } else if (next.status === 'valid') {
      draw.done()
    } else {
      dispatch({ type: 'SET_HOLDING', payload: false })
    }
  }

  return {
    handleDone: () => {
      if (isEditMode(draw.getMode())) {
        finishEdit(checks.state)
        return
      }
      draw.done()
    },
    onEditCheckSettled: (state) => {
      if (!editFinishRevisions.has(draw)) {
        return
      }
      const isAwaitedCheck = editFinishRevisions.get(draw) === state.revision
      if (isAwaitedCheck && state.status === 'pending') {
        return
      }
      editFinishRevisions.delete(draw)
      if (isAwaitedCheck && state.status === 'valid') {
        finishEdit(state)
        return
      }
      dispatch({ type: 'SET_HOLDING', payload: false })
    }
  }
}

/**
 * @param {Omit<EventsContext, 'buttonConfig' | 'hints'> & {
 *   emitGeometryInvalid: (payload: GeometryInvalidPayload) => void,
 *   resetState: () => void
 * }} params
 */
function createHandlers({
  appState,
  appConfig,
  mapState,
  pluginState,
  mapProvider,
  eventBus,
  emitGeometryInvalid,
  announce,
  resetState
}) {
  // Cast: attachEvents is called only once the draw adapter is loaded
  const { draw } = /** @type {DrawReadyMapProvider} */ (mapProvider)
  const { feature, tempFeature } = pluginState
  const { dispatch } = pluginState
  const checks = getCommitChecks(draw)

  return {
    ...createEditFinishHandlers({ draw, dispatch }),
    handleCancel: () => {
      const mode = draw.getMode()
      const isEditing = isEditMode(mode) && !!tempFeature?.id
      const isReopened =
        isEditing && pendingCreateIds.get(draw) === tempFeature.id
      // A new shape that's finished but not yet created (held, or reopened for fixing) has
      // no earlier version to restore, so it's discarded
      const unfinishedId =
        checks.heldId ?? (isReopened ? tempFeature.id : undefined)
      // Cast: a session sets feature and tempFeature together, so an edit has the feature as it was
      if (isEditing && !isReopened) {
        draw.add(/** @type {Feature} */ (feature))
      }
      pendingCreateIds.delete(draw)
      checks.release()
      draw.cancel()
      // Cast: draw's features have string IDs
      if (unfinishedId !== undefined) {
        draw.delete(/** @type {string} */ (unfinishedId))
      }
      resetState()
      eventBus.emit('draw:cancelled', stripInternalProperties(feature))
    },
    handleUndo: () => draw.undo(),
    handleDeleteVertex: () => draw.deleteVertex(),
    handleSnap: () => {
      pluginState.dispatch({ type: 'TOGGLE_SNAP' })
      draw.setSnapEnabled(!pluginState.snap)
    },
    onCancel: () => {
      checks.reset()
    },
    ...createFinishHandlers({
      appState,
      appConfig,
      mapState,
      draw,
      dispatch,
      eventBus,
      resetState
    }),
    ...createVertexSelectionHandlers({
      draw,
      pluginState,
      mapProvider,
      eventBus
    }),
    /** @param {number} undoStackLength */
    onUndoChange: (undoStackLength) => {
      pluginState.dispatch({
        type: 'SET_UNDO_STACK_LENGTH',
        payload: undoStackLength
      })
    },
    /** @param {DrawFeature} updatedFeature */
    onUpdate: (updatedFeature) => {
      eventBus.emit('draw:updated', stripInternalProperties(updatedFeature))
    },
    /** @param {AdapterEventMap['geometrychange']} event */
    onGeometryChange: (event) => {
      // Only commit-level changes carry a `phase` ('change').
      // Preview events (e.g. split's live preview) have none and are ignored.
      if (!event?.phase) {
        return
      }

      // A commit that lands after the session has ended (the adapters defer them a tick)
      // is dropped rather than calling onGeometryChange.
      const mode = draw.getMode()
      if (!isCheckedMode(mode)) {
        return
      }

      // Rules only gate the Done button — never revert. A shape can pass through
      // interim invalid states while being built or reshaped. The result is applied
      // by the check-state handler once it settles.
      // Cast: isCheckedMode says the mode is set
      checks.run({
        feature: event.feature,
        context: /** @type {CheckContext} */ ({
          phase: event.phase,
          vertexIndex: event.vertexIndex,
          mode
        }),
        consumerCheck: draw._commitValidator
      })
    },
    // A vertex placement was rejected (placement rule or user callback veto). Surface it
    // on the public bus with phase 'place', and as a hint toast, so the reason is visible.
    /** @param {PlacementBlockedEvent} event */
    onPlacementBlocked: (event) => {
      if (event.announcement) {
        announce?.(event.announcement, 'action')
      }
      emitGeometryInvalid({
        ...event,
        feature: stripInternalProperties(event.feature)
      })
    },
    // Live (mid-drag) validity flip while editing — the displayed shape is exactly
    // what Done finishes there, so it gates the Done button in real time alongside
    // the commit-level check. Emitted by the adapters' edit wiring only, on flips only.
    /** @param {AdapterEventMap['validitychange']} event */
    onValidityChange: (event) => {
      pluginState.dispatch({ type: 'SET_PREVIEW_VALID', payload: event.valid })
    },
    // Live placement-veto flip while drawing — gates the Add point button so it
    // never looks active when a tap would be rejected.
    /** @param {AdapterEventMap['canplacechange']} event */
    onCanPlaceChange: (event) => {
      pluginState.dispatch({
        type: 'SET_CAN_ADD_POINT',
        payload: event.canPlace
      })
    },
    // The mode's interface type changed (device switch mid-draw, or the final
    // value on mode exit) — relay so the app can sync appState.interfaceType.
    /** @param {AdapterEventMap['interfacetypechange']} event */
    onInterfaceTypeChange: (event) => {
      eventBus.emit('draw:interfacetypechange', {
        interfaceType: event.interfaceType
      })
    }
  }
}

/** @typedef {ReturnType<typeof createHandlers>} DrawHandlers */

/**
 * @param {Record<string, RegisteredButton>} buttonConfig - the plugin's buttons
 * @param {DrawHandlers} handlers
 */
function attachButtonHandlers(buttonConfig, handlers) {
  const { drawDone, drawCancel, drawUndo, drawDeletePoint, drawSnap } =
    buttonConfig
  drawDone.onClick = handlers.handleDone
  drawCancel.onClick = handlers.handleCancel
  drawUndo.onClick = handlers.handleUndo
  if (drawDeletePoint) {
    drawDeletePoint.onClick = handlers.handleDeleteVertex
  }
  if (drawSnap) {
    drawSnap.onClick = handlers.handleSnap
  }
}

/**
 * @param {DrawAdapter} draw
 * @param {DrawHandlers} handlers
 */
function attachDrawEvents(draw, handlers) {
  draw.on(ADAPTER_EVENTS.CREATE, handlers.onCreate)
  draw.on(ADAPTER_EVENTS.EDIT_FINISH, handlers.onEditFinish)
  draw.on(ADAPTER_EVENTS.CANCEL, handlers.onCancel)
  draw.on(ADAPTER_EVENTS.VERTEX_SELECTION, handlers.onVertexSelection)
  draw.on(ADAPTER_EVENTS.VERTEX_CHANGE, handlers.onVertexChange)
  draw.on(ADAPTER_EVENTS.UNDO_CHANGE, handlers.onUndoChange)
  draw.on(ADAPTER_EVENTS.UPDATE, handlers.onUpdate)
  draw.on(ADAPTER_EVENTS.GEOMETRY_CHANGE, handlers.onGeometryChange)
  draw.on(ADAPTER_EVENTS.PLACEMENT_BLOCKED, handlers.onPlacementBlocked)
  draw.on(ADAPTER_EVENTS.VALIDITY_CHANGE, handlers.onValidityChange)
  draw.on(ADAPTER_EVENTS.CAN_PLACE_CHANGE, handlers.onCanPlaceChange)
  draw.on(ADAPTER_EVENTS.INTERFACE_TYPE_CHANGE, handlers.onInterfaceTypeChange)
}

/** @param {Record<string, RegisteredButton>} buttonConfig - the plugin's buttons */
function detachButtonHandlers(buttonConfig) {
  const { drawDone, drawCancel, drawUndo, drawDeletePoint, drawSnap } =
    buttonConfig
  drawDone.onClick = null
  drawCancel.onClick = null
  drawUndo.onClick = null
  if (drawDeletePoint) {
    drawDeletePoint.onClick = null
  }
  if (drawSnap) {
    drawSnap.onClick = null
  }
}

/**
 * @param {DrawAdapter} draw
 * @param {DrawHandlers} handlers
 */
function detachDrawEvents(draw, handlers) {
  draw.off(ADAPTER_EVENTS.CREATE, handlers.onCreate)
  draw.off(ADAPTER_EVENTS.EDIT_FINISH, handlers.onEditFinish)
  draw.off(ADAPTER_EVENTS.CANCEL, handlers.onCancel)
  draw.off(ADAPTER_EVENTS.VERTEX_SELECTION, handlers.onVertexSelection)
  draw.off(ADAPTER_EVENTS.VERTEX_CHANGE, handlers.onVertexChange)
  draw.off(ADAPTER_EVENTS.UNDO_CHANGE, handlers.onUndoChange)
  draw.off(ADAPTER_EVENTS.UPDATE, handlers.onUpdate)
  draw.off(ADAPTER_EVENTS.GEOMETRY_CHANGE, handlers.onGeometryChange)
  draw.off(ADAPTER_EVENTS.PLACEMENT_BLOCKED, handlers.onPlacementBlocked)
  draw.off(ADAPTER_EVENTS.VALIDITY_CHANGE, handlers.onValidityChange)
  draw.off(ADAPTER_EVENTS.CAN_PLACE_CHANGE, handlers.onCanPlaceChange)
  draw.off(ADAPTER_EVENTS.INTERFACE_TYPE_CHANGE, handlers.onInterfaceTypeChange)
}

/**
 * Attaches the button handlers, the adapter event handlers and the check-state handler.
 *
 * @param {EventsContext} params
 * @returns {() => void} detaches them again
 */
export function attachEvents({
  appState,
  appConfig,
  mapState,
  pluginState,
  mapProvider,
  buttonConfig,
  eventBus,
  hints,
  announce
}) {
  // Cast: DrawInit calls this only once the draw adapter is loaded
  const { draw } = /** @type {DrawReadyMapProvider} */ (mapProvider)
  const resetState = () => {
    pluginState.dispatch({ type: 'SET_MODE', payload: null })
    pluginState.dispatch({
      type: 'SET_FEATURE',
      payload: { feature: null, tempFeature: null }
    })
    // Release MapControls' D-pad back to panning the map whenever a draw/edit
    // session ends — a stale claim here would silently hijack it for good.
    mapProvider.activeMoveTarget = null
    // Ends the check session too, so a reply still in flight is dropped, along with any
    // Done that was waiting on it.
    getCommitChecks(draw).reset()
    editFinishRevisions.delete(draw)
  }
  const emitGeometryInvalid = createGeometryInvalidEmitter(eventBus, hints)
  const handlers = createHandlers({
    appState,
    appConfig,
    mapState,
    pluginState,
    mapProvider,
    eventBus,
    emitGeometryInvalid,
    announce,
    resetState
  })
  const checks = getCommitChecks(draw)
  const applyCheckState = createCheckStateHandler({
    draw,
    dispatch: pluginState.dispatch,
    emitGeometryInvalid,
    announce
  })
  checks.setOnSettle((state) => {
    applyCheckState(state)
    handlers.onCheckSettled(state)
    handlers.onEditCheckSettled(state)
  })
  attachButtonHandlers(buttonConfig, handlers)
  attachDrawEvents(draw, handlers)
  return () => {
    checks.setOnSettle(null)
    detachButtonHandlers(buttonConfig)
    detachDrawEvents(draw, handlers)
  }
}
