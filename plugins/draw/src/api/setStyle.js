import { toStyleChanges, definedOnly, mapStyleIds } from '../utils/flattenStyleProperties.js'
import { logger } from '../../../../src/services/logger.js'

/**
 * @import { PluginContext } from '../../../../src/types.js'
 * @import { DrawStyleChanges } from '../index.js'
 */

const STYLE_KEYS = new Set(['stroke', 'fill', 'strokeWidth'])

// A removed key is reported as null, so a page that merges the payload into its saved copy
// of the feature clears it too
const toPayload = (changes) =>
  Object.fromEntries(Object.entries(changes).map(([key, value]) => [key, value === undefined ? null : value]))

/**
 * Change a feature's style: its `stroke`, `fill` and `strokeWidth` or, for a point, its symbol
 * properties (see {@link newPoint} above). Only the properties given are changed. Setting `stroke`, `fill` or `strokeWidth` replaces
 * all of its values, including colours set for each map style.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {string} featureId - ID of the feature to change.
 * @param {DrawStyleChanges} [styleChanges] - The style properties to change: any mix of `stroke`, `fill`, `strokeWidth`, or the `symbol`-family properties listed under {@link newPoint}.
 * @returns {boolean} `false` if the feature doesn't exist.
 */
export const setStyle = ({ mapState, mapProvider, services }, featureId, styleChanges = {}) => {
  const { draw } = mapProvider
  const { eventBus } = services

  if (!draw) {
    return false
  }

  const feature = draw.get(featureId)
  if (!feature) {
    logger.warn('setStyle: no feature found for id', featureId)
    return false
  }

  const styleProps = {}
  const symbolProps = {}
  for (const [key, value] of Object.entries(styleChanges)) {
    (STYLE_KEYS.has(key) ? styleProps : symbolProps)[key] = value
  }
  // A partial patch: style keys left out stay as they are. Setting one replaces all of its
  // per-style values, which reach the adapter as undefined, meaning remove.
  const changes = {
    ...toStyleChanges(feature.properties, styleProps, mapStyleIds(mapState)),
    ...definedOnly(symbolProps)
  }

  draw.setStyle(featureId, changes)
  eventBus.emit('draw:stylechange', { featureId, properties: toPayload(changes) })
  return true
}
