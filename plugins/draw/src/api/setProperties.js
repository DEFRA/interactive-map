import { mergeFeatureProperties } from '../utils/mergeFeatureProperties.js'
import { mapStyleIds } from '../utils/flattenStyleProperties.js'
import { isEditMode } from '../utils/drawModes.js'
import { logger } from '../../../../src/services/logger.js'

/**
 * @import { DrawApiContext } from '../types.js'
 */

/**
 * Add or change a feature's own properties, such as details from a form. They're kept on the
 * feature, so later {@link draw:edited} events include them, and cancelling an edit keeps them.
 *
 * New values replace old ones with the same name, and objects are replaced, not merged. `undefined`
 * values are skipped, and `null` is kept, to clear a property. Style and draw's internal properties are
 * ignored, with a warning: use {@link setStyle} for style.
 *
 * @param {DrawApiContext} context - Supplied by the map: callers don't pass it.
 * @param {string} featureId - ID of the feature to change.
 * @param {Record<string, unknown>} [properties] - Properties to add or change.
 * @returns {boolean} `false` if the feature doesn't exist.
 */
export const setProperties = (
  { pluginState, mapState, mapProvider, services },
  featureId,
  properties = {}
) => {
  const { draw } = mapProvider
  const { eventBus } = services

  if (!draw) {
    return false
  }

  if (!draw.get(featureId)) {
    logger.warn('setProperties: no feature found for id', featureId)
    return false
  }

  const applied = mergeFeatureProperties(draw, featureId, properties, {
    caller: 'setProperties',
    styleIds: mapStyleIds(mapState)
  })

  // Cancelling an edit puts back the feature as it was when the edit started, so that copy
  // gets the properties too — they aren't part of the edit.
  const { feature: editStart, dispatch } = pluginState
  if (isEditMode(draw.getMode()) && editStart?.id === featureId) {
    dispatch({
      type: 'SET_FEATURE',
      payload: {
        feature: {
          ...editStart,
          properties: { ...editStart.properties, ...applied }
        }
      }
    })
  }

  eventBus.emit('draw:propertieschange', { featureId, properties: applied })
  return true
}
