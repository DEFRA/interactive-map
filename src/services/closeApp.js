// src/services/closeApp.js
/** @import { EventBus } from '../types.js' */

/**
 * @param {string} _mapId - unused
 * @param {() => void} handleExitClick
 * @param {EventBus} [_eventBus] - unused; ServiceProvider passes it
 */
export function closeApp (_mapId, handleExitClick, _eventBus) {
  handleExitClick()
}
