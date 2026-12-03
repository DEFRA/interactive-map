/**
 * @import { PluginContext } from '../../../../src/types.js'
 * @import { InteractFeatureInfo } from '../index.js'
 */

/**
 * Select a feature. Without `multiSelect`, the feature replaces the current selection.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {InteractFeatureInfo} featureInfo - The feature to select.
 */
export const selectFeature = ({ services }, { featureId, layerId, idProperty }) => {
  services.eventBus.emit('interact:selectFeature', {
    featureId,
    layerId,
    idProperty
  })
}
