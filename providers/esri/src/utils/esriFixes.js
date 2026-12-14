/**
 * Removes the role from the ESRI view surface, takes it out of the tab order and hides its focus outline.
 *
 * @param {HTMLDivElement | null | undefined} container - The view's container element.
 */
export const cleanDOM = (container) => {
  if (!container) {
    return
  }
  // The style is indexed by a hyphenated CSS property name below
  const canvasContainer =
    /** @type {HTMLElement & { style: Record<string, string> }} */ (
      container.querySelector('.esri-view-surface')
    )
  canvasContainer.removeAttribute('role')
  canvasContainer.tabIndex = -1
  canvasContainer.style['outline-color'] = 'transparent'
  canvasContainer.style.touchAction = 'none'
}
