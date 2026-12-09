import { getValueForStyle } from '../../../../../src/utils/getValueForStyle.js'
import { svgProps, SVG_SIZE } from './svgProperties.js'

/**
 * @import { MapStyleConfig } from '../../../../../src/types.js'
 * @import { MapKeyKeyDefinition } from '../../types.js'
 */

/**
 * A shape key symbol: a rounded square with the entry's fill and stroke.
 *
 * @param {{ mapStyle: MapStyleConfig, keyDefinition: MapKeyKeyDefinition }} props
 */
export const KeySvgRect = ({ mapStyle, keyDefinition }) => {
  const { style } = keyDefinition
  const strokeWidth = style.strokeWidth
  const fill = getValueForStyle(style.fill, mapStyle.id)
  const stroke = getValueForStyle(style.stroke, mapStyle.id)

  return (
    <svg {...svgProps}>
      <rect
        x={strokeWidth / 2}
        y={strokeWidth / 2}
        width={SVG_SIZE - strokeWidth}
        height={SVG_SIZE - strokeWidth}
        rx={strokeWidth}
        ry={strokeWidth}
        fill={fill ?? undefined}
        stroke={stroke ?? undefined}
        strokeWidth={strokeWidth}
        strokeLinejoin='round'
      />
    </svg>
  )
}
