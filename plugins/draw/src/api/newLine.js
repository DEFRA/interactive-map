import { createNewShape } from './createNewShape.js'

/**
 * @import { PluginContext } from '../../../../src/types.js'
 * @import { NewShapeOptions } from '../index.js'
 */

/**
 * Start drawing a new line. Takes the same options as `newPolygon`. Needs the plugin to be ready:
 * call it after `draw:ready`.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {string} featureId - ID to give the finished feature.
 * @param {NewShapeOptions} [options] - The same options as `newPolygon`.
 * @type {(context: PluginContext, featureId: string, options?: NewShapeOptions) => void}
 */
export const newLine = createNewShape('draw_line')
