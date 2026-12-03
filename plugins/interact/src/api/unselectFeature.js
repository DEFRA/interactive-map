/**
 * @import { PluginContext } from '../../../../src/types.js'
 * @import { InteractFeatureInfo } from '../index.js'
 */

/**
 * Unselect a feature.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {InteractFeatureInfo} featureInfo - The feature to unselect.
 */
export const unselectFeature = ({ services }, { featureId, layerId, idProperty }) => {
  services.eventBus.emit('interact:unselectFeature', {
    featureId,
    layerId,
    idProperty
  })
}
