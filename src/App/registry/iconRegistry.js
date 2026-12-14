// src/App/registry/iconRegistry.js
/** @type {Record<string, string>} */
let iconRegistry = {
  close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'
}

/**
 * Adds icons to the registry.
 *
 * @param {Record<string, string>} icon - SVG content keyed by icon id
 */
export const registerIcon = (icon) => {
  iconRegistry = { ...iconRegistry, ...icon }
}

/** @returns {Record<string, string>} */
export const getIconRegistry = () => iconRegistry
