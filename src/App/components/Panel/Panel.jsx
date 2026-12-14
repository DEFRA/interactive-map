import React, { useRef, useEffect, useMemo } from 'react'
import { useConfig } from '../../store/configContext'
import { useApp } from '../../store/appContext'
import { stringToKebab } from '../../../utils/stringToKebab.js'
import { getPanelElementId } from '../../../utils/getPanelElementId.js'
import { focusAfterPanelClose } from '../../../utils/focusAfterPanelClose.js'
import { useModalPanelBehaviour } from '../../hooks/useModalPanelBehaviour.js'
import { useIsScrollable } from '../../hooks/useIsScrollable.js'
import { classifyPanel, getPanelRole } from '../../../utils/getPanelRole.js'
import { Icon } from '../Icon/Icon'
import { Tabs } from '../Tabs/Tabs.jsx'

/**
 * @import { ComponentType, HTMLAttributes, ReactNode, RefObject } from 'react'
 * @import { PanelBreakpointConfig, PanelOpenProps, RegisteredPanel, SlotItem } from '../../../types.js'
 * @import { Tab } from '../../renderer/groupIntoTabs.js'
 */

/** @typedef {HTMLAttributes<HTMLDivElement> & { 'data-slot': string }} PanelElementProps */

/**
 * @typedef {HTMLAttributes<HTMLDivElement> & { ref: RefObject<HTMLDivElement | null> }} PanelBodyElementProps
 */

/**
 * @typedef {Object} BodyContentProps
 * @property {SlotItem[]} [items]
 * @property {ComponentType<PanelOpenProps>} [WrappedChild]
 * @property {PanelOpenProps} [props]
 * @property {ReactNode} [children]
 */

/**
 * @typedef {BodyContentProps & {
 *   innerHtmlProp: { __html: string } | null,
 *   tabs?: Tab<SlotItem>[],
 *   bodyProps: PanelBodyElementProps,
 *   panelBodySlot: string
 * }} PanelBodyProps
 */

/**
 * @typedef {Object} PanelProps
 * @property {string} panelId
 * @property {RegisteredPanel} panelConfig
 * @property {PanelOpenProps} [props] - the props the panel was opened with
 * @property {boolean} [focusOnOpen]
 * @property {ComponentType<PanelOpenProps>} [WrappedChild] - legacy body content, when there are no items
 * @property {SlotItem[]} [items]
 * @property {Tab<SlotItem>[]} [tabs]
 * @property {string} label
 * @property {string | null} [html] - static HTML for the body
 * @property {ReactNode} [children]
 * @property {boolean} [isOpen=true]
 * @property {boolean} [isHidden=false]
 * @property {RefObject<HTMLElement | null>} [rootRef] - used in place of the panel's own ref
 */

/**
 * @param {PanelBreakpointConfig} bpConfig
 * @param {EventTarget | null | undefined} triggeringElement
 * @param {boolean | undefined} focus
 * @param {boolean | undefined} focusOnOpen
 */

const computePanelState = (bpConfig, triggeringElement, focus, focusOnOpen) => {
  const { isModal, isAside, isDismissible, isDialog } = classifyPanel(bpConfig)
  const shouldFocus =
    isModal ||
    focusOnOpen === true ||
    (focusOnOpen !== false &&
      focus !== false &&
      (focus === true || Boolean(triggeringElement)))
  // A panel in a button slot is opened by that button, whose parent is its wrapper element
  const buttonContainerEl = bpConfig.slot.endsWith('button')
    ? /** @type {Element | null | undefined} */ (
        /** @type {Node | null | undefined} */ (triggeringElement)?.parentNode
      )
    : undefined
  return {
    isAside,
    isDialog,
    isModal,
    isDismissible,
    shouldFocus,
    buttonContainerEl
  }
}

// Keyboard users get the browser's own scroll to the focused panel. Others are only scrolled when
// the top of the panel is off screen, and only as far as needed, so a click never moves a panel
// they can already see, but never opens one they can't
/**
 * @param {HTMLElement} panel
 * @param {string} interfaceType
 */
const focusOpenedPanel = (panel, interfaceType) => {
  if (interfaceType === 'keyboard') {
    panel.focus()
    return
  }
  panel.focus({ preventScroll: true })
  const { top } = panel.getBoundingClientRect()
  if (top < 0 || top >= window.innerHeight) {
    panel.scrollIntoView({ block: 'nearest' })
  }
}

/**
 * @param {string} slot
 * @param {boolean} showLabel
 * @returns {string}
 */
const buildPanelClassNames = (slot, showLabel) =>
  ['im-c-panel', `im-c-panel--${slot}`, !showLabel && 'im-c-panel--no-heading']
    .filter(Boolean)
    .join(' ')

/**
 * @param {boolean} showLabel
 * @param {boolean} isDismissible
 * @returns {string}
 */
const buildPanelBodyClassNames = (showLabel, isDismissible) =>
  [
    'im-c-panel__body',
    !showLabel && isDismissible && 'im-c-panel__body--offset'
  ]
    .filter(Boolean)
    .join(' ')

/**
 * @param {Object} options
 * @param {string} options.elementId
 * @param {boolean} options.shouldFocus
 * @param {boolean} options.isDialog
 * @param {boolean} options.isDismissible
 * @param {boolean} options.isModal
 * @param {string} [options.width]
 * @param {string} options.panelClass
 * @param {string} options.slot
 * @param {boolean} options.isOpen
 * @param {boolean} options.isHidden
 * @returns {PanelElementProps}
 */
const buildPanelProps = ({
  elementId,
  shouldFocus,
  isDialog,
  isDismissible,
  isModal,
  width,
  panelClass,
  slot,
  isOpen,
  isHidden
}) => ({
  id: elementId,
  'aria-labelledby': `${elementId}-label`,
  tabIndex: shouldFocus ? -1 : undefined, // nosonar
  role: getPanelRole({ isDialog, isDismissible }),
  'aria-modal': isDialog && isModal ? 'true' : undefined,
  style: width ? { width } : undefined,
  className: panelClass,
  'data-slot': slot,
  // Panel is mounted permanently (see mapPanels.js); hidden is what actually opens/closes it. An
  // open panel can also be hidden by another plugin's exclusive control, staying open underneath.
  hidden: !isOpen || isHidden
})

/**
 * @param {Object} options
 * @param {RefObject<HTMLDivElement | null>} options.bodyRef
 * @param {string} options.panelBodyClass
 * @param {boolean} options.isBodyScrollable
 * @param {string} options.elementId
 * @returns {PanelBodyElementProps}
 */
const buildBodyProps = ({
  bodyRef,
  panelBodyClass,
  isBodyScrollable,
  elementId
}) => ({
  ref: bodyRef,
  className: panelBodyClass,
  tabIndex: isBodyScrollable ? 0 : undefined, // nosonar
  role: isBodyScrollable ? 'region' : undefined,
  'aria-labelledby': isBodyScrollable ? `${elementId}-label` : undefined
})

// Renders the panel body's content: an ordered list of items (own content plus any
// controls injected via the `<panelId>-panel` slot convention), or the legacy single
// WrappedChild/children shape for callers that don't build an items list (e.g. HtmlElementHost).
// Tabbed content is handled separately by Panel itself — see the tabs handling below — since
// the tablist needs to render outside this component's scrollable body, not inside it.
/** @param {BodyContentProps} props */
const BodyContent = ({ items, WrappedChild, props, children }) => {
  // NOSONAR
  if (items) {
    return items.map((item) => (
      <React.Fragment key={item.id}>{item.element}</React.Fragment>
    ))
  }
  return WrappedChild ? <WrappedChild {...props} /> : children
}

// Chooses between the three body shapes: static html, tabbed, or the flat BodyContent above.
// .im-c-panel__body (bodyProps) always wraps everything, completely unchanged — same padding/
// overflow/box role it's always had, which is also what the tablist and tabpanel need to pick
// up their own inset from by simply being nested inside it. Only the scrollable-region
// behaviour (ref/tabIndex/role/aria-labelledby) moves down onto <Tabs>' own tabpanel div via
// panelProps when tabbed, since that's the part that should actually scroll/receive focus —
// the tablist (rendered by <Tabs> itself, ahead of the tabpanel) stays outside that inner
// scroll boundary so it can't scroll away with long tab content. The tabpanel's own focus ring
// clearance (so it isn't flush against its content) is a CSS-only concern — see
// Panel.module.scss's .im-c-tabs__panel override.
/** @param {PanelBodyProps} props */
const PanelBody = ({
  innerHtmlProp,
  tabs,
  items,
  WrappedChild,
  props,
  children,
  bodyProps,
  panelBodySlot
}) => {
  // NOSONAR
  if (innerHtmlProp) {
    return <div {...bodyProps} dangerouslySetInnerHTML={innerHtmlProp} /> // nosonar
  }
  const { className, ...scrollableProps } = bodyProps
  if (tabs) {
    return (
      <div className={className} data-panel-slot={panelBodySlot}>
        <Tabs
          tabs={tabs.map((tab) => ({
            // groupIntoTabs is given a fallback label, so every tab has a name
            name: /** @type {string} */ (tab.name),
            content: tab.items.map((item) => (
              <React.Fragment key={item.id}>{item.element}</React.Fragment>
            ))
          }))}
          panelProps={scrollableProps}
        />
      </div>
    )
  }
  return (
    <div {...bodyProps} data-panel-slot={panelBodySlot}>
      {' '}
      {/* nosonar */}
      <BodyContent items={items} WrappedChild={WrappedChild} props={props}>
        {children}
      </BodyContent>
    </div>
  )
}

// sonarjs/disable-next-line function-name
/** @param {PanelProps} props */
export const Panel = ({
  panelId,
  panelConfig,
  props,
  focusOnOpen,
  WrappedChild,
  items,
  tabs,
  label,
  html,
  children,
  isOpen = true,
  isHidden = false,
  rootRef
}) => {
  const { id } = useConfig()
  const { dispatch, breakpoint, layoutRefs, interfaceType } = useApp()

  const rootEl = document.getElementById(`${id}-im-app`)
  const bpConfig = panelConfig[breakpoint]
  const elementId = getPanelElementId(id, panelId)

  const {
    isAside,
    isDialog,
    isModal,
    isDismissible,
    shouldFocus,
    buttonContainerEl
  } = computePanelState(
    bpConfig,
    props?.triggeringElement,
    panelConfig.focus,
    focusOnOpen
  ) // nosonar

  // For persistent panels, gate modal behaviour on open state
  const isModalActive = isModal && isOpen

  const mainRef = layoutRefs.mainRef
  const internalPanelRef = useRef(/** @type {HTMLElement | null} */ (null))
  const bodyRef = useRef(/** @type {HTMLDivElement | null} */ (null))
  const prevIsOpenRef = useRef(isOpen)
  const isBodyScrollable = useIsScrollable(bodyRef)

  // Merge internal ref with optional external rootRef
  const panelRef = rootRef || internalPanelRef

  const handleClose = () => {
    // The element that opened the panel is always an HTML element
    focusAfterPanelClose({
      triggeringElement: /** @type {HTMLElement | null | undefined} */ (
        props?.triggeringElement
      ),
      viewportRef: layoutRefs.viewportRef,
      interfaceType
    })
    dispatch({ type: 'CLOSE_PANEL', payload: panelId })
  }

  useModalPanelBehaviour({
    mainRef,
    panelRef,
    isModal: isModalActive,
    isAside,
    rootEl,
    buttonContainerEl,
    handleClose
  })

  useEffect(() => {
    // Focus on initial mount (non-persistent) or when isOpen transitions to true (persistent)
    const justOpened = isOpen && !prevIsOpenRef.current
    prevIsOpenRef.current = isOpen

    if (shouldFocus && (justOpened || isOpen)) {
      // The panel is mounted when the effect runs
      focusOpenedPanel(
        /** @type {HTMLElement} */ (panelRef.current),
        interfaceType
      )
    }
  }, [isOpen])

  const panelClass = buildPanelClassNames(
    bpConfig.slot,
    bpConfig.showLabel ?? true
  )
  const panelBodyClass = buildPanelBodyClassNames(
    bpConfig.showLabel ?? true,
    isDismissible
  )
  const innerHtmlProp = useMemo(() => (html ? { __html: html } : null), [html])

  const panelProps = buildPanelProps({
    elementId,
    shouldFocus,
    isDialog,
    isDismissible,
    isModal,
    width: bpConfig.width,
    panelClass,
    slot: bpConfig.slot,
    isOpen,
    isHidden
  })
  const bodyProps = buildBodyProps({
    bodyRef,
    panelBodyClass,
    isBodyScrollable,
    elementId
  })
  // DOM anchor for controls DOM-projected via the JS/consumer-HTML API — see HtmlElementHost.jsx.
  // Only present on the items-capable body below: dangerouslySetInnerHTML owns the static-html
  // body's children, so it can't also host controls injected via the panel-slot convention.
  const panelBodySlot = `${stringToKebab(panelId)}-panel`

  return (
    <div // nosonar
      // The ref is only ever given this div, which is an HTMLElement
      ref={/** @type {RefObject<HTMLDivElement | null>} */ (panelRef)}
      {...panelProps}
    >
      <h2
        id={`${elementId}-label`}
        className={
          (bpConfig.showLabel ?? true)
            ? 'im-c-panel__heading im-e-heading-m'
            : 'im-u-visually-hidden'
        }
      >
        {label}
      </h2>

      {isDismissible && (
        <button
          type="button"
          aria-label={`Close ${label}`}
          className="im-c-panel__close"
          onClick={handleClose}
        >
          <Icon id="close" />
        </button>
      )}

      <PanelBody
        innerHtmlProp={innerHtmlProp}
        tabs={tabs}
        items={items}
        WrappedChild={WrappedChild}
        props={props}
        bodyProps={bodyProps}
        panelBodySlot={panelBodySlot}
      >
        {children}
      </PanelBody>
    </div>
  )
}
