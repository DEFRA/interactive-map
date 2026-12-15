import { useEffect } from 'react'
import { useApp } from '../store/appContext.js'
import { getInterfaceType } from '../../utils/detectInterfaceType.js'

export function useFocusVisible() {
  const { layoutRefs } = useApp()

  useEffect(() => {
    const scope = layoutRefs.appContainerRef.current
    if (!scope) {
      return undefined
    }

    /** @param {FocusEvent} e */
    function handleFocusIn(e) {
      ;/** @type {HTMLElement} */ (e.target).dataset.focusVisible = String(
        getInterfaceType() === 'keyboard'
      )
    }

    /** @param {FocusEvent} e */
    function handleFocusOut(e) {
      delete (/** @type {HTMLElement} */ (e.target).dataset.focusVisible)
    }

    function handlePointerdown() {
      delete (
        /** @type {HTMLElement} */ (document.activeElement).dataset.focusVisible
      )
    }

    document.addEventListener('focusin', handleFocusIn)
    document.addEventListener('focusout', handleFocusOut)
    document.addEventListener('pointerdown', handlePointerdown)

    return () => {
      document.removeEventListener('focusin', handleFocusIn)
      document.removeEventListener('focusout', handleFocusOut)
      document.removeEventListener('pointerdown', handlePointerdown)
    }
  }, [layoutRefs.appContainerRef])
}
