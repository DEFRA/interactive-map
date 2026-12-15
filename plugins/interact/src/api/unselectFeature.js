/**
 * @import { InteractApiContext } from '../types.js'
 * @import { InteractFeatureInfo } from '../index.js'
 */

/**
 * Unselect a feature.
 *
 * @param {InteractApiContext} context - Supplied by the map: callers don't pass it.
 * @param {InteractFeatureInfo} featureInfo - The feature to unselect.
 */
export const unselectFeature = (
  { services },
  { featureId, layerId, idProperty }
) => {
  services.eventBus.emit('interact:unselectFeature', {
    featureId,
    layerId,
    idProperty
  })
}
