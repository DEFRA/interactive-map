/**
 * SVG offset vertex target for touch edit mode
 * Shown below the finger so users can accurately reposition vertices without finger occlusion.
 *
 * Colors update dynamically based on current color scheme via CSS custom properties:
 *   --draw-halo      outer ring (editActive color)
 *   --draw-bg        inner background (editHalo color)
 *   --draw-primary   arrow icons and centre dot (editVertex color)
 */

import { SIZES } from '../defaults.js'

/** @import { DrawColors } from '../types.js' */

const HALF_SIZE = SIZES.touchTargetSize / 2

/**
 * Generate SVG touch target HTML string based on configured size
 * @returns {string} SVG HTML
 */
function generateSvgHtml() {
  const size = SIZES.touchTargetSize
  return `
    <svg width='${size}' height='${size}' viewBox='0 0 48 48' fill-rule='evenodd'
      class='im-draw-touch-target' data-im-draw-touch-target>
      <circle cx='24' cy='24' r='24' fill='var(--draw-halo, #000)'/>
      <path d="M37.543 25H34a1 1 0 1 1 0-2h3.629l-.836-.837a1 1 0 0 1 1.414-1.414l2.5 2.501A1 1 0 0 1 41 24a1 1 0 0 1-.487.858l-2.306 2.306a1 1 0 0 1-1.414-1.414l.75-.75zM23 10.414l-.793.793a1 1 0 0 1-1.414-1.414l2.5-2.5C23.481 7.105 23.734 7 24 7s.519.105.707.293l2.5 2.5a1 1 0 0 1-1.414 1.414L25 10.414V14a1 1 0 1 1-2 0v-3.586zM7 24a1 1 0 0 1 .293-.75l2.5-2.501a1 1 0 0 1 1.414 1.414l-.836.837H14a1 1 0 1 1 0 2h-3.543l.75.75a1 1 0 0 1-1.414 1.414l-2.306-2.306A1 1 0 0 1 7 24zm16.293 16.707l-2.5-2.5a1 1 0 0 1 1.414-1.414l.793.793V34a1 1 0 1 1 2 0v3.586l.793-.793a1 1 0 0 1 1.414 1.414l-2.5 2.5c-.188.188-.441.293-.707.293s-.519-.105-.707-.293zM24 20c2.208 0 4 1.792 4 4s-1.792 4-4 4-4-1.792-4-4 1.792-4 4-4z" fill='var(--draw-bg, #fff)'/>
    </svg>
  `
}

/**
 * Create or retrieve the touch target SVG element
 * @param {HTMLElement} container - Parent container element
 * @returns {SVGElement} The touch target element
 */
export const createTouchTarget = (container) => {
  // Casts: the element with this attribute is the touch target's svg element, and it exists once the
  // markup has been inserted
  let element = /** @type {SVGElement | null} */ (
    container.querySelector('[data-im-draw-touch-target]')
  )
  if (!element) {
    container.insertAdjacentHTML('beforeend', generateSvgHtml())
    element = /** @type {SVGElement} */ (
      container.querySelector('[data-im-draw-touch-target]')
    )
    // Set through the element rather than a style attribute, which a Content Security Policy
    // without 'unsafe-inline' blocks
    Object.assign(element.style, {
      display: 'none',
      position: 'absolute',
      top: '0',
      left: '0',
      margin: `${HALF_SIZE}px 0 0 -${HALF_SIZE}px`,
      cursor: 'grab'
    })
  }
  return element
}

/**
 * Apply color scheme to touch target SVG
 * @param {SVGElement | null | undefined} element - Touch target element
 * @param {Pick<DrawColors, 'editActive' | 'editHalo' | 'editVertex'>} colors - Color object with editActive,
 *   editHalo, editVertex properties
 */
export const applyTouchTargetColors = (element, colors) => {
  if (!element) {
    return
  }
  element.style.setProperty('--draw-halo', colors.editActive)
  element.style.setProperty('--draw-bg', colors.editHalo)
  element.style.setProperty('--draw-primary', colors.editVertex)
}

/**
 * Show touch target at specified pixel position
 * @param {SVGElement | null | undefined} element - Touch target element
 * @param {{ x: number, y: number } | null | undefined} pixel - Position object with x, y properties
 */
export const showTouchTarget = (element, pixel) => {
  if (!pixel || !element) {
    return
  }
  element.style.left = `${pixel.x}px`
  element.style.top = `${pixel.y}px`
  element.style.display = 'block'
}

/**
 * Hide touch target
 * @param {SVGElement | null | undefined} element - Touch target element
 */
export const hideTouchTarget = (element) => {
  if (element) {
    element.style.display = 'none'
  }
}

/**
 * Check if event target is part of the touch target SVG
 * @param {EventTarget | null} element - Element to check, usually an event's target
 * @returns {boolean} True if element is part of touch target
 */
export const isOnTouchTarget = (element) => {
  if (!element) {
    return false
  }
  // Cast: an event target inside the map is a node. ownerSVGElement is read from an element in an svg.
  const parent =
    /** @type {(ParentNode & { ownerSVGElement?: SVGSVGElement | null }) | null} */ (
      /** @type {Node} */ (element).parentNode
    )
  return (
    parent instanceof globalThis.SVGElement || parent?.ownerSVGElement != null
  )
}
