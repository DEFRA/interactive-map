import { createNewShape } from './createNewShape.js'

/**
 * @import { PluginContext } from '../../../../src/types.js'
 * @import { NewShapeOptions } from '../index.js'
 */

/**
 * Start drawing a new polygon. Needs the plugin to be ready: call it after `draw:ready`.
 *
 * Takes the plugin context (supplied by the map: callers don't pass it), the ID to give the finished
 * feature, and options for this session: snap layers and geometry callbacks to use instead of the
 * plugin-level ones, the shape's `stroke`, `fill` and `strokeWidth`, and `properties` to set on the
 * finished feature.
 *
 * @type {(context: PluginContext, featureId: string, options?: NewShapeOptions) => void}
 */
export const newPolygon = createNewShape('draw_polygon')
