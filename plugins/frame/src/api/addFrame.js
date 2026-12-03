import { DEFAULT } from '../config.js'

/**
 * @import { PluginContext } from '../../../../src/types.js'
 * @import { FrameConfig } from '../index.js'
 */

/**
 * Show a frame over the centre of the map, for the user to position by moving the map. While it's
 * shown, {@link frame:updated} is emitted as the framed area changes. Done emits {@link frame:done} with
 * the framed area as a polygon feature with this ID, and Cancel emits {@link frame:cancel}.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {string} featureId - ID to give the framed area's feature.
 * @param {FrameConfig} [config] - The frame's shape and size, overriding the plugin options.
 */
export const addFrame = ({ pluginConfig, pluginState, services }, featureId, config = {}) => {
  const { dispatch } = pluginState
  const { eventBus } = services

  // Merge defaults
  const frame = {
    ...DEFAULT,
    ...pluginConfig,
    ...config,
    featureId
  }

  dispatch({ type: 'SET_FRAME', payload: frame })

  eventBus.emit('frame:add')
}
