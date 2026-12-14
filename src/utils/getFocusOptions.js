// Keyboard users get the browser's own scroll to the newly focused element, as they're following
// focus. Mouse and touch users have just clicked something on the map, so the page stays where it is.
/**
 * @param {string} [interfaceType] - the current interface type, e.g. 'keyboard'; undefined if not known
 * @returns {FocusOptions}
 */
export const getFocusOptions = (interfaceType) => ({
  preventScroll: interfaceType !== 'keyboard'
})
