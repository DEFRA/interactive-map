// src/core/renderers/mapButtons.js
import { MapButton } from '../components/MapButton/MapButton.jsx'
import { allowedSlots } from './slots.js'
import { groupByKey } from './groupByKey.js'
import { orderItems } from './orderItems.js'
import { classifyPanel, getPanelRole } from '../../utils/getPanelRole.js'
import { logger } from '../../services/logger.js'
import { hidesNothing } from './applicationModes.js'
import { groupBySlot } from './slotHelpers.js'
import { getFocusOptions } from '../../utils/getFocusOptions.js'

/**
 * @import { MouseEvent as ReactMouseEvent } from 'react'
 * @import { AppConfig, AppState, ApplicationModeFilter, ButtonBreakpointConfig, CallbackContext, EvaluateProp,
 *   RegisteredButton, RegisteredMenuItem, SlotItem } from '../../types.js'
 * @import { Breakpoint } from '../../utils/detectBreakpoint.js'
 */

/**
 * A button registry entry: the button id and its config. getMatchingButtons only returns buttons that
 * have a config for the current breakpoint, so the builders below cast `config[breakpoint]` to
 * ButtonBreakpointConfig.
 *
 * @typedef {[string, RegisteredButton]} ButtonEntry
 */

/**
 * What the item builders need to render buttons.
 *
 * @typedef {Object} ButtonRenderContext
 * @property {Breakpoint} breakpoint
 * @property {AppState} appState
 * @property {AppConfig} appConfig
 * @property {EvaluateProp} evaluateProp
 * @property {ApplicationModeFilter} isHiddenByApplicationMode
 */

/**
 * The props of a <SlotButton>.
 *
 * @typedef {Object} SlotButtonProps
 * @property {string} buttonId
 * @property {RegisteredButton} config
 * @property {boolean} [isHidden=false]
 * @property {AppState} appState
 * @property {AppConfig} appConfig
 * @property {EvaluateProp} evaluateProp
 * @property {string} [variant]
 */

/**
 * With no slot, matches buttons for every slot
 *
 * @param {Object} options
 * @param {AppState} options.appState
 * @param {Record<string, RegisteredButton | RegisteredMenuItem> | undefined} options.buttonConfig
 * @param {string} [options.slot]
 * @param {EvaluateProp} options.evaluateProp
 * @returns {ButtonEntry[]}
 */
function getMatchingButtons({ appState, buttonConfig, slot, evaluateProp }) {
  const { breakpoint } = appState
  if (!buttonConfig) {
    return []
  }

  // The filter drops the menu items, so the entries left are buttons
  return /** @type {ButtonEntry[]} */ (
    Object.entries(buttonConfig).filter(([_, config]) => {
      // NOSONAR, extractig to a hleper wouldn't necessarily improve readability
      // Skip menu items — they render inside a parent button's popup, not in a slot
      if (config.isMenuItem) {
        return false
      }

      const bpConfig = config[breakpoint]

      // Dynamic exclusion
      if (
        typeof config.excludeWhen === 'function' &&
        evaluateProp(config.excludeWhen, config.pluginId)
      ) {
        return false
      }

      // Skip buttons marked as inline:false when not in fullscreen mode
      if (config.inline === false && !appState.isFullscreen) {
        return false
      }

      // Skip panel-toggle buttons when the panel is non-dismissible (always visible) at this breakpoint
      if (config.panelId) {
        const panelBpConfig =
          appState.panelConfig?.[config.panelId]?.[breakpoint]
        if (
          panelBpConfig?.open === true &&
          panelBpConfig?.dismissible === false
        ) {
          return false
        }
      }

      // includes() returns false for a button with no config at this breakpoint
      const bpSlot = /** @type {string} */ (bpConfig?.slot)
      if (
        (slot !== undefined && bpConfig?.slot !== slot) ||
        !allowedSlots.button.includes(bpSlot)
      ) {
        return false
      }

      return true
    })
  )
}

/**
 * @param {RegisteredButton} config
 * @param {AppState} appState
 * @param {EvaluateProp} evaluateProp
 * @returns {(e: ReactMouseEvent<HTMLElement>) => void}
 */
function createButtonClickHandler(config, appState, evaluateProp) {
  const isPanelOpen = !!(config.panelId && appState.openPanels[config.panelId])
  const isToggle = config.isPressed !== undefined || !!config.pressedWhen

  return (e) => {
    if (typeof config.onClick === 'function') {
      config.onClick(
        e,
        evaluateProp(
          /** @param {CallbackContext} ctx */ (ctx) => ctx,
          config.pluginId
        )
      )
      if (!isToggle && !config.keepFocus) {
        requestAnimationFrame(() =>
          appState.layoutRefs.viewportRef.current?.focus(
            getFocusOptions(appState.interfaceType)
          )
        )
      }
      return
    }

    if (config.panelId) {
      const triggeringElement = e.currentTarget
      appState.dispatch({
        type: isPanelOpen ? 'CLOSE_PANEL' : 'OPEN_PANEL',
        payload: isPanelOpen
          ? config.panelId
          : {
              panelId: config.panelId,
              props: { triggeringElement },
              ...(config.keepFocus && { focusOnOpen: false })
            }
      })
    }
  }
}

/**
 * @param {ButtonEntry[]} matching
 * @param {AppState} appState
 * @returns {ButtonEntry[]}
 */
function applySlotExclusivity(matching, appState) {
  /** @type {string | null} */
  let exclusivePluginId = null

  for (const [id, config] of matching) {
    if (
      config.exclusiveSlot &&
      !appState.hiddenButtons.has(id) &&
      config.pluginId
    ) {
      if (exclusivePluginId !== null && exclusivePluginId !== config.pluginId) {
        logger.warn(
          `Slot exclusivity conflict: plugins [${exclusivePluginId}, ${config.pluginId}] are both claiming exclusive slot ownership. Showing all buttons.`
        )
        return matching
      }
      exclusivePluginId = config.pluginId
    }
  }

  if (exclusivePluginId === null) {
    return matching
  }

  return matching.filter(([_, config]) => config.pluginId === exclusivePluginId)
}

/**
 * Hidden via toggleButtonState/hiddenWhen, or by an application mode. Either way the button stays
 * mounted (hidden), so its refs, focus-return target and state survive.
 *
 * @param {string} buttonId
 * @param {RegisteredButton} config
 * @param {Pick<ButtonRenderContext, 'appState' | 'isHiddenByApplicationMode'>} ctx
 * @returns {boolean}
 */
const isButtonHidden = (
  buttonId,
  config,
  { appState, isHiddenByApplicationMode }
) =>
  appState.hiddenButtons.has(buttonId) ||
  isHiddenByApplicationMode({ ids: [buttonId], pluginId: config.pluginId })

/**
 * Builds the props for a <SlotButton>. isHidden/variant are top-level props (not derived inside
 * SlotButton) because Actions.jsx also reads them directly off the 'actions' slot's immediate
 * children via React.Children.toArray — they need to be on whatever element ends up there.
 *
 * @param {Omit<SlotButtonProps, 'variant'>} options
 * @returns {SlotButtonProps}
 */
const slotButtonProps = ({
  buttonId,
  config,
  isHidden,
  appState,
  appConfig,
  evaluateProp
}) => ({
  buttonId,
  config,
  appState,
  appConfig,
  evaluateProp,
  isHidden,
  variant: config.variant
})

/**
 * Renders a single button's MapButton element for its slot, computing its click handler
 * and derived state (panel-open, showLabel fallback, etc.) from its config and appState.
 *
 * @param {SlotButtonProps} props
 */
function SlotButton({
  buttonId,
  config,
  isHidden = false,
  appState,
  appConfig,
  evaluateProp
}) {
  // NOSONAR, the inline props read more clearly than a helper would
  /** @type {Partial<ButtonBreakpointConfig>} */
  const bpConfig = config[appState.breakpoint] ?? {}
  const handleClick = createButtonClickHandler(config, appState, evaluateProp)
  const isPanelOpen = !!(config.panelId && appState.openPanels[config.panelId])
  const panelBpConfig = config.panelId
    ? appState.panelConfig?.[config.panelId]?.[appState.breakpoint]
    : undefined
  const panelRole = panelBpConfig
    ? getPanelRole(classifyPanel(panelBpConfig))
    : undefined

  return (
    <MapButton
      buttonId={buttonId}
      iconId={evaluateProp(config.iconId, config.pluginId)}
      iconSvgContent={evaluateProp(config.iconSvgContent, config.pluginId)}
      variant={config.variant}
      label={evaluateProp(config.label, config.pluginId)}
      href={evaluateProp(config.href, config.pluginId)}
      showLabel={bpConfig.showLabel ?? true}
      isDisabled={appState.disabledButtons.has(buttonId)}
      isHidden={isHidden}
      isPressed={
        config.isPressed !== undefined || config.pressedWhen
          ? appState.pressedButtons.has(buttonId)
          : undefined
      }
      isExpanded={
        config.isExpanded !== undefined || config.expandedWhen
          ? appState.expandedButtons.has(buttonId)
          : undefined
      }
      isBusy={
        config.busyWhen
          ? !!evaluateProp(config.busyWhen, config.pluginId)
          : undefined
      }
      isPanelOpen={isPanelOpen}
      panelRole={panelRole}
      onClick={handleClick}
      panelId={config.panelId}
      menuItems={config.menuItems}
      idPrefix={appConfig.id}
      ariaControls={evaluateProp(config.ariaControls, config.pluginId)}
      description={evaluateProp(config.description, config.pluginId)}
    />
  )
}

/**
 * Ungrouped buttons — one result item per button, ordered by its own breakpoint-level
 * slot position.
 *
 * @param {ButtonEntry[]} members
 * @param {ButtonRenderContext} ctx
 * @returns {SlotItem[]}
 */
function buildUngroupedItems(members, ctx) {
  return members.map(([buttonId, config]) => ({
    id: buttonId,
    type: 'button',
    slot: /** @type {ButtonBreakpointConfig} */ (config[ctx.breakpoint]).slot,
    order: config[ctx.breakpoint]?.order ?? 0,
    element: (
      <SlotButton
        key={buttonId}
        {...slotButtonProps({
          buttonId,
          config,
          isHidden: isButtonHidden(buttonId, config, ctx),
          ...ctx
        })}
      />
    )
  }))
}

/**
 * A named group's own slot order/label come from whichever member is encountered first —
 * unlike panel tabs (see groupIntoTabs.js), this is never derived from members' own order:
 * groups render simultaneously (not one-at-a-time like tabs), so an unspecified order
 * defaults to 0, same as every other slot item, rather than borrowing a member's position.
 * A single-member group still degrades to a plain button (no wrapping container), but keeps
 * the group's own slot order rather than falling back to its own breakpoint-level order.
 *
 * @param {string} key
 * @param {ButtonEntry[]} members - at least one, all in the same group
 * @param {ButtonRenderContext} ctx
 * @returns {SlotItem}
 */
function buildGroupItem(key, members, ctx) {
  // groupByKey only makes a bucket for a key it has an item for
  const [, firstConfig] = /** @type {ButtonEntry} */ (members[0])
  // Only grouped buttons are given a key
  const group = /** @type {{ label: string, slotOrder?: number }} */ (
    firstConfig.group
  )
  const order = group.slotOrder ?? 0

  /* istanbul ignore next */
  if (process.env.NODE_ENV !== 'production') {
    const distinctOrders = new Set(
      members.map(([, config]) => config.group?.slotOrder ?? 0)
    )
    if (distinctOrders.size > 1) {
      logger.warn(
        `Button group "${group.label}" has inconsistent slotOrder values (${[...distinctOrders].join(', ')}) across its members — using ${order} (the first member's).`
      )
    }
  }

  if (members.length < 2) {
    const [buttonId, config] = /** @type {ButtonEntry} */ (members[0])
    return {
      id: buttonId,
      type: 'button',
      slot: /** @type {ButtonBreakpointConfig} */ (config[ctx.breakpoint]).slot,
      order,
      element: (
        <SlotButton
          key={buttonId}
          {...slotButtonProps({
            buttonId,
            config,
            isHidden: isButtonHidden(buttonId, config, ctx),
            ...ctx
          })}
        />
      )
    }
  }

  // Order members within the group the same way panel/control content orders within a tab
  const sorted = orderItems(
    members.map(([buttonId, config]) => ({
      id: buttonId,
      order: config[ctx.breakpoint]?.order ?? 0,
      buttonId,
      config,
      isHidden: isButtonHidden(buttonId, config, ctx)
    }))
  )

  return {
    id: `group-${key}`,
    type: 'group',
    slot: /** @type {ButtonBreakpointConfig} */ (firstConfig[ctx.breakpoint])
      .slot,
    order,
    element: (
      <div // NOSONAR - div with role="group" is correct for a button group
        key={`group-${key}`}
        role="group"
        aria-label={group.label}
        className="im-c-button-group"
        // Hidden too once every member is, so an empty group doesn't hold a gap in its slot
        hidden={sorted.every((member) => member.isHidden)}
      >
        {sorted.map(({ buttonId, config, isHidden }) => (
          <SlotButton
            key={buttonId}
            {...slotButtonProps({ buttonId, config, isHidden, ...ctx })}
          />
        ))}
      </div>
    )
  }
}

/**
 * Builds one slot's items from the buttons matched for it
 *
 * @param {ButtonEntry[]} raw
 * @param {ButtonRenderContext} ctx
 * @returns {SlotItem[]}
 */
function buildSlotItems(raw, ctx) {
  const matching = applySlotExclusivity(raw, ctx.appState)

  // Partition into named groups (keyed by kebab-cased group.label) plus one ungrouped bucket
  const buckets = groupByKey({
    items: matching,
    keyFn: ([, config]) => config.group?.label
  })

  /** @type {SlotItem[]} */
  const result = []
  for (const [key, members] of buckets) {
    if (key === null) {
      result.push(...buildUngroupedItems(members, ctx))
    } else {
      result.push(buildGroupItem(key, members, ctx))
    }
  }

  return result
}

/**
 * Maps buttons for the given slot or, with no slot, for every slot. Exclusivity and groups apply
 * within a slot, so matching buttons are split by slot first.
 *
 * @param {Object} options
 * @param {string} [options.slot]
 * @param {AppState} options.appState
 * @param {AppConfig} options.appConfig
 * @param {EvaluateProp} options.evaluateProp
 * @param {ApplicationModeFilter} [options.isHiddenByApplicationMode]
 * @returns {SlotItem[]}
 */
function mapButtons({
  slot,
  appState,
  appConfig,
  evaluateProp,
  isHiddenByApplicationMode = hidesNothing
}) {
  const { buttonConfig, breakpoint } = appState

  // appConfig is not used by getMatchingButtons
  const raw = getMatchingButtons({ appState, buttonConfig, slot, evaluateProp })
  /** @type {ButtonRenderContext} */
  const ctx = {
    breakpoint,
    appState,
    appConfig,
    evaluateProp,
    isHiddenByApplicationMode
  }

  const bySlot = groupBySlot(
    raw,
    ([, config]) =>
      /** @type {ButtonBreakpointConfig} */ (config[breakpoint]).slot
  )

  return [...bySlot.values()].flatMap((entries) => buildSlotItems(entries, ctx))
}

export { mapButtons, getMatchingButtons, applySlotExclusivity, SlotButton }
