import Style from 'ol/style/Style.js'
import Stroke from 'ol/style/Stroke.js'
import { getValueForStyle } from '../../../../../src/utils/getValueForStyle.js'

/**
 * @import { StyleFunction } from 'ol/style/Style.js'
 * @import { EncodedExpression } from 'ol/expr/expression.js'
 * @import { OpenLayersStyleContext } from '../../types.js'
 * @import { OpenLayersDataset } from './registry/openLayersDataset.js'
 */

/**
 * The Canvas-only style for genuinely crisp fill patterns, at any pixelRatio.
 *
 * ol/style/flat's declarative fill-pattern-src crops a pattern to its display size rather than
 * scaling it, so it can't hold more source detail than it shows on screen. The OL provider instead
 * caches each pattern as an ol/style/Fill whose colour is a CanvasPattern built from the
 * pixelRatio-scaled image (see its addPatternsToMap/getPatternFill), and this builds a style
 * function around that fill.
 *
 * Building actual ol/style/Style objects only works on Canvas — WebGLVector requires flat-style
 * JSON (compiled to GLSL ahead of time), so this module is Canvas-only. See layerBuilders.js's
 * resolveLayerStyle for where this is picked over the shared flatStyle path.
 */

/**
 * @param {OpenLayersDataset} registryDataset
 * @param {string} [mapStyleId]
 * @returns {Stroke | undefined}
 */
const buildStroke = (registryDataset, mapStyleId) => {
  if (!registryDataset.hasStroke) {
    return undefined
  }
  return new Stroke({
    // hasStroke means the style has a stroke colour, so a value is found for it
    color: /** @type {string} */ (
      getValueForStyle(registryDataset.style.stroke, mapStyleId)
    ),
    width: registryDataset.style.strokeWidth,
    lineDash: registryDataset.style.strokeDashArray
  })
}

/**
 * Builds an OL style function for a Canvas-rendered, pattern-bearing dataset/sublayer — uses a
 * real CanvasPattern (see module doc), bypassing OpenLayersDataset.getFlatStyle for this one case.
 * @param {OpenLayersDataset} registryDataset - an OpenLayersDataset with hasPattern true
 * @param {OpenLayersStyleContext} context - the adapter's style context: mapStyleId, pixelRatio (the
 *   ratio the adapter last registered patterns at), patternRegistry, getPatternFill (the OL provider's
 *   registered pattern fill lookup) and buildFilterEvaluator (the OL provider's filter compiler)
 * @returns {StyleFunction}
 */
export const buildCanvasPatternStyle = (
  registryDataset,
  {
    mapStyleId,
    pixelRatio,
    patternRegistry,
    getPatternFill,
    buildFilterEvaluator
  }
) => {
  const imageId = patternRegistry.getPatternImageId(
    registryDataset.style,
    mapStyleId,
    pixelRatio
  )
  const fill = imageId && getPatternFill(imageId)
  const style = fill
    ? new Style({ fill, stroke: buildStroke(registryDataset, mapStyleId) })
    : undefined
  // The filter is a style spec expression, which ol/expr evaluates (see openLayersDataset.js)
  const matchesFilter = buildFilterEvaluator(
    /** @type {EncodedExpression[] | null} */ (registryDataset.filter)
  )

  return (feature) => {
    if (!style) {
      return undefined
    }
    if (matchesFilter && !matchesFilter(feature)) {
      return undefined
    }
    return style
  }
}
