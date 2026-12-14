import {
  reverseGeocode,
  hasReverseGeocode
} from '../../services/reverseGeocode.js'
import { logger } from '../../services/logger.js'
import { resolveStepAmount } from '../../utils/resolveNudgeStep.js'

/**
 * @import { RefObject } from 'react'
 * @import { Announce, AppAction, AppConfig, MapProvider } from '../../types.js'
 */

/**
 * The options the keyboard actions use.
 *
 * @typedef {Pick<AppConfig, 'panDelta' | 'nudgePanDelta' | 'zoomDelta' | 'nudgeZoomDelta' | 'readMapText'> & {
 *   containerRef: RefObject<HTMLElement | null>,
 *   dispatch: (action: AppAction) => void
 * }} KeyboardActionOptions
 */

/**
 * Creates the actions that the keyboard shortcuts run.
 *
 * @param {MapProvider} mapProvider
 * @param {Announce} announce
 * @param {KeyboardActionOptions} options
 */
export const createKeyboardActions = (
  mapProvider,
  announce,
  {
    containerRef,
    dispatch,
    panDelta,
    nudgePanDelta,
    zoomDelta,
    nudgeZoomDelta,
    readMapText
  }
) => {
  // Shift held selects the fine nudge amount (the smaller value), not a "large step".
  const getPan = (/** @type {boolean} */ shift) =>
    resolveStepAmount(!shift, nudgePanDelta, panDelta)
  const getZoom = (/** @type {boolean} */ shift) =>
    resolveStepAmount(!shift, nudgeZoomDelta, zoomDelta)

  return {
    showKeyboardControls: (/** @type {KeyboardEvent} */ e) => {
      const context = e.target === containerRef.current ? 'viewport' : 'listbox'
      dispatch({
        type: 'OPEN_PANEL',
        payload: {
          panelId: 'keyboardHelp',
          props: { triggeringElement: e.target, context }
        }
      })
    },

    panUp: (/** @type {KeyboardEvent} */ e) =>
      mapProvider.panBy([0, -getPan(e.shiftKey)]),

    panDown: (/** @type {KeyboardEvent} */ e) =>
      mapProvider.panBy([0, getPan(e.shiftKey)]),

    panLeft: (/** @type {KeyboardEvent} */ e) =>
      mapProvider.panBy([-getPan(e.shiftKey), 0]),

    panRight: (/** @type {KeyboardEvent} */ e) =>
      mapProvider.panBy([getPan(e.shiftKey), 0]),

    zoomIn: (/** @type {KeyboardEvent} */ e) =>
      mapProvider.zoomIn(getZoom(e.shiftKey)),

    zoomOut: (/** @type {KeyboardEvent} */ e) =>
      mapProvider.zoomOut(getZoom(e.shiftKey)),

    getInfo: async (/** @type {KeyboardEvent} */ _e) => {
      if (!hasReverseGeocode()) {
        logger.warn('Alt+I pressed but reverseGeocode has not been configured')
        return
      }
      const coord = mapProvider.getCenter()
      const place = await reverseGeocode(mapProvider.getZoom(), coord)
      const area = mapProvider.getAreaDimensions?.()
      const message = area ? `${place}. Covering ${area}.` : `${place}.`
      announce(message, 'action')
    },

    highlightNextLabel: (/** @type {KeyboardEvent} */ e) => {
      if (!readMapText || !mapProvider.highlightNextLabel) {
        return
      }
      const label = mapProvider.highlightNextLabel(e.key)
      announce(label, 'action')
    },

    highlightLabelAtCenter: () => {
      if (!readMapText || !mapProvider.highlightLabelAtCenter) {
        return
      }
      const label = mapProvider.highlightLabelAtCenter()
      announce(label, 'action')
    },

    clearSelection: () => mapProvider?.clearHighlightedLabel?.()
  }
}
