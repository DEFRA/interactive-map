import { useRef, useState, useEffect, cloneElement } from 'react'
import { useApp } from '../../store/appContext'
import { getTooltipPosition } from './getTooltipPosition.js'

/**
 * @import { ReactElement, ReactNode, Ref, SyntheticEvent } from 'react'
 * @import { TooltipSide } from './getTooltipPosition.js'
 */

/**
 * @typedef {'onMouseEnter' | 'onMouseLeave' | 'onMouseDown' | 'onKeyDown' | 'onFocus' | 'onBlur'}
 *   TriggerHandlerName
 */

/**
 * The props of the trigger that the tooltip reads, so it can keep the trigger's own ref and handlers.
 *
 * @typedef {{ ref?: Ref<HTMLElement>, 'aria-labelledby'?: string, 'aria-describedby'?: string }
 *   & Partial<Record<TriggerHandlerName, (event: SyntheticEvent) => void>>} TriggerProps
 */

/**
 * @typedef {Object} TooltipTextProps
 * @property {string} tooltipId
 * @property {ReactNode} [label]
 * @property {string} [description]
 */

/**
 * @typedef {Object} TooltipProps
 * @property {ReactElement<TriggerProps>} children - the element the tooltip is for
 * @property {ReactNode} [label] - names the trigger
 * @property {string} [description] - describes the trigger
 */

let tooltipIdCounter = 0
const showDelay = 500
const hideDelay = 0

// The label names the trigger (aria-labelledby) and the description describes it (aria-describedby).
// With both, they're shown together, each in its own element so neither is read twice.
/** @param {TooltipTextProps} props */
const TooltipText = ({ tooltipId, label, description }) => (
  <>
    {label && <span id={`${tooltipId}-label`}>{label}</span>}
    {label && description && ': '}
    {description && <span id={`${tooltipId}-description`}>{description}</span>}
  </>
)

// sonarjs/disable-next-line function-name
/** @param {TooltipProps} props */
export const Tooltip = ({ children, label, description }) => {
  const { interfaceType } = useApp()
  const triggerRef = useRef(/** @type {HTMLElement | null} */ (null))
  const tooltipRef = useRef(/** @type {HTMLDivElement | null} */ (null))
  const [visible, setVisible] = useState(false)
  const [focused, setFocused] = useState(false)
  const [position, setPosition] = useState(
    /** @type {TooltipSide | null} */ (null)
  )
  const [tooltipId] = useState(() => {
    tooltipIdCounter += 1
    return `tooltip-${tooltipIdCounter}`
  })

  const showTimeout = useRef(
    /** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined)
  )
  const hideTimeout = useRef(
    /** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined)
  )

  const cancel = () => {
    clearTimeout(showTimeout.current)
    setVisible(false)
  }

  const show = () => {
    clearTimeout(hideTimeout.current)
    showTimeout.current = setTimeout(() => setVisible(true), showDelay)
  }

  const hide = () => {
    clearTimeout(showTimeout.current)
    hideTimeout.current = setTimeout(() => setVisible(false), hideDelay)
  }

  useEffect(() => {
    /** @param {KeyboardEvent} e */
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        clearTimeout(showTimeout.current)
        clearTimeout(hideTimeout.current)
        setVisible(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    if (visible) {
      const pos = getTooltipPosition(triggerRef.current)
      setPosition(pos)
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      clearTimeout(showTimeout.current)
      clearTimeout(hideTimeout.current)
    }
  }, [visible])

  // Merge refs - call both the Tooltip's internal ref and any ref passed from the child
  /** @param {HTMLElement | null} node */
  const mergeRefs = (node) => {
    triggerRef.current = node

    // In React 19, ref is a regular prop
    const childRef = children.props?.ref
    if (typeof childRef === 'function') {
      childRef(node)
    } else if (childRef && typeof childRef === 'object') {
      childRef.current = node
    } else {
      // No action
    }
  }

  // Runs the trigger's own handler after the tooltip's, so the trigger keeps its own behaviour
  // (such as a menu button's keyboard handling)
  /**
   * @param {TriggerHandlerName} name
   * @param {() => void} handler
   * @returns {(event: SyntheticEvent) => void}
   */
  const withChildHandler = (name, handler) => (event) => {
    handler()
    children.props?.[name]?.(event)
  }

  const childWithProps = cloneElement(children, {
    ref: mergeRefs,
    onMouseEnter: withChildHandler('onMouseEnter', show),
    onMouseLeave: withChildHandler('onMouseLeave', hide),
    onMouseDown: withChildHandler('onMouseDown', cancel),
    onKeyDown: withChildHandler('onKeyDown', cancel),
    onFocus: withChildHandler('onFocus', () => {
      if (interfaceType === 'keyboard') {
        show()
      }
      setFocused(true)
    }),
    onBlur: withChildHandler('onBlur', () => {
      hide()
      setFocused(false)
    }),
    'aria-labelledby': label ? `${tooltipId}-label` : undefined,
    'aria-describedby': description ? `${tooltipId}-description` : undefined
  })

  return (
    <div
      className={`im-c-tooltip-wrapper${focused ? ' im-c-tooltip-wrapper--has-focus' : ''}`}
    >
      {childWithProps}
      <div
        id={tooltipId}
        ref={tooltipRef}
        className={`im-c-tooltip im-c-tooltip--${position || 'hidden'} ${visible ? 'im-c-tooltip--is-visible' : ''}`}
        role="tooltip"
        aria-hidden={!visible}
      >
        <TooltipText
          tooltipId={tooltipId}
          label={label}
          description={description}
        />
      </div>
    </div>
  )
}
