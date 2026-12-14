import { isVisibleWhen } from '../../registry/isVisibleWhen.js'
import { MenuRadio } from './MenuRadio.jsx'
import { GroupLegend } from './GroupLegend.jsx'

/** @import { ChangeEvent } from 'react' */
/** @import { MenuDispatch, MenuGroupConfig, MenuState } from '../../types.js' */

/**
 * @param {{ dispatch: MenuDispatch, menuGroup: MenuGroupConfig, menuState: MenuState }} props
 */
export const RadioGroupWrapper = ({ menuState, dispatch, menuGroup }) => {
  const { id, items, visibleWhen } = menuGroup
  const visible = visibleWhen ? isVisibleWhen(visibleWhen) : true
  if (!visible) {
    return null
  }

  const value = menuState[id]
  /** @param {ChangeEvent<HTMLInputElement>} event */
  const handleChange = (event) => {
    dispatch({
      type: 'UPDATE_MENU_STATE',
      payload: { [id]: event.target.value }
    })
  }

  return (
    <GroupLegend menuGroup={menuGroup}>
      <div
        className="govuk-radios govuk-radios--small"
        data-module="govuk-radios"
      >
        {items.map((menuGroupItem) => (
          <MenuRadio
            key={menuGroupItem.id}
            menuGroupItem={menuGroupItem}
            name={id}
            checked={menuGroupItem.id === value}
            onChange={handleChange}
          />
        ))}
      </div>
    </GroupLegend>
  )
}
