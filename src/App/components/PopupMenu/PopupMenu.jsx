import { createPortal } from 'react-dom'
import { stringToKebab } from '../../../utils/stringToKebab'
import { useConfig } from '../../store/configContext'
import { useApp } from '../../store/appContext'
import { Icon } from '../Icon/Icon'
import { useEvaluateProp } from '../../hooks/useEvaluateProp.js'
import { usePopupMenu } from './usePopupMenu'

/**
 * @import { MouseEvent as ReactMouseEvent, RefObject } from 'react'
 * @import { MenuItemDefinition } from '../../../types.js'
 * @import { ButtonRect, MenuStartPos } from './usePopupMenu'
 */

/**
 * @typedef {Object} MenuItemProps
 * @property {MenuItemDefinition} item
 * @property {boolean} isSelected
 * @property {Set<string>} hiddenButtons
 * @property {Set<string>} disabledButtons
 * @property {Set<string>} pressedButtons
 * @property {string} id - app-level ID prefix for DOM element IDs
 * @property {(event: ReactMouseEvent<HTMLElement>, item: MenuItemDefinition) => void} onItemClick
 */

/**
 * @typedef {Object} PopupMenuProps
 * @property {string} [popupMenuId]
 * @property {string} [buttonId] - id of the button that opens the menu; buttonId or instigatorId is needed
 * @property {string} [instigatorId] - used to find the instigator when there is no buttonId
 * @property {string} [pluginId]
 * @property {MenuStartPos} [startPos]
 * @property {number} [startIndex]
 * @property {RefObject<HTMLUListElement | null>} menuRef
 * @property {MenuItemDefinition[]} items
 * @property {(isOpen: boolean) => void} setIsOpen
 * @property {ButtonRect | null} [buttonRect]
 * @property {boolean} [isOpen]
 */

/** @param {MenuItemProps} props */

const MenuItem = ({
  item,
  isSelected,
  hiddenButtons,
  disabledButtons,
  pressedButtons,
  id,
  onItemClick
}) => (
  <li // NOSONAR
    id={`${id}-${stringToKebab(item.id)}`}
    className={`im-c-popup-menu__item${isSelected ? ' im-c-popup-menu__item--selected' : ''}`}
    role={
      item.isPressed !== undefined || item.pressedWhen
        ? 'menuitemcheckbox'
        : 'menuitem'
    } // NOSONAR
    aria-disabled={disabledButtons.has(item.id) || undefined} // NOSONAR
    aria-checked={
      item.isPressed !== undefined || item.pressedWhen
        ? pressedButtons.has(item.id)
        : undefined
    } // NOSONAR
    hidden={hiddenButtons.has(item.id)}
    onClick={(e) => onItemClick(e, item)} // NOSONAR
  >
    {(item.iconId || item.iconSvgContent) && (
      <Icon id={item.iconId} svgContent={item.iconSvgContent} />
    )}
    <span className="im-c-popup-menu__item-label">{item.label}</span>
  </li>
)

// isOpen defaults to true so direct/standalone usage doesn't need to pass it.
/** @param {PopupMenuProps} props */
export const PopupMenu = ({
  popupMenuId,
  buttonId,
  instigatorId,
  pluginId,
  startPos,
  startIndex,
  menuRef,
  items,
  setIsOpen,
  buttonRect,
  isOpen = true
}) => {
  const { id } = useConfig()
  const {
    buttonRefs,
    buttonConfig,
    hiddenButtons,
    disabledButtons,
    pressedButtons,
    layoutRefs
  } = useApp()
  // One of buttonId and instigatorId is always given
  const instigatorKey = /** @type {string} */ (buttonId ?? instigatorId)
  const instigator = buttonRefs.current[instigatorKey]
  const evaluateProp = useEvaluateProp()

  const {
    index,
    handleMenuKeyDown,
    handleItemClick,
    menuStyle,
    menuDirection,
    menuHAlign
  } = usePopupMenu({
    items,
    hiddenButtons,
    startIndex,
    startPos,
    instigator,
    instigatorKey,
    buttonRefs,
    buttonConfig,
    disabledButtons,
    pluginId,
    evaluateProp,
    id,
    menuRef,
    setIsOpen,
    buttonRect,
    isOpen
  })

  return createPortal(
    <ul // NOSONAR
      ref={menuRef}
      id={popupMenuId}
      className="im-c-popup-menu"
      data-direction={menuDirection}
      data-halign={menuHAlign}
      style={menuStyle}
      role="menu" // NOSONAR
      tabIndex={-1}
      hidden={!isOpen}
      aria-labelledby={instigatorKey}
      aria-activedescendant={
        index >= 0 ? `${id}-${stringToKebab(items[index].id)}` : undefined
      }
      onKeyDown={handleMenuKeyDown}
    >
      {/* Items only mount once open — the <ul> above stays in the DOM either way. */}
      {isOpen &&
        items.map((item, i) => (
          <MenuItem
            key={item.id}
            item={item}
            isSelected={index === i}
            hiddenButtons={hiddenButtons}
            disabledButtons={disabledButtons}
            pressedButtons={pressedButtons}
            id={id}
            onItemClick={handleItemClick}
          />
        ))}
    </ul>,
    layoutRefs?.appContainerRef?.current ?? document.body
  )
}
