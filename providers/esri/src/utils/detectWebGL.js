/**
 * Checks whether WebGL is available, trying each context name in turn.
 *
 * @param {string[]} names - Canvas context names, for example `['webgl2', 'webgl1']`.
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
      if (
        context &&
        typeof (
          /** @type {{ getParameter?: unknown }} */ (context).getParameter
        ) === 'function'
      ) {
        // WebGL is enabled
        return {
          isEnabled: true
        }
      }
    } catch (e) {
      // No action required
    }
  }
  // WebGL is supported, but disabled
  return {
    isEnabled: false,
    error: 'WebGL is supported, but disabled'
  }
}
