import React from 'react'
import { useApp } from '../../store/appContext'

/** @import { ReactElement, ReactNode } from 'react' */

/** @typedef {ReactElement<{ isHidden?: boolean, variant?: string }>} ActionElement */

/**
 * @typedef {Object} ActionsProps
 * @property {string} [slot] - the slot the actions are rendered in (not used)
 * @property {ReactNode} [children]
 */

// sonarjs/disable-next-line function-name
/** @param {ActionsProps} props */
export const Actions = ({ children }) => {
  const { openPanels, panelConfig, breakpoint } = useApp()

  const childArray = React.Children.toArray(children)
  // Text children have no props, so props?. skips them
  const hasVisibleChild = /** @type {ActionElement[]} */ (childArray).some(
    (c) => c.props?.isHidden === false && c.props?.variant !== 'touch'
  )

  // If a panel exists above we need so css adjustment
  const isBottomSlotUsed = Object.keys(openPanels).some((panelId) => {
    return (
      breakpoint === 'mobile' &&
      panelConfig[panelId]?.[breakpoint]?.slot === 'drawer'
    )
  })

  const className = [
    'im-c-panel',
    'im-c-actions',
    !hasVisibleChild && 'im-c-actions--hidden',
    isBottomSlotUsed && 'im-c-actions--border-top'
  ]
    .filter(Boolean)
    .join(' ')

  return <div className={className}>{children}</div>
}
