import { DEFAULT } from '../config.js'
import { convertFeatureToBounds, getFeatureAspectRatio } from '../utils.js'

/**
 * @import { Feature } from 'geojson'
 * @import { FrameConfig } from '../index.js'
 * @import { FrameApiContext } from '../types.js'
 */

/**
 * Show a frame fitted to an existing feature, with the feature's aspect ratio, and fit the map to it.
 * Done emits {@link frame:done} with the framed area as a polygon feature with the same ID.
 *
 * @param {FrameApiContext} context - Supplied by the map: callers don't pass it.
 * @param {Feature} feature - The polygon feature to frame. Its ID is `feature.id`, or else `feature.properties.id`.
 * @param {FrameConfig} [config] - The frame's size, overriding the plugin options. Its `aspectRatio` is ignored.
 */
export const editFeature = (
  { pluginConfig, pluginState, mapProvider, services },
  feature,
  config = {}
) => {
  const { dispatch } = pluginState
  const { eventBus } = services

  // Calculate bounds from feature geometry
  const bounds = convertFeatureToBounds(feature)

  // Calculate aspect ratio from feature geometry
  const aspectRatio = getFeatureAspectRatio(feature, mapProvider)

  // Merge frame config
  const frame = {
    ...DEFAULT,
    ...pluginConfig,
    ...config,
    aspectRatio,
    // Cast: a feature without an `id` is expected to have `properties.id`
    featureId:
      feature?.id ||
      /** @type {{ id?: string | number }} */ (feature.properties).id
  }

  // Store frame with bounds in plugin state
  dispatch({ type: 'SET_FRAME', payload: { ...frame, bounds } })

  eventBus.emit('frame:edit')
}
