import { createNewShape } from './createNewShape.js'

/**
 * @import { PluginContext } from '../../../../src/types.js'
 * @import { NewShapeOptions } from '../index.js'
 */

/**
 * Start drawing a new polygon. Needs the plugin to be ready: call it after `draw:ready`.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {string} featureId - ID to give the finished feature.
 * @param {NewShapeOptions} [options] - Snap layers and geometry callbacks to use instead of the plugin-level ones, the shape's style, and `properties` to set on the finished feature.
 * @type {(context: PluginContext, featureId: string, options?: NewShapeOptions) => void}
 */
export const newPolygon = createNewShape('draw_polygon')
