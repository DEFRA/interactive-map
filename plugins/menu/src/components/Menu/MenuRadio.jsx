import { isVisibleWhen } from '../../registry/isVisibleWhen.js'
import { useIdPrefix } from './useIdPrefix.jsx'

/** @import { ChangeEventHandler } from 'react' */
/** @import { MenuItemConfig } from '../../types.js' */

/**
 * @typedef {Object} MenuRadioProps
 * @property {MenuItemConfig} menuGroupItem
 * @property {string} name - the radio group's name
 * @property {boolean} checked
 * @property {ChangeEventHandler<HTMLInputElement>} onChange
 */

/** @param {MenuRadioProps} props */
export const MenuRadio = ({ menuGroupItem, name, checked, onChange }) => {
  const itemClass = 'im-c-menu__item govuk-radios govuk-radios--small"'
  const itemId = useIdPrefix(`radio-${menuGroupItem.id}`)
  const { visibleWhen } = menuGroupItem
  const visible = visibleWhen ? isVisibleWhen(visibleWhen) : true
  if (!visible) {
    return null
  }
  return (
    <div className={itemClass} data-module="govuk-radios">
      <div className="govuk-radios__item">
        <input
          id={itemId}
          className="govuk-radios__input"
          type="radio"
          name={name}
          value={menuGroupItem.id}
          checked={checked}
          onChange={onChange}
        />
        <label
          className="im-c-menu__item-label govuk-label govuk-radios__label"
          htmlFor={itemId}
        >
          {menuGroupItem.label}
        </label>
      </div>
    </div>
  )
}
