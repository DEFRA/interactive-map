import { RadioGroupWrapper } from './RadioGroupWrapper.jsx'
import { CheckboxGroupWrapper } from './CheckboxGroupWrapper.jsx'

/** @import { MenuDispatch, MenuGroupConfig, MenuState } from '../../types.js' */

/**
 * @param {{ dispatch: MenuDispatch, menuGroup: MenuGroupConfig, menuState: MenuState }} props
 */

export const MenuGroup = ({ menuGroup, dispatch, menuState }) => {
  if (menuGroup.type === 'checkbox') {
    return (
      <CheckboxGroupWrapper
        menuGroup={menuGroup}
        dispatch={dispatch}
        menuState={menuState}
      />
    )
  } else {
    return (
      <RadioGroupWrapper
        menuGroup={menuGroup}
        dispatch={dispatch}
        menuState={menuState}
      />
    )
  }
}
