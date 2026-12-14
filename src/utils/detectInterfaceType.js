/** @typedef {'touch' | 'mouse' | 'keyboard' | 'unknown'} InterfaceType */

/** @typedef {(type: InterfaceType) => void} InterfaceTypeListener */

/** @type {InterfaceType} */
let lastInterfaceType = window.matchMedia('(pointer: coarse)').matches
  ? 'touch'
  : 'unknown'
/** @type {Set<InterfaceTypeListener>} */
const interfaceTypeListeners = new Set()
/** @type {Set<InterfaceTypeListener>} */
const interfaceTypeImmediateListeners = new Set()

// -----------------------------------------------------------------------------
// Internal (not exported)
// -----------------------------------------------------------------------------

/**
 * @param {string} pointerType - a PointerEvent's pointerType
 * @returns {InterfaceType}
 */
function normalizePointerType(pointerType) {
  if (pointerType === 'pen' || pointerType === 'touch') {
    return 'touch'
  }

  if (pointerType === 'mouse') {
    return 'mouse'
  }

  return 'unknown'
}

const KEYBOARD_MODE_KEYS = new Set([
  'Enter',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Escape'
])
const NON_TEXT_INPUT_TYPES = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'image',
  'radio',
  'range',
  'reset',
  'submit'
])

/**
 * @param {HTMLElement | null} el
 * @returns {boolean}
 */
function isTextField(el) {
  if (!el) {
    return false
  }
  if (el.tagName === 'TEXTAREA' || el.isContentEditable) {
    return true
  }
  return (
    el.tagName === 'INPUT' &&
    !NON_TEXT_INPUT_TYPES.has(/** @type {HTMLInputElement} */ (el).type)
  )
}

/** @param {InterfaceType} newType */
function notifyListeners(newType) {
  if (lastInterfaceType !== newType) {
    lastInterfaceType = newType
    interfaceTypeImmediateListeners.forEach((listener) => listener(newType))
    interfaceTypeListeners.forEach((listener) => listener(newType))
  }
}

// -----------------------------------------------------------------------------
// Public API
// -----------------------------------------------------------------------------

/**
 * Starts tracking the interface type from pointer, keyboard and media query events.
 *
 * @returns {() => void} a function that stops tracking
 */
function createInterfaceDetector() {
  const mql = window.matchMedia('(pointer: coarse)')

  // System pointer type changes
  /** @param {MediaQueryListEvent} e */
  const handleMediaChange = (e) => {
    notifyListeners(e.matches ? 'touch' : 'mouse')
  }

  mql.addEventListener('change', handleMediaChange)

  const REACT_CLICK_DELAY = 150

  /** @param {PointerEvent} event */
  const handlePointer = (event) => {
    const type = normalizePointerType(event.pointerType)
    if (type === lastInterfaceType) {
      return
    }
    // Update synchronously so getInterfaceType() returns the new value immediately —
    // this prevents focusin handlers from seeing the stale 'keyboard' type during a
    // pointer-triggered focus move. Listeners (React state) are still notified async
    // to avoid layout thrashing during the click event.
    lastInterfaceType = type
    interfaceTypeImmediateListeners.forEach((listener) => listener(type))
    setTimeout(() => {
      interfaceTypeListeners.forEach((listener) => listener(type))
    }, REACT_CLICK_DELAY)
  }

  /** @param {KeyboardEvent} e */
  const handleKeyDown = (e) => {
    // Tab, and arrows/Enter/Escape outside text fields, switch to keyboard mode. The
    // latter cover a pointer user who clicks the map then pans or draws by keyboard.
    if (
      e.key === 'Tab' ||
      (KEYBOARD_MODE_KEYS.has(e.key) &&
        !isTextField(/** @type {HTMLElement | null} */ (e.target)))
    ) {
      notifyListeners('keyboard')
    }
  }

  window.addEventListener('pointerdown', handlePointer, { passive: true })
  window.addEventListener('keydown', handleKeyDown, { passive: true })

  // cleanup
  return () => {
    mql.removeEventListener('change', handleMediaChange)
    window.removeEventListener('pointerdown', handlePointer)
    window.removeEventListener('keydown', handleKeyDown)
  }
}

/**
 * Returns the current interface type. An unknown type is resolved to 'mouse'.
 *
 * @returns {Exclude<InterfaceType, 'unknown'>}
 */
function getInterfaceType() {
  if (lastInterfaceType === 'unknown') {
    lastInterfaceType = 'mouse'
    return 'mouse'
  }

  return lastInterfaceType
}

/**
 * @param {InterfaceTypeListener} onInterfaceTypeChange
 * @returns {() => void} a function that unsubscribes
 */
function subscribeToInterfaceChanges(onInterfaceTypeChange) {
  interfaceTypeListeners.add(onInterfaceTypeChange)

  return () => {
    interfaceTypeListeners.delete(onInterfaceTypeChange)
  }
}

// Fires synchronously within the same event cycle — use for direct DOM updates
// that need to be in sync with the pointer event (no 150ms React delay).
/**
 * @param {InterfaceTypeListener} onInterfaceTypeChange
 * @returns {() => void} a function that unsubscribes
 */
function subscribeToInterfaceChangesImmediate(onInterfaceTypeChange) {
  interfaceTypeImmediateListeners.add(onInterfaceTypeChange)

  return () => {
    interfaceTypeImmediateListeners.delete(onInterfaceTypeChange)
  }
}

export {
  createInterfaceDetector,
  getInterfaceType,
  subscribeToInterfaceChanges,
  subscribeToInterfaceChangesImmediate
}
