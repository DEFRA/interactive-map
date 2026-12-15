import {
  COMMIT_RULES,
  PLACE_RULES,
  PREVIEW_RULES,
  MIN_VERTICES
} from './rules.js'

/** @import { Position } from 'geojson' */
/** @import { GeometryChangeEvent } from '../adapterEvents.js' */
/** @import { OnGeometryPreview } from '../index.js' */
/**
 * @import {
 *   CheckContext, CheckFeature, GeometryRule, PlacementBlockedEvent, RawCheckResult, ValidationResult
 * } from '../types.js'
 */

/**
 * Normalise a rule / callback result into `{ valid, reason, announcement?, recheckOnFinish?, reopen?, properties? }`.
 *
 * Supports three return shapes so a user `onGeometryPreview`/`onGeometryChange` callback can stay
 * terse:
 *   - `true`  / `undefined`  → valid
 *   - `false`                → invalid (no reason)
 *   - `{ valid, reason, announcement, recheckOnFinish, reopen, properties }` → passed through
 *
 * @param {RawCheckResult} result - what the rule or callback returned
 * @returns {ValidationResult}
 */
export const normaliseResult = (result) => {
  if (result === undefined || result === true) {
    return { valid: true }
  }
  if (result === false) {
    return { valid: false, reason: null }
  }
  const { valid, reason, announcement, recheckOnFinish, reopen, properties } =
    result
  const isValid = valid !== false
  return {
    valid: isValid,
    reason,
    ...(announcement && { announcement }),
    ...(recheckOnFinish && { recheckOnFinish: true }),
    // Only a passing result can ask to reopen: a failing new shape reopens anyway. Acted on
    // only when a new shape is finished (see createFinishHandlers in events.js).
    ...(isValid && reopen && { reopen: true }),
    // Only a passing result can add properties: an invalid shape isn't finished. Their shape
    // is checked when they're merged (see mergeFeatureProperties), which warns if it's wrong.
    ...(isValid && properties != null && { properties })
  }
}

/**
 * Marks a failure with who gave it: a built-in rule ('rules') or the consumer ('callback')
 *
 * @param {ValidationResult} result
 * @param {'rules' | 'callback'} source
 * @returns {ValidationResult}
 */
export const withSource = (result, source) =>
  result.valid ? result : { ...result, source }

/**
 * Validate an in-progress geometry against the default rules and an optional user
 * callback. Rules run first and short-circuit on the first failure; the callback
 * runs last. Gates the Done button only — never reverts a vertex change.
 *
 * @param {CheckFeature} feature - current GeoJSON feature
 * @param {CheckContext} [context] - { phase, vertexIndex, mode }
 * @param {object} [config]
 * @param {GeometryRule[]} [config.rules] - defaults to COMMIT_RULES; called as rule(feature, context)
 * @param {OnGeometryPreview | null} [config.onGeometryPreview]
 *   - user callback, called as onGeometryPreview({ feature, ...context }) — a single
 *   event object, unlike the internal rules above, matching the shape of the
 *   PLACEMENT_BLOCKED adapter event
 * @returns {ValidationResult}
 */
export const validateGeometry = (feature, context = {}, config = {}) => {
  const { rules = COMMIT_RULES, onGeometryPreview } = config

  for (const rule of rules) {
    const result = normaliseResult(rule(feature, context))
    if (!result.valid) {
      return withSource(result, 'rules')
    }
  }

  if (typeof onGeometryPreview === 'function') {
    // Cast: the callback's event is the feature with its context, as GeometryChangeEvent describes
    return withSource(
      normaliseResult(
        onGeometryPreview(
          /** @type {GeometryChangeEvent} */ ({ feature, ...context })
        )
      ),
      'callback'
    )
  }

  return { valid: true }
}

/**
 * Validate a candidate vertex placement against the placement rules and the same
 * optional user callback. A failure means the vertex is rejected outright and
 * never appears. The callback receives `context.phase === 'place'`.
 *
 * @param {CheckFeature} feature - candidate GeoJSON feature (placed vertices + new point)
 * @param {CheckContext} [context] - { vertexIndex, mode }; phase is forced to 'place'
 * @param {object} [config]
 * @param {GeometryRule[]} [config.rules] - defaults to PLACE_RULES
 * @param {OnGeometryPreview | null} [config.onGeometryPreview] - user callback
 * @returns {ValidationResult}
 */
export const validatePlacement = (feature, context = {}, config = {}) => {
  const { rules = PLACE_RULES, onGeometryPreview } = config
  return validateGeometry(
    feature,
    { ...context, phase: 'place' },
    { rules, onGeometryPreview }
  )
}

export const MODE_BY_GEOMETRY = {
  Polygon: 'draw_polygon',
  LineString: 'draw_line'
}

/**
 * The PLACEMENT_BLOCKED payload for a vetoed placement.
 *
 * @param {CheckFeature} feature - candidate GeoJSON feature
 * @param {ValidationResult} result - the failed validatePlacement result
 * @param {{ mode: string, vertexIndex: number }} context
 * @returns {PlacementBlockedEvent}
 */
export const toPlacementBlocked = (
  feature,
  { reason, source, announcement },
  { mode, vertexIndex }
) => ({
  feature,
  reason: reason ?? null,
  source,
  ...(announcement && { announcement }),
  phase: 'place',
  mode,
  vertexIndex
})

/**
 * Attempt to place a vertex — shared by both adapters. Builds the candidate
 * geometry, validates it, and on a veto returns the PLACEMENT_BLOCKED payload
 * for the caller to emit.
 *
 * @param {object} params
 * @param {Position[]} params.placed - committed vertex coordinates
 * @param {Position} params.point - the coordinate about to be placed
 * @param {'Polygon'|'LineString'} params.geometryType
 * @param {OnGeometryPreview | null} [params.onGeometryPreview] - user callback
 * @returns {{ valid: true } | { valid: false, blocked: PlacementBlockedEvent }}
 */
export const attemptPlacement = ({
  placed,
  point,
  geometryType,
  onGeometryPreview
}) => {
  const candidate = [...placed, point]
  const geometry =
    geometryType === 'Polygon'
      ? { type: 'Polygon', coordinates: [candidate] }
      : { type: 'LineString', coordinates: candidate }
  const feature = { type: 'Feature', geometry, properties: {} }
  const mode = MODE_BY_GEOMETRY[geometryType]
  const vertexIndex = placed.length
  const result = validatePlacement(
    feature,
    { mode, vertexIndex },
    { onGeometryPreview }
  )
  if (result.valid) {
    return { valid: true }
  }
  return {
    valid: false,
    blocked: toPlacementBlocked(feature, result, { mode, vertexIndex })
  }
}

/**
 * Validate the displayed (in-progress) geometry that drives the live invalid
 * stroke: the placed vertices plus the current cursor point. The built-in live
 * rules (self-intersection/area) are meaningless below the geometry type's
 * minimum vertex count — there isn't a real ring/line yet — so they're skipped
 * entirely until then; a caller's own `onGeometryPreview` has no such floor
 * (numVertices defaults to 0 via `context.numVertices ?? 0`, so it still runs).
 *
 * Used directly by edit mode's live-stroke check (there's no Add-point gate to
 * combine with there, so it's a self-contained call). Draw mode does NOT use
 * this — see liveDrawChecks.js, which combines this same PREVIEW_RULES set with a
 * separate PLACE_RULES-based placement check, both driven from a single shared
 * `onGeometryPreview` call rather than one call each.
 *
 * @param {CheckFeature} feature - displayed GeoJSON feature (placed vertices + cursor)
 * @param {CheckContext} [context] - { mode, numVertices, phase }; phase defaults to 'preview'
 * @param {object} [config]
 * @param {GeometryRule[]} [config.rules] - defaults to PREVIEW_RULES
 * @param {OnGeometryPreview | null} [config.onGeometryPreview] - user callback
 * @returns {ValidationResult}
 */
export const validateDisplayedGeometry = (
  feature,
  context = {},
  config = {}
) => {
  const { rules = PREVIEW_RULES, onGeometryPreview } = config
  const type = feature?.geometry?.type ?? feature?.type
  const min = MIN_VERTICES[type] ?? 0
  const numVertices = context.numVertices ?? 0
  const effectiveRules = numVertices < min ? [] : rules
  return validateGeometry(
    feature,
    { ...context, phase: context.phase ?? 'preview' },
    { rules: effectiveRules, onGeometryPreview }
  )
}
