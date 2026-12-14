import { createDynamicSource } from '../fetch/createDynamicSource.js'
import { mappedDatasetsReducer } from '../reducers/mappedDatasetsReducer.js'
import { datasetsToMenu } from '../reducers/datasetsToMenu.js'
import { logger } from '../../../../src/services/logger.js'

/**
 * @import { RefObject } from 'react'
 * @import { EventBus, MapStyleConfig } from '../../../../src/types.js'
 * @import { EVENTS } from '../../../../src/config/events.js'
 * @import {
 *   DatasetRegistry, DatasetsMapProvider, DatasetsPluginConfig, DatasetsPluginState, DynamicSource,
 *   LayerAdapterInterface, MenuStateRef
 * } from '../types.js'
 */

/**
 * @typedef {Object} InitialiseDatasetsOptions
 * @property {LayerAdapterInterface} adapter - the map provider's layer adapter
 * @property {DatasetRegistry} datasetRegistry
 * @property {DatasetsPluginConfig} pluginConfig
 * @property {RefObject<DatasetsPluginState>} [pluginStateRef] - the latest plugin state (not used)
 * @property {MapStyleConfig | null | undefined} mapStyle - the current map style
 * @property {DatasetsMapProvider} mapProvider
 * @property {typeof EVENTS} events
 * @property {DatasetsPluginState['dispatch']} dispatch
 * @property {EventBus} eventBus
 */

/**
 * Adds the configured datasets to the map through the layer adapter, and listens for the events
 * the datasets depend on.
 *
 * @param {InitialiseDatasetsOptions} options
 * @returns {{ remove: () => void }} removes the listeners, dynamic sources and layers
 */
export const initialiseDatasets = ({
  adapter,
  datasetRegistry,
  pluginConfig,
  mapStyle,
  mapProvider,
  events,
  dispatch,
  eventBus
}) => {
  const { datasets } = pluginConfig
  /** @type {Map<string, DynamicSource>} */
  const dynamicSources = new Map()

  if (pluginConfig.globals) {
    dispatch({ type: 'SET_GLOBAL_STATE', payload: pluginConfig.globals })
  }

  // Initialise all datasets via the adapter, then set up dynamic sources
  const { mappedDatasets, orderedDatasets } = mappedDatasetsReducer({
    datasets
  })
  if (adapter.createDataset) {
    datasetRegistry.attachCreateDataset(adapter.createDataset)
  }
  datasetRegistry.attach(mappedDatasets, orderedDatasets, mapStyle)
  const menu = datasetsToMenu({ datasets })

  // Request the menu state from the menu plugin
  eventBus.requestOnce(
    'menu:state',
    (/** @type {MenuStateRef} */ menuStateRef) =>
      datasetRegistry.attachMenuStateRef(menuStateRef)
  )

  dispatch({ type: 'SET_MENU', payload: { menu } })
  dispatch({
    type: 'SET_DATASETS',
    payload: { mappedDatasets, orderedDatasets }
  })

  adapter
    .init()
    .then(() => {
      datasetRegistry.forEachDataset((registryDataset) => {
        if (!registryDataset.hasDynamicGeoJSON) {
          return
        }
        const { dynamicGeoJSON } = registryDataset
        const dynamicSource = createDynamicSource({
          dynamicGeoJSON,
          mapProvider,
          onUpdate: (datasetId, geojson) => adapter.setData(datasetId, geojson),
          // The Esri adapter has no updateData method, so this call throws for Esri maps (a known bug)
          onChange: (datasetId, changes) =>
            /** @type {Required<LayerAdapterInterface>} */ (adapter).updateData(
              datasetId,
              changes
            )
        })
        dynamicSources.set(registryDataset.id, dynamicSource)
      })
      adapter.attachDynamicSources(dynamicSources)
      eventBus.emit('datasets:ready')
    })
    .catch((error) =>
      logger.error('[datasets] failed to add the datasets to the map', error)
    )

  const onMapSizeChange = () => {
    adapter
      .onMapSizeChange()
      .catch((error) =>
        logger.error(
          '[datasets] failed to update the datasets for the new map size',
          error
        )
      )
  }

  eventBus.on(events.MAP_SIZE_CHANGE, onMapSizeChange)

  // Add a listener for the datasets:registry event, which will be emitted
  // whenever requested by other plugins, e.g. the menu and the mapKey plugin,
  // so they can access the dataset registry.
  const removeRegistryListener = eventBus.emitWhenRequested(
    'datasets:registry',
    datasetRegistry
  )

  eventBus.on('menu:changed', (menuState) => {
    datasetRegistry.invalidateKeyItemsOnMenuStateChange(menuState)
    adapter.applyGlobalVisibility()
  })

  return {
    remove() {
      eventBus.off(events.MAP_SIZE_CHANGE, onMapSizeChange)
      removeRegistryListener()

      // Clean up dynamic sources
      dynamicSources.forEach((source) => source.destroy())
      dynamicSources.clear()
      // The Esri adapter has no destroy method, so this call throws for Esri maps (a known bug)
      const adapterWithDestroy =
        /** @type {Required<LayerAdapterInterface>} */ (adapter)
      adapterWithDestroy.destroy()
    }
  }
}
