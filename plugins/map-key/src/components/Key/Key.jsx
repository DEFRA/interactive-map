import { EmptyKey } from './EmptyKey.jsx'
import { KeyItem } from './KeyItem.jsx'
import { KeyGroupItem } from './KeyGroupItem.jsx'

/**
 * @import { MapStyleConfig, PatternRegistry, SymbolRegistry } from '../../../../../src/types.js'
 * @import { MapKeyGroupItem, MapKeyKeyDefinition } from '../../types.js'
 */

const keyClassName = 'im-c-map-key'
const keyGroupsClassName = 'im-c-map-key--has-groups'

/**
 * @typedef {Object} KeyItemWrapperProps
 * @property {MapKeyGroupItem} item
 * @property {'ramp'} [groupStyle]
 * @property {MapStyleConfig} mapStyle
 * @property {SymbolRegistry} symbolRegistry
 * @property {PatternRegistry} patternRegistry
 */

/** @param {KeyItemWrapperProps} props */
const KeyItemWrapper = ({
  item,
  groupStyle,
  mapStyle,
  symbolRegistry,
  patternRegistry
}) => {
  if (item.type === 'group') {
    return (
      <KeyGroupItem
        headingId={`key-heading-${item.id}`}
        label={item.groupLabel}
        groupStyle={groupStyle}
        keyDefinitions={item.keyDefinitions}
        mapStyle={mapStyle}
        symbolRegistry={symbolRegistry}
        patternRegistry={patternRegistry}
      />
    )
  } else {
    return (
      <KeyItem
        keyDefinition={item.keyDefinition}
        mapStyle={mapStyle}
        symbolRegistry={symbolRegistry}
        patternRegistry={patternRegistry}
      />
    )
  }
}

/**
 * @typedef {Object} KeyProps
 * @property {string} noKeyItemText - text shown when there are no entries
 * @property {MapKeyGroupItem[]} keyGroups
 * @property {boolean} hasGroups - whether any item is a group with a heading
 * @property {MapStyleConfig} mapStyle
 * @property {SymbolRegistry} symbolRegistry
 * @property {PatternRegistry} patternRegistry
 */

/**
 * The key: its items, or a message when it has none.
 *
 * @param {KeyProps} props
 */
export const Key = ({
  noKeyItemText,
  keyGroups,
  hasGroups,
  mapStyle,
  symbolRegistry,
  patternRegistry
}) => {
  if (!keyGroups?.length) {
    return <EmptyKey text={noKeyItemText} />
  }
  // Pure derivation of hasGroups — computed directly during render (see KeyItem.jsx for why:
  // staging this through useState/useEffect meant a mount with groups briefly rendered without
  // the --has-groups modifier, using flat spacing before the effect corrected it).
  const className = hasGroups
    ? `${keyClassName} ${keyGroupsClassName}`
    : keyClassName
  return (
    <div className={className}>
      {keyGroups.map((item) => (
        <KeyItemWrapper
          key={item.id}
          item={item}
          mapStyle={mapStyle}
          symbolRegistry={symbolRegistry}
          patternRegistry={patternRegistry}
          groupStyle={item.groupStyle}
        />
      ))}
    </div>
  )
}
