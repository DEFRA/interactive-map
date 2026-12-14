/**
 * @import { MapKeyGroupItem, MapKeyKeyDefinition, MapKeyStateGroup } from '../types.js'
 */

/**
 * A key group item while it is being merged: a group from the plugin state or an item from the
 * datasets plugin, or both.
 *
 * @typedef {Object} MapKeyMergeItem
 * @property {string} id
 * @property {'flat' | 'group'} [type]
 * @property {string} [label]
 * @property {string} [groupLabel]
 * @property {'ramp'} [groupStyle]
 * @property {MapKeyKeyDefinition} [keyDefinition]
 * @property {MapKeyKeyDefinition[]} [keyDefinitions]
 */

// Turns the key groups and symbols added through the map-key API into key group items
/**
 * @param {{ groups?: MapKeyStateGroup[], keyDefinitions?: MapKeyKeyDefinition[] }} pluginState
 * @returns {MapKeyMergeItem[]}
 */
const getStateKeyGroups = ({ groups = [], keyDefinitions = [] }) =>
  groups.map((group) => {
    if (group.type === 'flat') {
      return {
        ...group,
        keyDefinition: keyDefinitions.find((item) => item.id === group.id)
      }
    }

    return {
      ...group,
      keyDefinitions: keyDefinitions.filter((item) => item.groupId === group.id)
    }
  })

// Merges this map's key groups from the map-key plugin state with items provided by another plugin,
// specifically the datasets plugin
/**
 * @param {MapKeyGroupItem[]} [keyGroupItemsToMerge]
 * @param {{ groups?: MapKeyStateGroup[], keyDefinitions?: MapKeyKeyDefinition[] }} [pluginState]
 * @returns {MapKeyGroupItem[]}
 */
export const mergeKeyGroupItems = (
  keyGroupItemsToMerge = [],
  pluginState = {}
) => {
  const stateKeyGroups = getStateKeyGroups(pluginState)
  if (stateKeyGroups.length === 0) {
    // if there is nothing in the state key groups, just return the items that were passed in
    return keyGroupItemsToMerge
  }

  /** @type {MapKeyMergeItem[]} */
  const mergedItems = keyGroupItemsToMerge.map(
    /** @param {MapKeyMergeItem} keyGroupItem */ (keyGroupItem) => {
      const groupIndex = stateKeyGroups.findIndex(
        (_group) => _group.id === keyGroupItem.id
      )
      if (groupIndex === -1) {
        return keyGroupItem
      }
      // Splice the matched group from the stateKeyGroups and merge it with the item
      const group = stateKeyGroups.splice(groupIndex, 1)[0]
      return {
        ...keyGroupItem,
        ...group,
        keyDefinitions: [
          ...(group.keyDefinitions || []),
          ...(keyGroupItem.keyDefinitions || [])
        ]
      }
    }
  )

  // Append any remaining pluginConfigGroups that were not matched with datasetItems
  // and filter out any groups that have no key definitions
  const finalMergedItems = [...mergedItems, ...stateKeyGroups].filter(
    (item) =>
      (item.type === 'flat' && item.keyDefinition) ||
      (item.type === 'group' && item.keyDefinitions?.length)
  )
  // Cast: the filter keeps only flat items with a key definition and groups with key definitions
  return /** @type {MapKeyGroupItem[]} */ (finalMergedItems)
}
