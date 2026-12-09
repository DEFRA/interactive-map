/** @import { InteractStateValues } from './types.js' */

/**
 * The defaults for the options `enable()` sets.
 *
 * @type {Partial<InteractStateValues>}
 */
export const DEFAULTS = {
  tolerance: 10,
  interactionModes: ['selectMarker'],
  multiSelect: false,
  contiguous: false,
  deselectOnClickOutside: false,
  touchTarget: true,
  marker: {}
}
