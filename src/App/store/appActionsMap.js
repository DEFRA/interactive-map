// src/App/store/appActionsMap.js
import { getIsFullscreen } from '../../utils/getIsFullscreen.js'
import { shallowEqual } from '../../utils/shallowEqual.js'
import {
  registerButton as registerButtonFn,
  addButton as addButtonFn
} from '../registry/buttonRegistry.js'
import {
  registerPanel as registerPanelFn,
  addPanel as addPanelFn,
  removePanel as removePanelFn
} from '../registry/panelRegistry.js'
import {
  registerControl as registerControlFn,
  addControl as addControlFn
} from '../registry/controlRegistry.js'

/**
 * @import { AppActionHandler, AppStateValues, HostButtonDefinition, OpenPanel, PanelDefinition,
 *   PanelOpenProps, RegisteredButton, RegisteredControl, RegisteredMenuItem, RegisteredPanel,
 *   Sides } from '../../types.js'
 * @import { Breakpoint } from '../../utils/detectBreakpoint.js'
 */

// Interal helper
/**
 * Works out the open panels after opening a panel at a breakpoint.
 *
 * @param {AppStateValues} state
 * @param {string} panelId
 * @param {Breakpoint} breakpoint
 * @param {PanelOpenProps} props
 * @param {boolean} [focusOnOpen]
 * @returns {Record<string, OpenPanel>}
 */
function buildOpenPanels(state, panelId, breakpoint, props, focusOnOpen) {
  const panelConfig = state.panelConfig || state.panelRegistry.getPanelConfig()
  const bpConfig = panelConfig[panelId]?.[breakpoint]
  // Missing panel, or no config at this breakpoint: leave the open panels unchanged.
  if (!bpConfig) {
    return state.openPanels
  }

  const isExclusiveNonModal = !!bpConfig.exclusive && !bpConfig.modal
  const isModal = !!bpConfig.modal

  // Remove exclusive panels
  const filteredPanels = Object.fromEntries(
    Object.entries(state.openPanels).filter(
      ([key]) => !panelConfig[key]?.[breakpoint]?.exclusive
    )
  )

  return {
    ...(isExclusiveNonModal ? {} : filteredPanels),
    ...(isModal ? state.openPanels : {}),
    [panelId]: { props, ...(focusOnOpen !== undefined && { focusOnOpen }) }
  }
}

/**
 * @param {AppStateValues} state
 * @param {Partial<AppStateValues>} payload
 * @returns {AppStateValues}
 */
const setMedia = (state, payload) => {
  return {
    ...state,
    ...payload
  }
}

/**
 * @param {AppStateValues} state
 * @param {boolean} payload - whether the app is fullscreen
 * @returns {AppStateValues}
 */
const setHybridFullscreen = (state, payload) => {
  return {
    ...state,
    isFullscreen: payload
  }
}

/**
 * @param {AppStateValues} state
 * @param {{ breakpoint: Breakpoint, behaviour: string, hybridWidth?: number | null, maxMobileWidth?: number }}
 *   payload
 * @returns {AppStateValues}
 */
const setBreakpoint = (state, payload) => {
  const { behaviour, hybridWidth, maxMobileWidth } = payload
  const panelIds = Object.keys(state.openPanels)
  const lastPanelId = panelIds[panelIds.length - 1] // NOSONAR .length - 1 used instead of .at(-1) for wider browser support

  // For hybrid, isFullscreen is controlled by media query via SET_HYBRID_FULLSCREEN
  // For other behaviours, calculate it here
  const isFullscreen =
    behaviour === 'hybrid'
      ? state.isFullscreen
      : getIsFullscreen({ behaviour, hybridWidth, maxMobileWidth })

  const transitionedOpenPanels = lastPanelId
    ? buildOpenPanels(
        state,
        lastPanelId,
        payload.breakpoint,
        state.openPanels[lastPanelId]?.props || {}
      )
    : {}

  // Restore panels that are non-dismissible and always open at the new breakpoint
  const panelConfig = state.panelConfig || state.panelRegistry.getPanelConfig()
  const persistentPanels = Object.fromEntries(
    Object.entries(panelConfig)
      .filter(([panelId, config]) => {
        const bpConfig = config[payload.breakpoint]
        return (
          bpConfig?.open === true &&
          bpConfig?.dismissible === false &&
          !transitionedOpenPanels[panelId]
        )
      })
      .map(([panelId]) => [panelId, state.openPanels[panelId] || { props: {} }])
  )

  return {
    ...state,
    breakpoint: payload.breakpoint,
    isFullscreen,
    previousOpenPanels: state.openPanels,
    openPanels: { ...transitionedOpenPanels, ...persistentPanels }
  }
}

/**
 * @param {AppStateValues} state
 * @param {AppStateValues['interfaceType']} payload
 * @returns {AppStateValues}
 */
const setInterfaceType = (state, payload) => {
  if (state.interfaceType === payload) {
    return state
  }
  return {
    ...state,
    interfaceType: payload
  }
}

/**
 * @param {AppStateValues} state
 * @param {{ panelId: string, props?: PanelOpenProps, focusOnOpen?: boolean }} payload
 * @returns {AppStateValues}
 */
const openPanel = (state, payload) => {
  const { panelId, props = {}, focusOnOpen } = payload
  const openPanels = buildOpenPanels(
    state,
    panelId,
    state.breakpoint,
    props,
    focusOnOpen
  )
  if (openPanels === state.openPanels) {
    return state
  }

  return {
    ...state,
    previousOpenPanels: state.openPanels,
    openPanels
  }
}

/**
 * @param {AppStateValues} state
 * @param {string} payload - the panel id
 * @returns {AppStateValues}
 */
const closePanel = (state, payload) => {
  const { [payload]: _, ...remainingPanels } = state.openPanels

  return {
    ...state,
    previousOpenPanels: state.openPanels,
    openPanels: remainingPanels
  }
}

/**
 * @param {AppStateValues} state
 * @returns {AppStateValues}
 */
const closeAllPanels = (state) => {
  return {
    ...state,
    previousOpenPanels: state.openPanels,
    openPanels: {}
  }
}

/**
 * @param {AppStateValues} state
 * @returns {AppStateValues}
 */
const restorePreviousPanels = (state) => {
  return {
    ...state,
    openPanels: state.previousOpenPanels || {},
    previousOpenPanels: state.openPanels
  }
}

/**
 * @param {string[] | null} first
 * @param {string[] | null} second
 * @returns {boolean}
 */
const isSameList = (first, second) =>
  first === second ||
  (!!first &&
    !!second &&
    first.length === second.length &&
    first.every((id, i) => id === second[i]))

// Application modes are a stack of { id, include, exclude }, most recently set last (see
// applicationModes.js for what they show). Setting a mode replaces any existing entry for that id
// and moves it to the end; clearing removes it, whoever set it, so the mode underneath takes over.
/**
 * @param {AppStateValues} state
 * @param {{ id: string, include?: string[] | null, exclude?: string[] | null }} payload
 * @returns {AppStateValues}
 */
const setApplicationMode = (state, { id, include = null, exclude = null }) => {
  const entries = state.applicationModeEntries
  const last = entries[entries.length - 1] // NOSONAR, .length - 1 used instead of .at(-1) for wider browser support
  if (
    last?.id === id &&
    isSameList(last.include, include) &&
    isSameList(last.exclude, exclude)
  ) {
    return state
  }
  return {
    ...state,
    applicationModeEntries: [
      ...entries.filter((entry) => entry.id !== id),
      { id, include, exclude }
    ]
  }
}

/**
 * @param {AppStateValues} state
 * @param {string} id - the application mode id
 * @returns {AppStateValues}
 */
const clearApplicationMode = (state, id) => {
  const remaining = state.applicationModeEntries.filter(
    (entry) => entry.id !== id
  )
  return remaining.length === state.applicationModeEntries.length
    ? state
    : { ...state, applicationModeEntries: remaining }
}

/**
 * @param {AppStateValues} state
 * @returns {AppStateValues}
 */
const toggleNudgeStep = (state) => {
  return {
    ...state,
    nudgeStepSize: state.nudgeStepSize === 'small' ? 'large' : 'small'
  }
}

/**
 * @param {AppStateValues} state
 * @returns {AppStateValues}
 */
const setPluginsEvaluated = (state) =>
  state.arePluginsEvaluated ? state : { ...state, arePluginsEvaluated: true }

/**
 * @param {AppStateValues} state
 * @returns {AppStateValues}
 */
const clearPluginsEvaluated = (state) =>
  state.arePluginsEvaluated ? { ...state, arePluginsEvaluated: false } : state

/**
 * @param {AppStateValues} state
 * @returns {AppStateValues}
 */
const setListboxActive = (state) =>
  state.listboxIsActive ? state : { ...state, listboxIsActive: true }

/**
 * @param {AppStateValues} state
 * @param {{ safeZoneInset: Sides, syncMapPadding?: boolean }} payload
 * @returns {AppStateValues}
 */
const setSafeZoneInset = (state, { safeZoneInset, syncMapPadding = true }) => {
  return shallowEqual(state.safeZoneInset, safeZoneInset)
    ? state
    : {
        ...state,
        safeZoneInset,
        syncMapPadding,
        isLayoutReady: true
      }
}

/**
 * @param {AppStateValues} state
 * @param {boolean} payload - whether the app is visible
 * @returns {AppStateValues}
 */
const toggleAppVisible = (state, payload) => {
  return {
    ...state,
    appVisible: payload
  }
}

/**
 * @param {AppStateValues} state
 * @param {{ id: string, isDisabled: boolean }} payload
 * @returns {AppStateValues}
 */
const toggleButtonDisabled = (state, payload) => {
  const { id, isDisabled } = payload
  const updated = new Set(state.disabledButtons)

  if (isDisabled) {
    updated.add(id)
  } else {
    updated.delete(id)
  }

  return {
    ...state,
    disabledButtons: updated
  }
}

/**
 * @param {AppStateValues} state
 * @param {{ id: string, isHidden: boolean }} payload
 * @returns {AppStateValues}
 */
const toggleButtonHidden = (state, payload) => {
  const { id, isHidden } = payload
  const updated = new Set(state.hiddenButtons)

  if (isHidden) {
    updated.add(id)
  } else {
    updated.delete(id)
  }

  return {
    ...state,
    hiddenButtons: updated
  }
}

/**
 * @param {AppStateValues} state
 * @param {{ id: string, isPressed: boolean }} payload
 * @returns {AppStateValues}
 */
const toggleButtonPressed = (state, payload) => {
  const { id, isPressed } = payload
  const updated = new Set(state.pressedButtons)

  if (isPressed) {
    updated.add(id)
  } else {
    updated.delete(id)
  }

  return {
    ...state,
    pressedButtons: updated
  }
}

/**
 * @param {AppStateValues} state
 * @param {{ id: string, isExpanded: boolean }} payload
 * @returns {AppStateValues}
 */
const toggleButtonExpanded = (state, payload) => {
  const { id, isExpanded } = payload
  const updated = new Set(state.expandedButtons)

  if (isExpanded) {
    updated.add(id)
  } else {
    updated.delete(id)
  }

  return {
    ...state,
    expandedButtons: updated
  }
}

// Registry mutation actions
/**
 * @param {AppStateValues} state
 * @param {Record<string, RegisteredButton | RegisteredMenuItem>} payload - the buttons, keyed by id
 * @returns {AppStateValues}
 */
const registerButton = (state, payload) => {
  return {
    ...state,
    buttonConfig: registerButtonFn(state.buttonConfig, payload)
  }
}

/**
 * @param {AppStateValues} state
 * @param {{ id: string, config: HostButtonDefinition }} payload
 * @returns {AppStateValues}
 */
const addButton = (state, payload) => {
  const { id, config } = payload
  const newButtonConfig = addButtonFn(state.buttonConfig, id, config)

  // Set hidden state
  const hiddenButtons = new Set(state.hiddenButtons)
  if (config.isHidden) {
    hiddenButtons.add(id)
  }

  // Set disabled state
  const disabledButtons = new Set(state.disabledButtons)
  if (config.isDisabled) {
    disabledButtons.add(id)
  }

  // Set pressed state
  const pressedButtons = new Set(state.pressedButtons)
  if (config.isPressed) {
    pressedButtons.add(id)
  }

  // Set expanded state
  const expandedButtons = new Set(state.expandedButtons)
  if (config.isExpanded) {
    expandedButtons.add(id)
  }

  // Also update the registry instance for persistence across app lifecycle
  if (state.buttonRegistry?.addButton) {
    state.buttonRegistry.addButton(id, config)
  }

  return {
    ...state,
    buttonConfig: newButtonConfig,
    hiddenButtons,
    disabledButtons,
    pressedButtons,
    expandedButtons
  }
}

/**
 * @param {AppStateValues} state
 * @param {Record<string, RegisteredPanel>} payload - the panels, keyed by id
 * @returns {AppStateValues}
 */
const registerPanel = (state, payload) => {
  return {
    ...state,
    panelConfig: registerPanelFn(state.panelConfig, payload)
  }
}

/**
 * @param {AppStateValues} state
 * @param {{ id: string, config: Omit<PanelDefinition, 'id'> }} payload
 * @returns {AppStateValues}
 */
const addPanel = (state, payload) => {
  const { id, config } = payload
  const newPanelConfig = addPanelFn(state.panelConfig, id, config)
  const panel = newPanelConfig[id]

  // Also update the registry instance for persistence across app lifecycle
  if (state.panelRegistry?.addPanel) {
    state.panelRegistry.addPanel(id, config)
  }

  // Check if panel should be initially open
  const bpConfig = panel?.[state.breakpoint]
  const shouldOpen = bpConfig?.open

  return {
    ...state,
    panelConfig: newPanelConfig,
    openPanels: shouldOpen
      ? buildOpenPanels(
          { ...state, panelConfig: newPanelConfig },
          id,
          state.breakpoint,
          {}
        )
      : state.openPanels
  }
}

/**
 * @param {AppStateValues} state
 * @param {string} payload - the panel id
 * @returns {AppStateValues}
 */
const removePanel = (state, payload) => {
  const id = payload

  const { [id]: _, ...remainingPanels } = state.openPanels

  // Also update the registry instance for persistence across app lifecycle
  if (state.panelRegistry?.removePanel) {
    state.panelRegistry.removePanel(id)
  }

  return {
    ...state,
    panelConfig: removePanelFn(state.panelConfig, id),
    openPanels: remainingPanels
  }
}

/**
 * @param {AppStateValues} state
 * @param {Record<string, RegisteredControl>} payload - the controls, keyed by id
 * @returns {AppStateValues}
 */
const registerControl = (state, payload) => {
  return {
    ...state,
    controlConfig: registerControlFn(state.controlConfig, payload)
  }
}

/**
 * @param {AppStateValues} state
 * @param {{ id: string, config: Omit<RegisteredControl, 'id'> }} payload
 * @returns {AppStateValues}
 */
const addControl = (state, payload) => {
  const { id, config } = payload
  const newControlConfig = addControlFn(state.controlConfig, id, config)

  // Also update the registry instance for persistence across app lifecycle
  if (state.controlRegistry?.addControl) {
    state.controlRegistry.addControl(id, config)
  }

  return {
    ...state,
    controlConfig: newControlConfig
  }
}

/** @type {Record<string, AppActionHandler>} */
export const actionsMap = {
  SET_BREAKPOINT: setBreakpoint,
  SET_MEDIA: setMedia,
  SET_HYBRID_FULLSCREEN: setHybridFullscreen,
  SET_INTERFACE_TYPE: setInterfaceType,
  PLUGINS_EVALUATED: setPluginsEvaluated,
  CLEAR_PLUGINS_EVALUATED: clearPluginsEvaluated,
  SET_LISTBOX_ACTIVE: setListboxActive,
  SET_SAFE_ZONE_INSET: setSafeZoneInset,
  OPEN_PANEL: openPanel,
  CLOSE_PANEL: closePanel,
  CLOSE_ALL_PANELS: closeAllPanels,
  RESTORE_PREVIOUS_PANELS: restorePreviousPanels,
  TOGGLE_APP_VISIBLE: toggleAppVisible,
  SET_APPLICATION_MODE: setApplicationMode,
  CLEAR_APPLICATION_MODE: clearApplicationMode,
  TOGGLE_NUDGE_STEP: toggleNudgeStep,
  TOGGLE_BUTTON_DISABLED: toggleButtonDisabled,
  TOGGLE_BUTTON_HIDDEN: toggleButtonHidden,
  TOGGLE_BUTTON_PRESSED: toggleButtonPressed,
  TOGGLE_BUTTON_EXPANDED: toggleButtonExpanded,
  // Registry actions
  REGISTER_BUTTON: registerButton,
  ADD_BUTTON: addButton,
  REGISTER_PANEL: registerPanel,
  ADD_PANEL: addPanel,
  REMOVE_PANEL: removePanel,
  REGISTER_CONTROL: registerControl,
  ADD_CONTROL: addControl
}
