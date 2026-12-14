/** @import { ReactNode } from 'react' */
/** @import { MenuGroupConfig } from '../../types.js' */

/**
 * Wraps a group's options in a fieldset with a legend, when the group has a label.
 *
 * @param {{ menuGroup: MenuGroupConfig, children?: ReactNode }} props
 */
export const GroupLegend = ({ menuGroup, children }) => {
  const label = menuGroup.groupLabel || menuGroup.label
  if (!label) {
    return <>{children}</>
  }
  const wrapperClass = 'govuk-form-group im-c-menu-group'
  return (
    <div key={menuGroup.id} className={wrapperClass}>
      <fieldset className='im-c-menu-group__fieldset'>
        <legend className='im-c-menu-group__legend'>
          <h3> {label} </h3>
        </legend>
        {children}
      </fieldset>
    </div>
  )
}
