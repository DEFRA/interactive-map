import { svgProps } from './svgProperties.js'
const PATTERN_INSET = 2

/**
 * @import { MapStyleConfig, PatternRegistry } from '../../../../../src/types.js'
 * @import { MapKeyKeyDefinition } from '../../types.js'
 */

/**
 * A fill pattern key symbol.
 *
 * @param {{ keyDefinition: MapKeyKeyDefinition, mapStyle: MapStyleConfig, patternRegistry: PatternRegistry }} props
 */
export const KeySvgPattern = ({ keyDefinition, mapStyle, patternRegistry }) => {
  const { style } = keyDefinition
  // Cast: getKeyPatternPaths passes the id to getValueForStyle, which accepts a style without an id
  const paths = patternRegistry.getKeyPatternPaths(
    style,
    /** @type {string} */ (mapStyle.id)
  )

  if (!paths) {
    return null
  }
  return (
    <svg {...svgProps}>
      <g dangerouslySetInnerHTML={{ __html: paths.border }} />
      <g
        transform={`translate(${PATTERN_INSET}, ${PATTERN_INSET})`}
        dangerouslySetInnerHTML={{ __html: paths.content }}
      />
    </svg>
  )
}
