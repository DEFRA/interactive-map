import { useEffect } from 'react'

/** @import { MapKeyContext, MapKeyDatasetRegistry, MapKeyStateGroup } from '../types.js' */

// additional possible params here are: pluginConfig, appState, mapProvider,
/**
 * Requests the datasets registry once the map is ready, and adds the groups from the plugin options.
 *
 * @param {MapKeyContext} props
 * @returns {undefined}
 */
export function MapKeyInit({ pluginConfig, pluginState, mapState, services }) {
  const { dispatch } = pluginState
  const { eventBus } = services

  useEffect(() => {
    if (!mapState.isMapReady) {
      return
    }
    // Request this map's datasets registry, which arrives straight away if the datasets plugin is ready
    eventBus.requestOnce(
      'datasets:registry',
      /** @param {MapKeyDatasetRegistry} datasetRegistry */ (
        datasetRegistry
      ) => {
        dispatch({ type: 'SET_DATASET_REGISTRY', payload: datasetRegistry })
      }
    )
    eventBus.emit('map-key:ready')
  }, [mapState.isMapReady])

  useEffect(() => {
    if (!pluginConfig.groups) {
      return
    }
    /** @type {MapKeyStateGroup[]} */
    const groups = Object.entries(pluginConfig.groups).map(([id, group]) => ({
      ...group,
      id,
      label: group.groupLabel
    }))

    dispatch({ type: 'ADD_KEY_GROUPS', payload: groups })
  }, [pluginConfig.groups])
}
