import {
  validateGeometry,
  normaliseResult,
  withSource
} from './validateGeometry.js'
import { COMMIT_RULES } from './rules.js'
import { logger } from '../../../../src/services/logger.js'
import { stripInternalProperties } from '../utils/stripInternalProperties.js'

/** @import { Position } from 'geojson' */
/** @import { EventBus } from '../../../../src/types.js' */
/** @import { GeometryChangeEvent } from '../adapterEvents.js' */
/** @import { DrawPluginOptions, GeometryCheckReturn } from '../index.js' */
/**
 * @import {
 *   CheckFeature, CheckGeometry, CheckSettlement, CheckState, CheckStatus, CommitCheckRun, CommitChecks,
 *   ConsumerCheck, DrawAdapter, RawCheckResult, ValidationResult
 * } from '../types.js'
 */

/**
 * The session callbacks startCheckSession installs.
 *
 * @typedef {Pick<DrawPluginOptions, 'onGeometryPreview' | 'onGeometryChange' | 'onGeometryFinish'>}
 *   CheckSessionCallbacks
 */

/** @type {CheckState} */
const IDLE = {
  revision: 0,
  status: 'idle',
  result: null,
  feature: null,
  context: null,
  slow: false,
  afterPending: false,
  lastResultStatus: null
}

// How long an async check runs before it counts as slow: Done reads "Checking…" and the
// check is announced. A quicker reply settles without either.
export const SLOW_CHECK_MS = 300

/**
 * Whether a value is a Promise or another thenable. The cast lets it read `then` from any value; a value
 * without one gives undefined.
 *
 * @param {unknown} value
 * @returns {value is PromiseLike<unknown>}
 */
const isThenable = (value) =>
  typeof (
    /** @type {{ then?: unknown } | null | undefined} */ (value)?.then
  ) === 'function'

/**
 * @param {ValidationResult} result
 * @returns {CheckStatus}
 */
const statusFor = (result) => (result.valid ? 'valid' : 'invalid')

/** @type {Set<CheckStatus | null>} */
const BLOCKING_STATUSES = new Set(['invalid', 'error'])

/**
 * Calls the consumer's callback and reports its outcome. A plain return value goes to `onResult`
 * straight away. For a Promise, `onPending` is called first, and `onResult` once it resolves. Whatever
 * the callback throws or rejects with goes to `onError`.
 *
 * @param {Object} params
 * @param {ConsumerCheck} params.consumerCheck
 * @param {GeometryChangeEvent} params.event
 * @param {{ signal: AbortSignal, revision: number }} params.options
 * @param {(value: RawCheckResult) => void} params.onResult
 * @param {(error: unknown) => void} params.onError
 * @param {() => void} params.onPending
 */
const callConsumerCheck = ({
  consumerCheck,
  event,
  options,
  onResult,
  onError,
  onPending
}) => {
  /** @type {GeometryCheckReturn | Promise<GeometryCheckReturn>} */
  let output
  try {
    output = consumerCheck(event, options)
  } catch (error) {
    onError(error)
    return
  }

  if (!isThenable(output)) {
    onResult(output)
    return
  }

  onPending()
  output.then(onResult, onError)
}

// Whether the shape can be finished (the Done button and the map's finish gestures). While a
// check is pending, Done keeps the state from the last callback result, so a shape that
// failed can't be finished in the gap before the next result. With no earlier result, it can
// — except an existing feature opened by editFeature, which may already be invalid, so it
// waits for its 'edit-start' check rather than showing Done enabled and then disabled.
/**
 * @param {Pick<CheckState, 'status' | 'lastResultStatus' | 'context'>} state
 * @returns {boolean}
 */
export const canFinishCheck = ({ status, lastResultStatus, context }) =>
  status === 'valid' ||
  (status === 'pending' &&
    context?.phase !== 'edit-start' &&
    !BLOCKING_STATUSES.has(lastResultStatus))

/**
 * Runs the commit-level check for each committed change: the built-in COMMIT_RULES first,
 * synchronously, then the consumer's callback, which may return a Promise: `onGeometryChange`,
 * or `onGeometryFinish` when a shape is finished.
 *
 * Every run gets a new revision and aborts the previous run's signal. A result only
 * settles if its revision is still the latest, so a slow reply for an older shape can
 * never overwrite the verdict for the current one. `onSettle(state)` fires for each
 * settled state, including 'pending' as soon as an async check starts, and 'pending' again
 * with `slow: true` once it has run for SLOW_CHECK_MS. A result that follows a slow
 * 'pending' state for the same revision has `afterPending: true`.
 *
 * Every state carries `lastResultStatus`: the status of the last result from the consumer's
 * callback (onGeometryChange, or onGeometryFinish, which runs through here too), whatever its
 * revision. The built-in rules' results don't count, so a shape that has just reached its
 * minimum vertices isn't held back by them. A superseded check never settles, so never counts.
 *
 * A finished shape waiting on the latest check can be held (`hold`), and is released when
 * that check settles or the session ends — `reset` returns its id, so it can be discarded.
 *
 * Lives per draw adapter (see getCommitChecks) rather than in events.js's handlers,
 * which are rebuilt on every plugin state change.
 *
 * States: 'idle' | 'pending' | 'valid' | 'invalid' | 'error'
 *
 * @returns {CommitChecks}
 */
export const createCommitChecks = () => {
  let revision = 0
  /** @type {number | null} */
  let slowRevision = null
  /** @type {number | null} */
  let slowTimer = null
  /** @type {AbortController | null} */
  let abortController = null
  let latest = IDLE
  /** @type {((state: CheckState) => void) | null} */
  let onSettle = null
  /** @type {{ id: string, revision: number } | null} */
  let held = null

  const abortPending = () => {
    abortController?.abort()
    abortController = null
    // Cast: clearTimeout ignores null, which the DOM types do not allow
    clearTimeout(/** @type {number | undefined} */ (slowTimer))
  }

  /**
   * @param {number} rev - the revision the state is for; ignored unless it is the latest
   * @param {CheckSettlement} next
   * @param {{ fromCallback?: boolean }} [options] - fromCallback: the state is a result from the
   *   consumer's callback
   */
  const settle = (rev, next, { fromCallback = false } = {}) => {
    if (rev !== revision) {
      return
    }
    const lastResultStatus = fromCallback
      ? next.status
      : latest.lastResultStatus
    if (next.status !== 'pending') {
      abortController = null
      // Cast: clearTimeout ignores null, which the DOM types do not allow
      clearTimeout(/** @type {number | undefined} */ (slowTimer))
    }
    const slow = !!next.slow
    const afterPending = next.status !== 'pending' && slowRevision === rev
    slowRevision = slow ? rev : null
    latest = { ...next, revision: rev, slow, afterPending, lastResultStatus }
    onSettle?.(latest)
  }

  return {
    get state() {
      return latest
    },

    setOnSettle(fn) {
      onSettle = fn
    },

    // The finished shape held for the latest check, if any
    get heldId() {
      return held?.revision === revision ? held.id : undefined
    },

    hold(featureId) {
      held = { id: featureId, revision }
    },

    release() {
      held = null
    },

    /**
     * @param {CommitCheckRun} params
     */
    run({ feature, context, consumerCheck, rules = COMMIT_RULES }) {
      abortPending()
      revision++
      const rev = revision
      const base = { feature, context }

      const builtIn = validateGeometry(feature, context, { rules })
      if (!builtIn.valid || typeof consumerCheck !== 'function') {
        settle(rev, { ...base, status: statusFor(builtIn), result: builtIn })
        return
      }

      abortController = new AbortController()
      callConsumerCheck({
        consumerCheck,
        // Cast: the callback's event is the feature with its context, as GeometryChangeEvent describes
        event: /** @type {GeometryChangeEvent} */ ({ feature, ...context }),
        options: { signal: abortController.signal, revision: rev },
        onResult: (value) => {
          const result = withSource(normaliseResult(value), 'callback')
          settle(
            rev,
            { ...base, status: statusFor(result), result },
            { fromCallback: true }
          )
        },
        onError: (error) => {
          // A superseded check rejecting (e.g. on its aborted signal) isn't a failure
          if (rev !== revision) {
            return
          }
          logger.warn(`[draw] geometry check failed (${context?.phase})`, error)
          settle(
            rev,
            {
              ...base,
              status: 'error',
              result: { valid: false, reason: null, source: 'callback' },
              error
            },
            { fromCallback: true }
          )
        },
        onPending: () => {
          /** @type {CheckSettlement} */
          const pending = { ...base, status: 'pending', result: null }
          settle(rev, pending)
          slowTimer = setTimeout(
            () => settle(rev, { ...pending, slow: true }),
            SLOW_CHECK_MS
          )
        }
      })
    },

    // Ends the session: aborts any check in flight and drops whatever it returns. Returns
    // the id of a shape that was held for it, which nothing will now create.
    reset() {
      const heldId = held?.revision === revision ? held.id : undefined
      abortPending()
      revision++
      latest = IDLE
      held = null
      return heldId
    }
  }
}

/** @type {WeakMap<DrawAdapter, CommitChecks>} */
const checksByDraw = new WeakMap()

/**
 * One controller per draw adapter, so each map on a page keeps its own revisions.
 *
 * @param {DrawAdapter} draw
 * @returns {CommitChecks}
 */
export const getCommitChecks = (draw) => {
  let checks = checksByDraw.get(draw)
  if (!checks) {
    checks = createCommitChecks()
    checksByDraw.set(draw, checks)
  }
  return checks
}

// Ring closure differs between a placed-vertices commit (open ring) and the finished
// feature (closed ring), so the closing coordinate is ignored when comparing.
/**
 * @param {Position[]} ring
 * @returns {Position[]}
 */
const openRing = (ring) => {
  const first = ring[0]
  const last = ring[ring.length - 1]
  return ring.length > 1 && first[0] === last[0] && first[1] === last[1]
    ? ring.slice(0, -1)
    : ring
}

/**
 * @param {CheckGeometry} geometry
 * @returns {unknown}
 */
const comparableCoords = (geometry) =>
  // Cast: a Polygon's coordinates are rings of positions
  geometry.type === 'Polygon'
    ? /** @type {Position[][]} */ (geometry.coordinates).map(openRing)
    : geometry.coordinates

/**
 * Whether two features have the same geometry, ignoring a ring's closing position.
 *
 * @param {CheckFeature | null | undefined} a
 * @param {CheckFeature | null | undefined} b
 * @returns {boolean}
 */
export const isSameGeometry = (a, b) => {
  const geomA = a?.geometry
  const geomB = b?.geometry
  if (!geomA || !geomB || geomA.type !== geomB.type) {
    return false
  }
  return (
    JSON.stringify(comparableCoords(geomA)) ===
    JSON.stringify(comparableCoords(geomB))
  )
}

/**
 * Starts a draw/edit session's checks: installs the session's callbacks on the
 * adapter and ends any previous session's check. A per-call callback replaces the
 * plugin-level one. A shape still waiting on that check is discarded, as Cancel would.
 *
 *   - `draw._previewValidator` — onGeometryPreview, read by the adapters for the
 *     'preview' and 'place' phases
 *   - `draw._commitValidator`  — onGeometryChange, read by events.js for committed changes
 *   - `draw._finishValidator`  — onGeometryFinish, read by events.js when a shape is finished
 *
 * @param {DrawAdapter} draw
 * @param {CheckSessionCallbacks} [options] - the session's own callbacks
 * @param {CheckSessionCallbacks} [pluginConfig] - the plugin-level callbacks
 * @param {EventBus | null} [eventBus] - announces a discarded shape with draw:cancelled
 */
export const startCheckSession = (
  draw,
  options = {},
  pluginConfig = {},
  eventBus = null
) => {
  draw._previewValidator =
    options.onGeometryPreview ?? pluginConfig.onGeometryPreview
  draw._commitValidator =
    options.onGeometryChange ?? pluginConfig.onGeometryChange
  draw._finishValidator =
    options.onGeometryFinish ?? pluginConfig.onGeometryFinish
  const heldId = getCommitChecks(draw).reset()
  if (heldId !== undefined) {
    const discarded = draw.get(heldId)
    draw.delete(heldId)
    eventBus?.emit('draw:cancelled', stripInternalProperties(discarded))
  }
}
