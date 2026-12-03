/**
 * @import { PluginContext } from '../../../../src/types.js'
 */

/**
 * Remove one or more features from the map.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {string | string[]} featureIds - ID of the feature to remove, or IDs of the features.
 */
export const deleteFeature = ({ mapProvider, services }, featureIds) => {
  const { draw } = mapProvider
  const { eventBus } = services

  if (!draw) {
    return
  }

  draw.delete(featureIds)
  eventBus.emit('draw:delete', { featureId: featureIds })
}
