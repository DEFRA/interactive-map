import { MenuCheckbox } from './MenuCheckbox.jsx'
import { GroupLegend } from './GroupLegend.jsx'

/** @import { MenuDispatch, MenuGroupConfig, MenuState } from '../../types.js' */

/**
 * A checkbox group. The cast below is safe because a checkbox's entry in the menu state is a boolean.
 *
 * @param {{ dispatch: MenuDispatch, menuGroup: MenuGroupConfig, menuState: MenuState }} props
 */

export const CheckboxGroupWrapper = ({ dispatch, menuGroup, menuState }) => {
  return (
    <GroupLegend menuGroup={menuGroup}>
      {' '}
      {
        // Each menuGroupItem
        menuGroup.items.map((menuGroupItem) => (
          <MenuCheckbox
            key={menuGroupItem.id}
            dispatch={dispatch}
            menuGroupItem={menuGroupItem}
            checked={
              /** @type {boolean | undefined} */ (menuState[menuGroupItem.id])
            }
            onChange={menuGroupItem.handleOnChange}
          />
        ))
      }
    </GroupLegend>
  )
}
