/**
 * @import { MapKeySymbolDefinition } from '../index.js'
 * @import { MapKeyDatasetRegistry, MapKeyKeyDefinition, MapKeyStateGroup, MapKeyStateValues } from '../types.js'
 */

/** @type {MapKeyStateValues} */
const initialState = {
  keyDefinitions: [],
  groups: [],
  // This map's datasets registry, if the datasets plugin is in use
  datasetRegistry: null
}

/**
 * @param {string} [label]
 * @returns {string | null}
 */
const labelToId = (label) =>
  label ? label.toLowerCase().replace(/\s+/g, '-') : null
/**
 * @param {string} id
 * @param {string | null} groupId
 * @param {string} [groupLabel]
 * @returns {MapKeyStateGroup}
 */
const createNewGroup = (id, groupId, groupLabel) => {
  return groupId
    ? { id: groupId, type: 'group', groupLabel }
    : { id, type: 'flat' }
}

/**
 * @param {MapKeyStateValues} state
 * @param {string} id
 * @param {string | null} groupId
 * @returns {MapKeyStateGroup | undefined}
 */
const findGroup = (state, id, groupId) => {
  return state.groups.find((group) => {
    return (
      (group.type === 'group' && group.id === groupId) ||
      (group.type === 'flat' && group.id === id)
    )
  })
}

/**
 * @param {MapKeyStateValues} state
 * @param {MapKeySymbolDefinition} keyDefinition
 * @returns {MapKeyStateValues}
 */
const addSymbol = (state, keyDefinition) => {
  const { id, groupLabel } = keyDefinition
  const groupId = keyDefinition.groupId || labelToId(groupLabel)
  // Check for an existingGroup
  const existingGroup = findGroup(state, id, groupId)
  // If no existing group is found, create a new one
  const newGroup = existingGroup
    ? null
    : createNewGroup(id, groupId, groupLabel)
  // Add the new group to the state if it was created
  const groups = newGroup ? [...state.groups, newGroup] : state.groups
  // Add the key definition to the state. Cast: the key components need a style with a strokeWidth,
  // which `addSymbol` does not require or default
  const keyDefinitions = [
    ...state.keyDefinitions,
    /** @type {MapKeyKeyDefinition} */ ({
      ...keyDefinition,
      type: 'manual',
      ...(groupId ? { groupId } : {})
    })
  ]

  // Return the updated state with the new key definitions and groups
  return {
    ...state,
    keyDefinitions,
    groups
  }
}

/**
 * @param {MapKeyStateValues} state
 * @param {{ id: string }} keyDefinition
 * @returns {MapKeyStateValues}
 */
const removeSymbol = (state, keyDefinition) => {
  const { id } = keyDefinition
  return {
    ...state,
    keyDefinitions: state.keyDefinitions.filter((key) => key.id !== id)
  }
}

/**
 * @param {MapKeyStateValues} state
 * @param {MapKeyStateGroup[]} groups
 * @returns {MapKeyStateValues}
 */
const addKeyGroups = (state, groups) => {
  return {
    ...state,
    groups: [...state.groups, ...groups]
  }
}

/**
 * @param {MapKeyStateValues} state
 * @param {MapKeyDatasetRegistry | null} datasetRegistry
 * @returns {MapKeyStateValues}
 */
const setDatasetRegistry = (state, datasetRegistry) => ({
  ...state,
  datasetRegistry
})

const actions = {
  SET_DATASET_REGISTRY: setDatasetRegistry,
  ADD_KEY_SYMBOL: addSymbol,
  REMOVE_KEY_SYMBOL: removeSymbol,
  ADD_KEY_GROUPS: addKeyGroups
}

export { initialState, actions }
