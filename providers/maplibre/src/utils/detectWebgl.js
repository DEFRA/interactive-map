/**
 * Checks whether WebGL is supported and enabled, trying each context name in turn.
 *
 * @param {string[]} names - canvas context names, e.g. 'webgl2'
 * @returns {{ isEnabled: boolean, error?: string }}
 */
export const getWebGL = (names) => {
  if (!window.WebGLRenderingContext) {
    // WebGL is not supported
    return {
      isEnabled: false,
      error: 'WebGL is not supported'
    }
  }
  const canvas = document.createElement('canvas')
  /** @type {RenderingContext | null | false} */
  let context = false
  for (const name of names) {
    try {
      context = canvas.getContext(name)
      // Only a WebGL context has getParameter(): this checks for it
      if (
        context &&
        typeof (
          /** @type {Partial<WebGLRenderingContext>} */ (context).getParameter
        ) === 'function'
      ) {
        // WebGL is enabled
        return {
          isEnabled: true
        }
      }
    } catch (_) {
      // NOSONAR - getContext may throw; failure is handled by the loop fallthrough
    }
  }
  // WebGL is supported, but disabled
  return {
    isEnabled: false,
    error: 'WebGL is supported, but disabled'
  }
}
