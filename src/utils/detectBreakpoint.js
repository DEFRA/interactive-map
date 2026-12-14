/** @typedef {'mobile' | 'tablet' | 'desktop'} Breakpoint */

/**
 * @typedef {Object} BreakpointDetector
 * @property {(fn: (type: Breakpoint) => void) => () => boolean} subscribe - adds a listener; returns a
 *   function that removes it
 * @property {() => Breakpoint | 'unknown'} getBreakpoint
 * @property {() => void} destroy
 */

/**
 * @param {number} width
 * @param {number} maxMobileWidth
 * @param {number} minDesktopWidth
 * @returns {Breakpoint}
 */
function getBreakpointType(width, maxMobileWidth, minDesktopWidth) {
  if (width <= maxMobileWidth) {
    return 'mobile'
  }
  if (width >= minDesktopWidth) {
    return 'desktop'
  }
  return 'tablet'
}

/**
 * Detects the breakpoint from the width of a container element.
 *
 * @param {HTMLElement} containerEl
 * @param {(width: number) => Breakpoint} getType
 * @param {(type: Breakpoint) => void} notifyListeners
 * @returns {{ initialType: Breakpoint, cleanup: () => void }}
 */
function createContainerDetector(containerEl, getType, notifyListeners) {
  containerEl.style.containerType = 'inline-size'

  const initialWidth = containerEl.getBoundingClientRect().width
  const initialType = getType(initialWidth)
  containerEl.dataset.breakpoint = initialType

  const observer = new window.ResizeObserver((entries) => {
    // The observer always reports an entry for the one element it observes
    const width = /** @type {number} */ (
      entries[0]?.borderBoxSize?.[0]?.inlineSize ||
        entries[0]?.contentRect.width
    )
    const type = getType(width)
    containerEl.dataset.breakpoint = type
    notifyListeners(type)
  })

  observer.observe(containerEl)

  return {
    initialType,
    cleanup: () => {
      observer.disconnect()
      containerEl.style.containerType = ''
      delete containerEl.dataset.breakpoint
    }
  }
}

/**
 * Detects the breakpoint from the width of the viewport, using media queries.
 *
 * @param {number} maxMobileWidth
 * @param {number} minDesktopWidth
 * @param {(type: Breakpoint) => void} notifyListeners
 * @returns {{ cleanup: () => void }}
 */
function createViewportDetector(
  maxMobileWidth,
  minDesktopWidth,
  notifyListeners
) {
  const mq = {
    mobile: window.matchMedia(`(max-width: ${maxMobileWidth}px)`),
    desktop: window.matchMedia(`(min-width: ${minDesktopWidth}px)`)
  }

  const detect = () => {
    /** @type {Breakpoint} */
    let type = 'tablet'
    if (mq.mobile.matches) {
      type = 'mobile'
    } else if (mq.desktop.matches) {
      type = 'desktop'
    } else {
      // No action
    }
    notifyListeners(type)
  }

  mq.mobile.addEventListener('change', detect)
  mq.desktop.addEventListener('change', detect)
  detect()

  return {
    cleanup: () => {
      mq.mobile.removeEventListener('change', detect)
      mq.desktop.removeEventListener('change', detect)
    }
  }
}

/**
 * Tracks the current breakpoint, from the container's width if a container is given, otherwise from
 * the viewport's.
 *
 * @param {Object} options
 * @param {number} options.maxMobileWidth
 * @param {number} options.minDesktopWidth
 * @param {HTMLElement | null} [options.containerEl]
 * @returns {BreakpointDetector}
 */
function createBreakpointDetector({
  maxMobileWidth,
  minDesktopWidth,
  containerEl
}) {
  /** @type {Breakpoint | 'unknown'} */
  let lastBreakpoint = 'unknown'
  /** @type {Set<(type: Breakpoint) => void>} */
  const listeners = new Set()

  /** @param {Breakpoint} type */
  const notifyListeners = (type) => {
    if (type !== lastBreakpoint) {
      lastBreakpoint = type
      requestAnimationFrame(() => {
        if (lastBreakpoint === type) {
          listeners.forEach((fn) => fn(type))
        }
      })
    }
  }

  /** @param {number} width */
  const getType = (width) =>
    getBreakpointType(width, maxMobileWidth, minDesktopWidth)

  let cleanup
  if (containerEl) {
    const detector = createContainerDetector(
      containerEl,
      getType,
      notifyListeners
    )
    lastBreakpoint = detector.initialType
    notifyListeners(detector.initialType)
    cleanup = detector.cleanup
  } else {
    const detector = createViewportDetector(
      maxMobileWidth,
      minDesktopWidth,
      notifyListeners
    )
    cleanup = detector.cleanup
  }

  return {
    subscribe: (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    getBreakpoint: () => lastBreakpoint,
    destroy: () => {
      cleanup?.()
      listeners.clear()
    }
  }
}

export { createBreakpointDetector }
