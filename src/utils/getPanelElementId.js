import { stringToKebab } from './stringToKebab.js'

// Shared by MapButton (aria-controls) and Panel (its own root id) so they can't drift apart.
/**
 * @param {string} idPrefix
 * @param {string} panelId
 * @returns {string}
 */
export const getPanelElementId = (idPrefix, panelId) =>
  `${idPrefix}-panel-${stringToKebab(panelId)}`
