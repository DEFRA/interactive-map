import { useState, useEffect, useRef } from 'react'
import { mergeKeyGroupItems } from '../../reducers/mergeKeyGroupItems.js'
import { Key } from './Key.jsx'

/**
 * @import { MapStyleConfig } from '../../../../../src/types.js'
 * @import { MapKeyContext, MapKeyDatasetRegistry } from '../../types.js'
 */

/**
 * The key panel. Its items come from the datasets plugin's registry, merged with the groups and entries
 * in the plugin state.
 *
 * @param {MapKeyContext} props
 */
export function MapKey({
  mapState: { mapStyle },
  pluginConfig: { noKeyItemText },
  pluginState,
  services: { eventBus, symbolRegistry, patternRegistry }
}) {
  const { datasetRegistry } = pluginState
  // The event handlers below outlive the render that registers them, so they read the latest state
  const pluginStateRef = useRef(pluginState)
  pluginStateRef.current = pluginState
  // Lazily seed from the registry (already populated whenever the key is opened after
  // datasets:ready) so the first paint shows real content instead of flashing the empty
  // state while the effect below catches up on the next tick.
  const [keyGroups, setKeyGroups] = useState(
    () => datasetRegistry?.keyItems().items ?? []
  )
  const [hasGroups, setHasGroups] = useState(
    () => datasetRegistry?.keyItems().hasGroups ?? false
  )

  // Cast (here and in onMenuChanged): only called once the registry is in plugin state (see the effects below)
  const getKeyItems = () => {
    const { items, hasGroups: _hasGroups } =
      /** @type {MapKeyDatasetRegistry} */ (datasetRegistry).keyItems()
    // Post Process the items - based on the map-key pluginConfig adding any groupConfigs
    const groupItems = mergeKeyGroupItems(items, pluginStateRef.current)
    setKeyGroups(groupItems)
    setHasGroups(_hasGroups)
  }

  /** @param {unknown} menuState */
  const onMenuChanged = (menuState) => {
    ;/** @type {MapKeyDatasetRegistry} */ (
      datasetRegistry
    ).invalidateKeyItemsOnMenuStateChange(menuState)
    getKeyItems()
  }

  useEffect(() => {
    // MapKeyInit puts the registry in plugin state once the datasets plugin is ready
    if (!datasetRegistry) {
      return undefined
    }
    getKeyItems() // populate the initial KeyItems from the datasetRegistry (which caches them)
    eventBus
      .on('menu:changed', onMenuChanged) // Ensure keyItems refresh when menu updates
      .on('datasets:changed', getKeyItems) // Ensure keyItems refresh when datasets change
    return () => {
      eventBus
        .off('menu:changed', onMenuChanged)
        .off('datasets:changed', getKeyItems)
    }
  }, [datasetRegistry])

  useEffect(() => {
    if (!datasetRegistry) {
      return
    }
    getKeyItems()
  }, [pluginState])

  return (
    <Key
      noKeyItemText={noKeyItemText}
      keyGroups={keyGroups}
      hasGroups={hasGroups}
      // Cast: the map style is set when the map is initialised, before the key can be opened
      mapStyle={/** @type {MapStyleConfig} */ (mapStyle)}
      symbolRegistry={symbolRegistry}
      patternRegistry={patternRegistry}
    />
  )
}
