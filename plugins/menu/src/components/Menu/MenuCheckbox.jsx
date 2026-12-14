import { useIdPrefix } from './useIdPrefix.jsx'

/** @import { ChangeEvent } from 'react' */
/** @import { MenuDispatch, MenuItemConfig } from '../../types.js' */

/**
 * @typedef {Object} MenuCheckboxProps
 * @property {MenuDispatch} dispatch
 * @property {MenuItemConfig} menuGroupItem
 * @property {(checked: boolean) => void} [onChange] - called with the new checked state
 * @property {boolean} [checked]
 */

/** @param {MenuCheckboxProps} props */
export const MenuCheckbox = ({
  dispatch,
  menuGroupItem,
  onChange,
  checked
}) => {
  const itemClass = `im-c-menu__item govuk-checkboxes govuk-checkboxes--small${checked ? '' : ' im-c-menu__item--checked'}`
  const itemId = useIdPrefix(`checkbox-${menuGroupItem.id}`)

  /** @param {ChangeEvent<HTMLInputElement>} event */
  const handleOnChange = (event) => {
    const _checked = Boolean(event.target?.checked)
    if (onChange) {
      // The menu config can optionally pass handleOnChange, which is passed in as onChange
      // and called here
      onChange(_checked)
    }
    // Also update the menu state, so any visibleWhen implementations can also handle it
    dispatch({
      type: 'UPDATE_MENU_STATE',
      payload: { [menuGroupItem.id]: _checked }
    })
  }

  return (
    <div key={itemId} className={itemClass} data-module="govuk-checkboxes">
      <div className="govuk-checkboxes__item">
        <input
          className="govuk-checkboxes__input"
          id={itemId}
          name={itemId}
          type="checkbox"
          checked={checked}
          onChange={handleOnChange}
        />
        <label
          className="im-c-menu__item-label govuk-label govuk-checkboxes__label"
          htmlFor={itemId}
        >
          {menuGroupItem.label}
        </label>
      </div>
    </div>
  )
}
