// src/App/renderer/slotHelpers.js
import { allowedSlots } from './slots.js'

/**
 * @import { OpenPanel, PanelBreakpointConfig, RegisteredControl, RegisteredPanel } from '../../types.js'
 * @import { Breakpoint } from '../../utils/detectBreakpoint.js'
 */

/**
 * Resolves the target slot for a panel based on its breakpoint config.
 * Modal panels always render in the 'modal' slot, and the drawer slot
 * is only available on mobile — tablet and desktop fall back to 'left-top'.
 *
 * @param {PanelBreakpointConfig} bpConfig
 * @param {Breakpoint} breakpoint
 * @returns {string}
 */
export const resolveTargetSlot = (bpConfig, breakpoint) => {
  if (bpConfig.modal) {
    return 'modal'
  }
  if (
    bpConfig.slot === 'drawer' &&
    ['tablet', 'desktop'].includes(breakpoint)
  ) {
    return 'left-top'
  }
  return bpConfig.slot
}

/**
 * Checks whether a control should be visible based on breakpoint,
 * fullscreen, and slot constraints.
 *
 * @param {RegisteredControl} control
 * @param {{ breakpoint: Breakpoint, isFullscreen: boolean }} options
 * @returns {boolean}
 */
export const isControlVisible = (control, { breakpoint, isFullscreen }) => {
  const bpConfig = control[breakpoint]
  if (!bpConfig) {
    return false
  }
  // A control may also target a panel's body directly via the `<panelId>-panel`
  // slot convention (mirrors the `<buttonId>-button` convention panels already use).
  if (
    !allowedSlots.control.includes(bpConfig.slot) &&
    !bpConfig.slot?.endsWith('-panel')
  ) {
    return false
  }
  if (control.inline === false && !isFullscreen) {
    return false
  }
  return true
}

/**
 * Returns true if a panel/control was added via the consumer API with static HTML
 * (i.e. not a plugin component).
 *
 * @template {{ html?: unknown, pluginId?: string }} T
 * @param {T} config
 * @returns {config is T & { html: string }}
 */
export const isConsumerHtml = (config) => {
  return typeof config.html === 'string' && !config.pluginId
}

/**
 * Whether a panel is eligible for a target slot (slot type, inline/fullscreen) —
 * independent of open state and modal exclusivity (see getAllowedModalPanelId). `slot`, if
 * given, also requires an exact match to the panel's resolved targetSlot.
 *
 * @param {{ inline?: boolean }} config
 * @param {{ targetSlot: string, slot?: string, isFullscreen: boolean }} options
 * @returns {boolean}
 */
export const isPanelSlotEligible = (
  config,
  { targetSlot, slot, isFullscreen }
) => {
  const isNextToButton = targetSlot.endsWith('-button')
  if (!allowedSlots.panel.includes(targetSlot) && !isNextToButton) {
    return false
  }
  if (config.inline === false && !isFullscreen) {
    return false
  }
  if (slot !== undefined && targetSlot !== slot) {
    return false
  }
  return true
}

/**
 * The id of the most-recently-opened modal panel — the only one actually allowed to show.
 *
 * @param {Record<string, OpenPanel>} openPanels
 * @param {Record<string, RegisteredPanel>} panelConfig
 * @param {Breakpoint} breakpoint
 * @returns {string | null}
 */
export const getAllowedModalPanelId = (openPanels, panelConfig, breakpoint) => {
  const openModalPanelIds = Object.keys(openPanels).filter(
    (panelId) => panelConfig[panelId]?.[breakpoint]?.modal
  )
  return openModalPanelIds.length > 0
    ? openModalPanelIds[openModalPanelIds.length - 1]
    : null // NOSONAR, .at() is only Chrome 90+
}

/**
 * Whether any modal-configured panel is open — drives the modal backdrop's visibility.
 *
 * @param {Record<string, OpenPanel>} openPanels
 * @param {Record<string, RegisteredPanel>} panelConfig
 * @param {Breakpoint} breakpoint
 * @returns {boolean}
 */
export const hasOpenModalPanel = (openPanels, panelConfig, breakpoint) => {
  return getAllowedModalPanelId(openPanels, panelConfig, breakpoint) !== null
}

/**
 * Splits items into a Map of slot -> items, keeping each slot's items in their original order.
 *
 * @template T
 * @param {T[]} items
 * @param {(item: T) => string | undefined} [getSlot] - by default, the item's `slot`
 * @returns {Map<string | undefined, T[]>}
 */
export const groupBySlot = (
  items,
  getSlot = (item) => /** @type {{ slot?: string }} */ (item).slot
) => {
  /** @type {Map<string | undefined, T[]>} */
  const bySlot = new Map()
  for (const item of items) {
    const slot = getSlot(item)
    let slotItems = bySlot.get(slot)
    if (!slotItems) {
      slotItems = []
      bySlot.set(slot, slotItems)
    }
    slotItems.push(item)
  }
  return bySlot
}
