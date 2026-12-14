// Type definitions shared by the datasets plugin's files. Public types are in index.js.

/**
 * @import { Feature, FeatureCollection } from 'geojson'
 * @import OlMap from 'ol/Map.js'
 * @import OlFill from 'ol/style/Fill.js'
 * @import { EncodedExpression } from 'ol/expr/expression.js'
 * @import { Map as MaplibreMap } from 'maplibre-gl'
 * @import { CoordinateConverter } from '../../../providers/maplibre/src/utils/coordinates.js'
 * @import EsriMap from '@arcgis/core/Map.js'
 * @import {
 *   CallbackContext, MapProvider, MapStyleConfig, MapTransformRequestFn, PatternRegistry, PluginConfig,
 *   PluginContext, PluginState, SymbolRegistry
 * } from '../../../src/types.js'
 * @import { FeatureFilter } from '../../../providers/openlayers/src/utils/filterEvaluator.js'
 * @import { Dataset, DatasetStyle, DatasetsPluginOptions, StyleColor, Sublayer } from './index.js'
 * @import { Dataset as RegistryDataset } from './registry/dataset.js'
 * @import { DatasetDefinitionCache } from './registry/datasetDefinitionCache.js'
 */

// ─── Dataset definitions ──────────────────────────────────────────────────────

/**
 * An Esri `FeatureService` renderer, as configured in a dataset's style. The symbol and outline
 * colours can be keyed by map style, like other style colours.
 *
 * @typedef {{
 *   symbol?: { color?: StyleColor | null, outline?: { color?: StyleColor | null } & Record<string, unknown> }
 *     & Record<string, unknown>
 * } & Record<string, unknown>} EsriRendererDefinition
 */

/**
 * A dataset's style as held in the plugin state. Esri `FeatureService` datasets can also set a renderer.
 *
 * @typedef {DatasetStyle & { renderer?: EsriRendererDefinition }} DatasetDefinitionStyle
 */

/**
 * A dataset's style with the defaults applied (see initialise/defaults.js): `strokeWidth` is always set.
 *
 * @typedef {DatasetDefinitionStyle & { strokeWidth: number }} ResolvedDatasetStyle
 */

/**
 * A dataset or sublayer as held in the plugin state: the configured dataset with the defaults
 * applied, and its sublayers flattened into definitions of their own (see mappedDatasetsReducer.js).
 *
 * @typedef {Omit<Dataset, 'style' | 'sublayers'> & {
 *   style?: DatasetDefinitionStyle,
 *   sublayers?: Sublayer[],
 *   parentId?: string,
 *   sublayerId?: string,
 *   sublayerIds?: string[],
 *   hiddenFeatures?: Array<string | number>,
 *   visibility?: string,
 *   type?: string,
 *   esriStyleLayerId?: string,
 *   esriGroupId?: string,
 *   esriUseServerStyle?: boolean
 * }} DatasetDefinition
 * - `parentId`, `sublayerId`: set on a sublayer, to its dataset's id and its own id within the dataset
 * - `sublayerIds`: set on a dataset with sublayers, to the sublayers' full ids
 * - `hiddenFeatures`: the ids of features hidden with `setFeatureVisibility`
 * - `visibility`: the older way to hide a dataset (`'hidden'`), still read when `visible` isn't set
 * - `type` and the `esri*` properties: Esri datasets only
 */

/**
 * The current map style. Every map style has an id.
 *
 * @typedef {MapStyleConfig & { id: string }} DatasetsMapStyle
 */

// ─── Plugin state ─────────────────────────────────────────────────────────────

/**
 * State that applies across all datasets.
 *
 * @typedef {Object} DatasetsGlobals
 * @property {boolean} visible - whether datasets are shown
 * @property {number} opacity - the global opacity, from `0` to `1`
 * @property {'dataset' | 'global' | 'multiply'} opacityMode - how the global opacity and each
 *   dataset's opacity combine (see api/setGlobals.js)
 */

/**
 * An entry in the Layers menu.
 *
 * @typedef {Object} DatasetsMenuItem
 * @property {string} id - the dataset's or sublayer's full id
 * @property {string} [label]
 */

/**
 * A group of entries in the Layers menu: a dataset's sublayers, datasets with the same `groupLabel`,
 * or a single dataset.
 *
 * @typedef {Object} DatasetsMenuGroup
 * @property {string} [id]
 * @property {string} [groupLabel] - the group's heading; a group without one has no heading
 * @property {boolean} visibleWhen
 * @property {'checkbox'} type
 * @property {DatasetsMenuItem[]} items
 */

/**
 * The selected state of the menu plugin's items, keyed by item id.
 *
 * @typedef {Record<string, string | boolean | undefined>} MenuState
 */

/**
 * The menu plugin's state, as it shares it on the `menu:state` event.
 *
 * @typedef {{ current?: { menuState?: MenuState } | null }} MenuStateRef
 */

/**
 * The names of the layer adapter methods that state changes queue.
 *
 * @typedef {'addDataset' | 'applyDatasetVisibility' | 'applyGlobalVisibility' | 'applyFeatureFilter'
 *   | 'applyStyle' | 'applyDatasetOpacity' | 'applyGlobalOpacity'} AdapterMethodName
 */

/**
 * A layer adapter method call queued by a state change, run by DatasetsInit once the adapter has loaded.
 *
 * @typedef {Object} AdapterAction
 * @property {AdapterMethodName} method
 * @property {unknown[]} parameters
 */

/**
 * The values in the datasets plugin's reducer state.
 *
 * @typedef {Object} DatasetsPluginStateValues
 * @property {DatasetsGlobals} globals
 * @property {KeyItems} key
 * @property {Record<string, DatasetDefinition>} mappedDatasets - every dataset and sublayer, keyed by full id
 * @property {string[]} orderedDatasets - the ids in `mappedDatasets`, in the order they were added
 * @property {AdapterAction[]} actionsArray - adapter calls waiting to be run
 * @property {DatasetsMenuGroup[]} menu - the Layers menu
 * @property {boolean} menuInitialised - whether `menu` has been built from the configured datasets
 * @property {DatasetRegistry} datasetRegistry - this map's dataset registry
 */

/**
 * The datasets plugin's state.
 *
 * @typedef {PluginState & DatasetsPluginStateValues} DatasetsPluginState
 */

/**
 * The datasets plugin's configuration.
 *
 * @typedef {PluginConfig & DatasetsPluginOptions} DatasetsPluginConfig
 */

/**
 * The map provider the datasets plugin receives (every provider has `isBaseMapReady`). The plugin
 * sets `datasets` to its layer adapter once the adapter has loaded, so API methods reach this map's
 * adapter.
 *
 * @typedef {MapProvider & {
 *   isBaseMapReady: NonNullable<MapProvider['isBaseMapReady']>,
 *   datasets?: LayerAdapterInterface | null
 * }} DatasetsMapProvider
 */

/**
 * The context the datasets plugin's components receive.
 *
 * @typedef {PluginContext & {
 *   pluginState: DatasetsPluginState,
 *   pluginConfig: DatasetsPluginConfig,
 *   mapProvider: DatasetsMapProvider
 * }} DatasetsContext
 */

/**
 * The context the datasets plugin's API methods receive.
 *
 * @typedef {DatasetsContext & { pluginId: string }} DatasetsApiContext
 */

/**
 * The context the datasets plugin's button callbacks receive.
 *
 * @typedef {CallbackContext & {
 *   pluginState: DatasetsPluginStateValues & { dispatch: DatasetsPluginState['dispatch'] },
 *   pluginConfig: DatasetsPluginConfig
 * }} DatasetsCallbackContext
 */

// ─── Key items ────────────────────────────────────────────────────────────────

/**
 * A dataset's or sublayer's entry in the key.
 *
 * @typedef {Object} KeyDefinition
 * @property {string} id
 * @property {'dataset'} type
 * @property {string} [label]
 * @property {boolean} hasSymbol
 * @property {boolean} hasPattern
 * @property {ResolvedDatasetStyle} style
 * @property {string | Record<string, string>} [symbolDescription]
 */

/**
 * A key item with a single entry and no heading.
 *
 * @typedef {Object} FlatKeyItem
 * @property {'flat'} type
 * @property {string} id
 * @property {KeyDefinition} keyDefinition
 */

/**
 * A key item with a heading and a list of entries.
 *
 * @typedef {Object} GroupKeyItem
 * @property {'group'} type
 * @property {string | null} id
 * @property {string} [groupLabel]
 * @property {KeyDefinition[]} keyDefinitions
 */

/**
 * The items shown in the key, and whether any of them is a group.
 *
 * @typedef {{ items: Array<FlatKeyItem | GroupKeyItem>, hasGroups: boolean }} KeyItems
 */

// ─── Dataset registry ─────────────────────────────────────────────────────────

/**
 * Creates the registry's object for a dataset definition. A layer adapter can provide its own, to
 * create its own Dataset subclass.
 *
 * @template {RegistryDataset} [D=RegistryDataset]
 * @typedef {{
 *   bivarianceHack(datasetDefinition: DatasetDefinition, datasetRegistry: DatasetRegistry<D>): D
 * }['bivarianceHack']} CreateDataset
 */

/**
 * The registry's own state (see registry/datasetRegistry.js's createDatasetRegistry).
 *
 * @template {RegistryDataset} [D=RegistryDataset]
 * @typedef {Object} DatasetRegistryState
 * @property {Record<string, DatasetDefinition>} _datasets - set by `attach`, before any dataset is read
 * @property {string[]} _orderedDatasets - set by `attach`, before any dataset is read
 * @property {DatasetDefinitionCache} _definitionCache
 * @property {DatasetsMapStyle} [_mapStyle]
 * @property {DatasetsGlobals} _globals
 * @property {MenuStateRef} _menuStateRef
 * @property {unknown} _lastMenuState
 * @property {Record<string, DatasetDefinition> | null} [_lastKeyItemsDatasets]
 * @property {Partial<KeyItems>} _lastKeyItems - empty until `keyItems` first runs
 */

/**
 * The registry's methods, shared by every registry.
 *
 * @template {RegistryDataset} [D=RegistryDataset]
 * @typedef {{
 *   attach(datasetsRef: Record<string, DatasetDefinition>, orderedDatasetsRef: string[],
 *     mapStyle?: MapStyleConfig | null): void,
 *   _invalidateCache(): void,
 *   _invalidateChangedDatasets(): void,
 *   attachCreateDataset(newCreateDatasetFunction: CreateDataset<D>): void,
 *   _createDataset: CreateDataset<D>,
 *   attachMapStyle(mapStyle: MapStyleConfig | null | undefined): void,
 *   readonly mapStyle: DatasetsMapStyle,
 *   attachGlobals(globals: DatasetsGlobals | undefined): void,
 *   readonly globals: DatasetsGlobals,
 *   attachMenuStateRef(menuStateRef: MenuStateRef): void,
 *   isVisibleWhen(visibleWhen: Dataset['visibleWhen']): boolean,
 *   readonly datasets: Record<string, DatasetDefinition>,
 *   getDataset(id: string): D | undefined,
 *   forEach(callback: (dataset: D) => void): void,
 *   forEachDataset(callback: (dataset: D) => void): void,
 *   topLevelDatasets(): D[],
 *   getPatternAndSymbolConfigs(): { patternConfigs: ResolvedDatasetStyle[], symbolConfigs: ResolvedDatasetStyle[] },
 *   invalidateKeyItemsOnMenuStateChange(menuState: unknown): void,
 *   keyItems(): Partial<KeyItems>
 * }} DatasetRegistryMethods
 */

/**
 * A map's dataset registry: wraps each dataset definition in the plugin state in a Dataset object
 * (of the layer adapter's own subclass, `D`, once the adapter has loaded).
 *
 * @template {RegistryDataset} [D=RegistryDataset]
 * @typedef {DatasetRegistryState<D> & DatasetRegistryMethods<D>} DatasetRegistry
 */

// ─── Dynamic GeoJSON ──────────────────────────────────────────────────────────

/**
 * The features a fetch added, and the ids of the features it removed.
 *
 * @typedef {{ add: Feature[], remove: Array<string | number> }} DynamicSourceChanges
 */

/**
 * A `dynamicGeoJSON` dataset's source (see fetch/createDynamicSource.js).
 *
 * @typedef {Object} DynamicSource
 * @property {() => void} destroy - stops listening to the map and cancels any request
 * @property {() => void} refresh - clears the features held and fetches the current viewport again
 * @property {() => void} reapply - passes the features held to the map again
 */

// ─── Layer adapters ───────────────────────────────────────────────────────────

/**
 * What every map provider's layer adapter does: it adds the registry's datasets to the map and
 * applies changes to them. DatasetsInit runs the queued `AdapterMethodName` methods.
 *
 * @typedef {Object} LayerAdapterInterface
 * @property {CreateDataset} [createDataset] - creates the adapter's own Dataset subclass
 * @property {() => Promise<void>} init - adds the registry's datasets to the map
 * @property {() => void} [destroy] - removes the datasets' layers and sources from the map
 * @property {() => Promise<void>} onMapStyleChange
 * @property {() => Promise<void>} onMapSizeChange
 * @property {(datasetId: string) => Promise<void>} addDataset
 * @property {(datasetId: string) => void} removeDataset
 * @property {(datasetId: string) => void} applyDatasetVisibility
 * @property {() => void} applyGlobalVisibility
 * @property {(datasetId: string) => void} applyDatasetOpacity
 * @property {() => void} applyGlobalOpacity
 * @property {(datasetId: string) => void} applyFeatureFilter
 * @property {(datasetId: string) => Promise<void> | void} applyStyle
 * @property {(datasetId: string, geojson: FeatureCollection) => void} setData
 * @property {(datasetId: string, changes: DynamicSourceChanges) => void} [updateData]
 * @property {(dynamicSources: Map<string, DynamicSource>) => void} attachDynamicSources
 * @property {Map<string, DynamicSource> | undefined} dynamicSources
 */

/**
 * A layer adapter class (see adapters/importLayerAdapter.js).
 *
 * @typedef {new (
 *   mapProvider: DatasetsMapProvider,
 *   symbolRegistry: SymbolRegistry,
 *   patternRegistry: PatternRegistry,
 *   datasetRegistry: DatasetRegistry
 * ) => LayerAdapterInterface} LayerAdapterConstructor
 */

/**
 * The MapLibre provider, with the methods its layer adapter uses.
 *
 * @typedef {DatasetsMapProvider & {
 *   map: MaplibreMap,
 *   addSymbolsToMap: NonNullable<MapProvider['addSymbolsToMap']>,
 *   addPatternsToMap: NonNullable<MapProvider['addPatternsToMap']>,
 *   getSymbolIconLayout: NonNullable<MapProvider['getSymbolIconLayout']>,
 *   crs?: string,
 *   zoomOffset?: number,
 *   toMapLibreZoom: (zoom: number) => number,
 *   geojsonToLngLat: CoordinateConverter['geojsonToLngLat'],
 *   transformRequest?: MapTransformRequestFn
 * }} MaplibreDatasetsProvider
 */

/**
 * The OpenLayers provider, with the methods its layer adapter uses.
 *
 * @typedef {DatasetsMapProvider & {
 *   map: OlMap,
 *   addSymbolsToMap: NonNullable<MapProvider['addSymbolsToMap']>,
 *   addPatternsToMap: NonNullable<MapProvider['addPatternsToMap']>,
 *   getSymbolDataUri: (imageId: string) => string | undefined,
 *   getPatternFill: (imageId: string) => OlFill | undefined,
 *   buildFilterEvaluator: (filter: EncodedExpression[] | null) => FeatureFilter | null,
 *   reapplyHighlights: () => void
 * }} OpenLayersDatasetsProvider
 */

/**
 * What the OpenLayers adapter's layer styles are resolved against (see
 * adapters/openlayers/layerBuilders.js's resolveLayerStyle).
 *
 * @typedef {Object} OpenLayersStyleContext
 * @property {string} mapStyleId
 * @property {number} pixelRatio - the map's current pixel ratio, which images are rasterised at
 * @property {PatternRegistry} patternRegistry
 * @property {SymbolRegistry} symbolRegistry
 * @property {(imageId: string) => string | undefined} getSymbolDataUri - the OL provider's registered
 *   symbol image lookup
 * @property {(imageId: string) => OlFill | undefined} getPatternFill - the OL provider's registered
 *   pattern fill lookup
 * @property {(filter: EncodedExpression[] | null) => FeatureFilter | null} buildFilterEvaluator - the
 *   OL provider's filter compiler
 */

/**
 * The Esri provider, with the map its layer adapter uses.
 *
 * @typedef {DatasetsMapProvider & { map: EsriMap }} EsriDatasetsProvider
 */

export {}
