import { importLayerAdapter } from './importLayerAdapter.js'

/**
 * @import { PatternRegistry, SymbolRegistry } from '../../../../src/types.js'
 * @import { DatasetRegistry, DatasetsMapProvider, LayerAdapterInterface } from '../types.js'
 */

/**
 * Creates the layer adapter for the map provider.
 *
 * @param {DatasetsMapProvider} mapProvider
 * @param {SymbolRegistry} symbolRegistry
 * @param {PatternRegistry} patternRegistry
 * @param {DatasetRegistry} datasetRegistry - this map's dataset registry
 * @returns {Promise<LayerAdapterInterface>}
 */
export const loadLayerAdapter = async (
  mapProvider,
  symbolRegistry,
  patternRegistry,
  datasetRegistry
) => {
  const LayerAdapter = await importLayerAdapter(mapProvider)
  return new LayerAdapter(
    mapProvider,
    symbolRegistry,
    patternRegistry,
    datasetRegistry
  )
}
