import { createNewShape } from './createNewShape.js'

/**
 * @import { NewShapeOptions } from '../index.js'
 * @import { DrawApiContext } from '../types.js'
 */

/**
 * Start drawing a new line. Takes the same options as `newPolygon`. Needs the plugin to be ready:
 * call it after `draw:ready`.
 *
 * @param {DrawApiContext} context - Supplied by the map: callers don't pass it.
 * @param {string} featureId - ID to give the finished feature.
 * @param {NewShapeOptions} [options] - The same options as `newPolygon`.
 * @type {(context: DrawApiContext, featureId: string, options?: NewShapeOptions) => void}
 */
export const newLine = createNewShape('draw_line')
