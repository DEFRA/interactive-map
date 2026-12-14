// OL creates hit-detection canvases without willReadFrequently, causing browser warnings.
// Patching getContext ensures any 2D canvas created after this point gets the flag.
export const applyOpenLayersFixes = () => {
  if (typeof HTMLCanvasElement === 'undefined') {
    return
  }
  /**
   * @type {(this: HTMLCanvasElement, type: string, attrs?: object, ...rest: unknown[]) =>
   *   RenderingContext | null}
   */
  const _getContext = HTMLCanvasElement.prototype.getContext
  /**
   * @this {HTMLCanvasElement}
   * @param {string} type
   * @param {object} [attrs]
   * @param {...unknown} rest
   */
  const getContext = function (type, attrs, ...rest) {
    // NOSONAR
    return _getContext.call(
      this,
      type,
      type === '2d' ? { ...attrs, willReadFrequently: true } : attrs,
      ...rest
    )
  }
  // The patch takes and returns the same values as the original, so it stands in for all its overloads
  HTMLCanvasElement.prototype.getContext =
    /** @type {HTMLCanvasElement['getContext']} */ (getContext)
}
