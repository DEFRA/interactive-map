import { getIconRegistry } from '../../registry/iconRegistry.js'

/**
 * @typedef {Object} IconProps
 * @property {string} [id] - the id of a registered icon
 * @property {string} [svgContent] - the icon's SVG content, used when no icon is registered with the id
 * @property {boolean} [isMenu] - shows the menu chevron instead
 */

// sonarjs/disable-next-line function-name
/** @param {IconProps} props */
export const Icon = ({ id, svgContent, isMenu }) => {
  // An undefined id finds no icon
  const icon = isMenu
    ? getIconRegistry().chevron
    : getIconRegistry()[/** @type {string} */ (id)] || svgContent

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      // Undefined content renders an empty icon
      dangerouslySetInnerHTML={{ __html: /** @type {string} */ (icon) }}
      className={`im-c-icon${isMenu ? ' im-c-icon--narrow' : ''}`}
    />
  )
}
