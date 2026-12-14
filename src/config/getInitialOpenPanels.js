/**
 * @import { OpenPanel, RegisteredPanel } from '../types.js'
 * @import { Breakpoint } from '../utils/detectBreakpoint.js'
 */

/**
 * The panels open at the start, at the given breakpoint, keeping the props of any already open.
 *
 * @param {Record<string, RegisteredPanel>} panelConfig
 * @param {Breakpoint} breakpoint
 * @param {Record<string, OpenPanel>} [prevOpenPanels]
 * @returns {Record<string, OpenPanel>}
 */
export function getInitialOpenPanels(
  panelConfig,
  breakpoint,
  prevOpenPanels = {}
) {
  /** @type {Record<string, OpenPanel>} */
  const openPanels = {}

  Object.keys(panelConfig).forEach((panelId) => {
    const configPanel = panelConfig[panelId]
    const bpConfig = configPanel[breakpoint]

    const isOpen = bpConfig?.open ?? false

    if (isOpen) {
      // Preserve any props that were already set in state
      openPanels[panelId] = prevOpenPanels[panelId] || { props: {} }
    }
  })

  return openPanels
}
