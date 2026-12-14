// components/MapButton.jsx
import { useState, useRef, useCallback } from 'react'
import { stringToKebab } from '../../../utils/stringToKebab'
import { getPanelElementId } from '../../../utils/getPanelElementId.js'
import { Tooltip } from '../Tooltip/Tooltip'
import { Icon } from '../Icon/Icon'
import { SlotRenderer } from '../../renderer/SlotRenderer'
import { PopupMenu } from '../PopupMenu/PopupMenu'
import { useConfig } from '../../store/configContext'
import { useApp } from '../../store/appContext'

/**
 * @import { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent, ReactNode } from 'react'
 * @import { ButtonRefs, MenuItemDefinition } from '../../../types.js'
 * @import { ButtonRect, MenuStartPos } from '../PopupMenu/usePopupMenu'
 */

/** @typedef {'menu' | 'listbox' | 'tree' | 'grid' | 'dialog'} HasPopupRole */

/**
 * The element a button controls: a panel or its popup menu.
 *
 * @typedef {Object} ControlledElement
 * @property {string} id
 * @property {'panel' | 'popup'} type
 * @property {string} [role] - the element's ARIA role
 */

/** @typedef {(e: ReactKeyboardEvent<HTMLElement>) => void} ButtonKeyboardHandler */

/**
 * @typedef {Object} MapButtonProps
 * @property {string} buttonId - Unique identifier for the button
 * @property {string} [iconId] - Icon identifier to display
 * @property {string} [iconSvgContent] - SVG content as an alternative to iconId
 * @property {ReactNode} [label] - Button label/tooltip text
 * @property {boolean} [showLabel=false] - Whether to display the label visually
 * @property {boolean | null} [isDisabled=false] - Whether the button is disabled
 * @property {boolean} [isPressed] - Whether the button is in pressed state (aria-pressed)
 * @property {boolean} [isExpanded] - Whether content controlled by the button is expanded
 * @property {boolean} [isBusy] - Whether the action behind the button is in progress (aria-busy)
 * @property {boolean} [isHidden=false] - Whether to hide the button (hidden attribute, so it stays mounted)
 * @property {boolean} [isPanelOpen=false] - Whether the controlled panel is open
 * @property {string} [panelRole] - The controlled panel's own ARIA role, used for aria-haspopup
 * @property {string} [variant] - CSS variant class for styling (e.g., 'primary')
 * @property {(e: ReactMouseEvent<HTMLElement>) => void} [onClick] - Custom click handler
 * @property {string} [panelId] - ID of the panel controlled by this button
 * @property {MenuItemDefinition[]} [menuItems] - Array of items for popup menu
 * @property {string} [idPrefix=''] - Prefix for generated panel/popup IDs
 * @property {string} [href] - URL for anchor element; if provided, renders as <a> instead of <button>
 * @property {string} [ariaControls] - Explicit aria-controls target id for buttons that toggle
 *   inline UI which is neither a panel nor a popup (a panelId/menuItems always takes precedence).
 * @property {string} [description] - Extra information shown as the tooltip and read by screen readers
 *   after the label
 */

/**
 * Builds CSS class names for the map button element.
 * @param {string} buttonId - Unique identifier for the button (kebab-cased)
 * @param {string} [variant] - Visual variant of the button (e.g., 'primary', 'secondary')
 * @param {boolean} [showLabel] - Whether the button label is displayed
 * @returns {string} Space-separated CSS class names
 */
const buildButtonClassNames = (buttonId, variant, showLabel) =>
  [
    'im-c-map-button',
    buttonId && `im-c-map-button--${stringToKebab(buttonId)}`,
    variant && `im-c-map-button--${variant}`,
    showLabel && 'im-c-map-button--with-label'
  ]
    .filter(Boolean)
    .join(' ')

/**
 * Builds CSS class names for the wrapper div that contains the button.
 * @param {string} buttonId - Unique identifier for the button
 * @param {boolean} [showLabel] - Whether the button label is displayed
 * @returns {string} Space-separated CSS class names for the wrapper
 */
const buildWrapperClassNames = (buttonId, showLabel) =>
  [
    'im-c-button-wrapper',
    buttonId && `im-c-button-wrapper--${stringToKebab(buttonId)}`,
    showLabel && 'im-c-button-wrapper--wide'
  ]
    .filter(Boolean)
    .join(' ')

/**
 * Handles spacebar key presses on anchor links by triggering a click event.
 * This ensures anchor buttons behave like standard buttons when spacebar is pressed.
 * @param {ReactKeyboardEvent<HTMLElement>} e - The keyboard event
 */
const handleKeyUp = (e) => {
  if (e.key === ' ' || e.key === 'Spacebar') {
    e.preventDefault()
    e.currentTarget.click()
  }
}

/**
 * Stores the button's bounding rect, used to place its popup menu.
 * @param {ButtonRefs} buttonRefs - React ref map of button elements
 * @param {string} buttonId - Unique button identifier
 * @param {(rect: ButtonRect) => void} setMenuRect - State setter for button bounding rect
 */
const captureMenuRect = (buttonRefs, buttonId, setMenuRect) => {
  const btn = buttonRefs.current[buttonId]
  if (!btn) {
    return
  }
  setMenuRect(/** @type {ButtonRect} */ (btn.getBoundingClientRect().toJSON()))
}

/**
 * Returns a keydown handler for buttons that control a popup menu.
 * Prevents default scrolling behavior for ArrowDown and ArrowUp keys.
 * @param {boolean} hasMenu - Whether the button has a popup menu
 * @returns {ButtonKeyboardHandler} Keyboard event handler
 */
const makePopupKeyDownHandler = (hasMenu) => (e) => {
  if (hasMenu && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
    e.preventDefault()
  }
}

/**
 * Returns a keyup handler for buttons that control a popup menu.
 * ArrowDown opens the menu at the first item; ArrowUp opens at the last.
 * @param {boolean} hasMenu - Whether the button has a popup menu
 * @param {ButtonRefs} buttonRefs - React ref map of button elements
 * @param {string} buttonId - Unique button identifier
 * @param {(pos: MenuStartPos) => void} setMenuStartPos - State setter for menu start position
 * @param {(rect: ButtonRect) => void} setMenuRect - State setter for button bounding rect
 * @param {(isOpen: boolean) => void} setIsPopupOpen - State setter for popup open state
 * @returns {ButtonKeyboardHandler} Keyboard event handler
 */
const makePopupKeyUpHandler =
  (
    hasMenu,
    buttonRefs,
    buttonId,
    setMenuStartPos,
    setMenuRect,
    setIsPopupOpen
  ) =>
  (e) => {
    if (hasMenu && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
      setMenuStartPos(e.key === 'ArrowUp' ? 'last' : 'first')
      captureMenuRect(buttonRefs, buttonId, setMenuRect)
      setIsPopupOpen(true)
    }
  }

/**
 * @param {string | undefined} panelId
 * @param {string} buttonId
 * @returns {string | undefined} the slot for the button's own panel content, if it controls a panel
 */
const getButtonSlot = (panelId, buttonId) =>
  panelId ? `${stringToKebab(buttonId)}-button` : undefined

// aria-haspopup only accepts these role-shaped tokens (plus 'true', unused here) — any other
// controlled-element role (e.g. a panel's 'complementary'/'region') means no aria-haspopup.
/** @type {Set<string | undefined>} */
const HASPOPUP_ROLES = new Set(['menu', 'listbox', 'tree', 'grid', 'dialog'])

/**
 * Determines the controlled element (panel or popup menu) for ARIA attributes.
 * @param {Object} options - Configuration options
 * @param {string} [options.idPrefix] - Prefix for generated IDs
 * @param {string} [options.panelId] - ID of the controlled panel (if applicable)
 * @param {string} options.buttonId - Unique button identifier
 * @param {boolean} options.hasMenu - Whether the button has a popup menu
 * @param {string} [options.panelRole] - The controlled panel's own ARIA role (see getPanelRole.js),
 *   used for aria-haspopup on the button — undefined when no panel is controlled.
 * @returns {ControlledElement|null} Object with id, type ('panel' or 'popup') and role, or null if no
 *   controlled element
 */
const getControlledElement = ({
  idPrefix,
  panelId,
  buttonId,
  hasMenu,
  panelRole
}) => {
  if (panelId) {
    // Buttons that control a panel come from mapButtons.js, which always sets idPrefix
    return {
      id: getPanelElementId(/** @type {string} */ (idPrefix), panelId),
      type: 'panel',
      role: panelRole
    }
  }
  if (hasMenu) {
    return {
      id: `${idPrefix}-popup-${stringToKebab(buttonId)}`,
      type: 'popup',
      role: 'menu'
    }
  }
  return null
}

/**
 * The button's tooltip: its label when the label isn't shown, and its description when it has one.
 * @param {Object} options - Configuration options
 * @param {ReactNode} [options.label] - The button's label
 * @param {string} [options.description] - The button's description
 * @param {boolean} [options.showLabel] - Whether the label is shown
 * @returns {{ label?: ReactNode, description?: string }|null} The tooltip, or null when it would be empty
 */
const getTooltip = ({ label, description, showLabel }) => {
  if (showLabel && !description) {
    return null
  }
  return { label: showLabel ? undefined : label, description }
}

/**
 * Builds the complete props object for a button or anchor element.
 * Handles ARIA attributes, event handlers, refs, and conditional styling.
 * @param {Object} options - Configuration options
 * @param {string} options.appId - Application identifier
 * @param {string} options.buttonId - Unique button identifier
 * @param {string} options.className - CSS classes for the button
 * @param {(e: ReactMouseEvent<HTMLElement>) => void} options.onClick - Click event handler
 * @param {ButtonKeyboardHandler} options.onKeyUp - Key up event handler
 * @param {ButtonKeyboardHandler} options.onKeyDown - Key down event handler
 * @param {(el: HTMLElement | null) => void} options.setButtonRef - Stable ref callback storing the button
 *   DOM node in buttonRefs
 * @param {boolean | null} [options.isDisabled] - Whether the button is disabled
 * @param {boolean} [options.isPressed] - Whether the button is in pressed state
 * @param {boolean} [options.isExpanded] - Whether content controlled by button is expanded
 * @param {boolean} [options.isBusy] - Whether the action behind the button is in progress (aria-busy)
 * @param {boolean} [options.isPanelOpen] - Whether the controlled panel is open
 * @param {boolean} options.isPopupOpen - Whether the popup menu is open
 * @param {ControlledElement|null} options.controlledElement - The element controlled by this button
 * @param {string} [options.ariaControls] - Explicit id for aria-controls when the button controls
 *   inline UI that is neither a panel nor a popup (e.g. a plugin-owned control). Ignored when
 *   controlledElement is set, which takes precedence.
 * @param {string} [options.href] - URL for anchor element (if provided, renders as <a> instead of <button>)
 * @returns Props object suitable for button or anchor element
 */
const buildButtonProps = ({
  appId,
  buttonId,
  className,
  onClick,
  onKeyUp,
  onKeyDown,
  setButtonRef,
  isDisabled,
  isPressed,
  isExpanded,
  isBusy,
  isPanelOpen,
  isPopupOpen,
  controlledElement,
  ariaControls,
  href
}) => {
  let ariaExpanded
  if (controlledElement?.type === 'panel') {
    // isPanelOpen is always a boolean when the button controls a panel
    ariaExpanded = /** @type {'true' | 'false'} */ (String(isPanelOpen))
  } else if (controlledElement?.type === 'popup') {
    ariaExpanded = isPopupOpen
  } else if (typeof isExpanded === 'boolean') {
    ariaExpanded = isExpanded
  } else {
    // No action
  }

  return {
    id: `${appId}-${stringToKebab(buttonId)}`,
    className,
    onClick,
    onKeyUp,
    onKeyDown,
    ref: setButtonRef,
    'aria-disabled': isDisabled || undefined,
    'aria-expanded': ariaExpanded,
    'aria-pressed': typeof isPressed === 'boolean' ? isPressed : undefined,
    'aria-busy': isBusy || undefined,
    'aria-controls': controlledElement?.id ?? ariaControls,
    // A role in HASPOPUP_ROLES means controlledElement is set and its role is a HasPopupRole
    'aria-haspopup': HASPOPUP_ROLES.has(controlledElement?.role)
      ? /** @type {HasPopupRole} */ (
          /** @type {ControlledElement} */ (controlledElement).role
        )
      : undefined,
    ...(href
      ? { href, target: '_blank', onKeyUp: handleKeyUp, role: 'button' }
      : { type: /** @type {'button'} */ ('button') })
  }
}

/**
 * MapButton component - A versatile button for map applications.
 * Supports icons, labels, popups, panels, tooltips, and button grouping.
 * Renders as either a <button> or <a> element depending on props.
 * @component
 * @param {MapButtonProps} props - Component props
 * @returns {ReactNode} The rendered button component
 */
export const MapButton = ({
  buttonId,
  iconId,
  iconSvgContent,
  label,
  showLabel,
  isDisabled,
  isPressed,
  isExpanded,
  isBusy,
  isHidden,
  isPanelOpen,
  panelRole,
  variant,
  onClick,
  panelId,
  menuItems,
  idPrefix,
  href,
  ariaControls,
  description
}) => {
  const { id: appId } = useConfig()
  const { buttonRefs } = useApp()
  const [isPopupOpen, setIsPopupOpen] = useState(false)
  const [menuStartPos, setMenuStartPos] = useState(
    /** @type {MenuStartPos} */ (null)
  )
  const [menuRect, setMenuRect] = useState(
    /** @type {ButtonRect | null} */ (null)
  )
  const menuRef = useRef(/** @type {HTMLUListElement | null} */ (null))

  // Stable across renders so Preact doesn't detach/reattach it (and transiently
  // null out buttonRefs.current[buttonId]) on every unrelated re-render of this button.
  const setButtonRef = useCallback(
    (/** @type {HTMLElement | null} */ el) => {
      if (buttonRefs.current && buttonId) {
        buttonRefs.current[buttonId] = el
      }
    },
    [buttonRefs, buttonId]
  )

  const Element = href ? 'a' : 'button'
  // undefined >= 1 is false, so a button without menu items has no menu
  const hasMenu = /** @type {number} */ (menuItems?.length) >= 1
  const showIcon = iconId || iconSvgContent || hasMenu
  const buttonSlot = getButtonSlot(panelId, buttonId)
  const controlledElement = getControlledElement({
    idPrefix,
    panelId,
    buttonId,
    hasMenu,
    panelRole
  })
  const tooltip = getTooltip({ label, description, showLabel })

  /**
   * Handles button click events.
   * Toggles popup menu visibility if the button controls a popup.
   * Calls the custom onClick handler if provided.
   * @param {ReactMouseEvent<HTMLElement>} e - The click event
   */
  const handleButtonClick = (e) => {
    if (isDisabled) {
      return
    }
    if (controlledElement?.type === 'popup') {
      // Browsers fire click as a PointerEvent, with no pointerType when it comes from the keyboard
      const isKeyboard =
        /** @type {PointerEvent} */ (e.nativeEvent).pointerType === ''
      /* istanbul ignore next as pointerType can't be tested in jest */
      setMenuStartPos(isKeyboard ? 'first' : null)
      if (!isPopupOpen) {
        captureMenuRect(buttonRefs, buttonId, setMenuRect)
      }
      setIsPopupOpen((prev) => !prev)
    }
    if (onClick) {
      onClick(e)
    }
  }

  const handleButtonKeyUp = makePopupKeyUpHandler(
    hasMenu,
    buttonRefs,
    buttonId,
    setMenuStartPos,
    setMenuRect,
    setIsPopupOpen
  )
  const handleButtonKeyDown = makePopupKeyDownHandler(hasMenu)

  const buttonProps = buildButtonProps({
    appId,
    buttonId,
    className: buildButtonClassNames(buttonId, variant, showLabel),
    onClick: handleButtonClick,
    onKeyUp: handleButtonKeyUp,
    onKeyDown: handleButtonKeyDown,
    setButtonRef,
    isDisabled,
    isPressed,
    isExpanded,
    isBusy,
    isPanelOpen,
    isPopupOpen,
    controlledElement,
    ariaControls,
    href
  })

  const buttonEl = (
    <Element {...buttonProps}>
      {showIcon && (
        <Icon id={iconId} svgContent={iconSvgContent} isMenu={hasMenu} />
      )}
      {showLabel && <span>{label}</span>}
    </Element>
  )

  return (
    <div
      className={buildWrapperClassNames(buttonId, showLabel)}
      data-button-slot={buttonSlot}
      hidden={isHidden}
    >
      {tooltip ? (
        <Tooltip label={tooltip.label} description={tooltip.description}>
          {buttonEl}
        </Tooltip>
      ) : (
        buttonEl
      )}
      {buttonSlot && <SlotRenderer slot={buttonSlot} />}
      {/* Mounted permanently, not just while open, so its aria-controls id stays a stable node. */}
      {controlledElement?.type === 'popup' && (
        // A popup is only controlled when there are menu items
        <PopupMenu
          popupMenuId={controlledElement.id}
          buttonId={buttonId}
          startPos={menuStartPos}
          menuRef={menuRef}
          items={/** @type {MenuItemDefinition[]} */ (menuItems)}
          setIsOpen={setIsPopupOpen}
          buttonRect={menuRect}
          isOpen={isPopupOpen}
        />
      )}
    </div>
  )
}
