import { useEffect } from 'react'
import { keyboardMappings } from '../controls/keyboardMappings.js'
import { createKeyboardActions } from '../controls/keyboardActions.js'
import { useConfig } from '../store/configContext.js'
import { useApp } from '../store/appContext.js'
import { useService } from '../store/serviceContext.js'
import { logger } from '../../services/logger.js'

/** @import { RefObject } from 'react' */

/** @typedef {ReturnType<typeof createKeyboardActions>} KeyboardActions */
/** @typedef {keyof KeyboardActions} KeyboardActionName */

/**
 * Returns the key of a keyboard event as used in the keyboard mappings, for example `'Alt+ArrowUp'`.
 *
 * @param {KeyboardEvent} e
 * @returns {string}
 */
const normalizeKey = (e) => {
  let key

  // Use e.code for letters to avoid 'dead' keys with Alt/AltGr
  if (/^Key[A-Z]$/.test(e.code)) {
    key = e.code.slice(3) // NOSONAR: strip "Key" prefix, e.g. "KeyI" -> "I"
  } else {
    key = e.key // works for arrows, numpad, punctuation
  }

  // Normalize numpad add/subtract to symbols
  if (key === 'Add' || key === 'NumpadAdd') {
    key = '+'
  } else if (key === 'Subtract' || key === 'NumpadSubtract') {
    key = '-'
  } else {
    // No action
  }

  // Check altKey first: AltGr (used on many non-US keyboards) reports both altKey
  // and ctrlKey as true, and should still resolve to the Alt+ binding, not Ctrl+.
  if (e.altKey) {
    return `Alt+${key}`
  }
  if (e.ctrlKey) {
    return `Ctrl+${key}`
  }
  return key
}

/**
 * Returns the name of the action mapped to a key, or null if there is none.
 *
 * @param {KeyboardActions} actions
 * @param {keyof typeof keyboardMappings} type
 * @param {string} key
 * @returns {KeyboardActionName | null}
 */
const resolveAction = (actions, type, key) => {
  const actionName = /** @type {KeyboardActionName | undefined} */ (
    /** @type {Record<string, string>} */ (keyboardMappings[type])[key]
  )
  return actionName && actions[actionName] ? actionName : null
}

// keydown (pan/zoom) stays on the viewport so arrows only fire when the map has focus.
// keyup (Alt+K and other global shortcuts) attaches to the app container so it fires
// from anywhere within the app, including the features listbox.
/** @param {KeyboardActions} actions */
const createKeyEventHandlers = (actions) => {
  // An action may be asynchronous (getInfo waits for the reverse geocode), so a failure is logged
  /**
   * @param {KeyboardActionName} actionName
   * @param {KeyboardEvent} e
   */
  const runAction = (actionName, e) => {
    Promise.resolve(actions[actionName](e)).catch((error) =>
      logger.error(`keyboard action "${actionName}" failed`, error)
    )
  }

  /** @param {KeyboardEvent} e */
  const handleKeyDown = (e) => {
    const key = normalizeKey(e)
    const actionName = resolveAction(actions, 'keydown', key)
    if (actionName) {
      runAction(actionName, e)
      e.preventDefault()
      return
    }
    // A keyup-bound shortcut (e.g. Alt+Arrow label navigation) still acts on release,
    // but its browser default (e.g. arrow-key scroll) must be suppressed now or it's too late.
    if (resolveAction(actions, 'keyup', key)) {
      e.preventDefault()
    }
  }

  /** @param {KeyboardEvent} e */
  const handleKeyUp = (e) => {
    const actionName = resolveAction(actions, 'keyup', normalizeKey(e))
    if (actionName) {
      runAction(actionName, e)
      e.preventDefault()
    }
  }

  return { handleKeyDown, handleKeyUp }
}

/**
 * Adds the map's keyboard shortcuts: pan and zoom on the container, and the other shortcuts on the app
 * container.
 *
 * @param {RefObject<HTMLElement | null>} containerRef
 * @param {{ isEnabled?: boolean }} [options]
 */
export function useKeyboardShortcuts(containerRef, { isEnabled = true } = {}) {
  const {
    mapProvider,
    panDelta,
    nudgePanDelta,
    zoomDelta,
    nudgeZoomDelta,
    readMapText
  } = useConfig()
  const { dispatch, layoutRefs } = useApp()
  const { announce } = useService()

  useEffect(() => {
    const el = containerRef.current
    const appEl = layoutRefs.appContainerRef?.current
    if (!isEnabled || !el || !appEl) {
      return undefined
    }

    const actions = createKeyboardActions(mapProvider, announce, {
      containerRef,
      dispatch,
      panDelta,
      nudgePanDelta,
      zoomDelta,
      nudgeZoomDelta,
      readMapText
    })

    const { handleKeyDown, handleKeyUp } = createKeyEventHandlers(actions)

    el.addEventListener('keydown', handleKeyDown)
    appEl.addEventListener('keyup', handleKeyUp)

    return () => {
      el.removeEventListener('keydown', handleKeyDown)
      appEl.removeEventListener('keyup', handleKeyUp)
    }
  }, [
    isEnabled,
    containerRef,
    mapProvider,
    panDelta,
    nudgePanDelta,
    zoomDelta,
    nudgeZoomDelta
  ])
}
