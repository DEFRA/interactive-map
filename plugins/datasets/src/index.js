// /plugins/datasets/index.js
import './datasets.scss'

/**
 * @import { FeatureCollection } from 'geojson'
 * @import { PluginDescriptor, PluginManifest } from '../../../src/types.js'
 */

/**
 * A colour, or colours keyed by map style id, e.g. `{ outdoor: '#d4351c', dark: '#ffffff' }`.
 *
 * @typedef {string | Record<string, string>} StyleColor
 */

/**
 * A MapLibre-style filter expression, e.g. `['==', ['get', 'status'], 'active']`.
 *
 * @typedef {Array<unknown>} FilterExpression
 */

/**
 * How a dataset or sublayer looks. A style that sets none of `stroke`, `fill`, `fillPattern`,
 * `fillPatternSvgContent`, `symbol` or `symbolSvgContent` draws a red outline. Setting `symbol` or
 * `symbolSvgContent` renders a point layer. Any other `symbol*` property fills the custom symbol
 * token named after it without the prefix, so `symbolAccentColor` fills `{{accentColor}}`.
 *
 * @typedef {Object} DatasetStyle
 *
 * @property {number} [opacity] - Layer opacity from `0` to `1`.
 * @property {string | Record<string, string>} [symbolDescription] - Accessible description of the symbol shown in the key.
 * @property {StyleColor | null} [stroke] - Stroke (outline) colour.
 * @property {number} [strokeWidth=2] - Stroke width in pixels.
 * @property {number[]} [strokeDashArray] - Dash pattern for the stroke, e.g. `[4, 2]`.
 * @property {StyleColor} [fill] - Fill colour. Use `'transparent'` for no fill. With a fill, the key symbol is a shape; without one it's a line.
 * @property {string} [fillPattern] - Named fill pattern, e.g. `'diagonal-cross-hatch'`, `'horizontal-hatch'`, `'dot'` or `'vertical-hatch'`.
 * @property {string} [fillPatternSvgContent] - Raw SVG content for a custom fill pattern.
 * @property {StyleColor} [fillPatternForegroundColor] - Foreground colour of the fill pattern.
 * @property {StyleColor} [fillPatternBackgroundColor] - Background colour of the fill pattern.
 * @property {string} [symbol] - Registered symbol id, such as `'pin'`. See Symbol Config `symbol`.
 * @property {string} [symbolSvgContent] - Custom SVG markup for the symbol. See Symbol Config `svgContent`.
 * @property {string} [symbolViewBox] - SVG `viewBox` for `symbolSvgContent`. See Symbol Config `viewBox`.
 * @property {[number, number]} [symbolAnchor] - Normalised `[x, y]` anchor point. See Symbol Config `anchor`.
 * @property {'small' | 'medium' | 'large'} [symbolSize] - Symbol size. See Symbol Config `size`.
 * @property {StyleColor} [symbolBackgroundColor] - Symbol background colour. See Symbol Config `backgroundColor`.
 * @property {StyleColor} [symbolForegroundColor] - Symbol foreground colour. See Symbol Config `foregroundColor`.
 * @property {number} [symbolHaloWidth] - Stroke width of the symbol's halo, in SVG units.
 * @property {string} [symbolGraphic] - The symbol's inner graphic. See Symbol Config `graphic`.
 */

/**
 * Dynamic, viewport-aware GeoJSON fetching: the plugin calls your API as the map pans and zooms.
 *
 * @typedef {Object} DynamicGeoJSONConfig
 *
 * @property {string} url
 * Base URL of the GeoJSON API.
 *
 * @property {string} idProperty
 * Property that uniquely identifies each feature, used to deduplicate features across fetches. A
 * feature without it is identified by its own `id`.
 *
 * @property {(url: string, context: { bbox: number[], zoom: number, dataset: Dataset }) => string | { url: string, headers?: Record<string, string> }} [transformRequest]
 * Called before each fetch, with the viewport as `[west, south, east, north]`. Return a URL, or a
 * URL and headers, e.g. to add the bbox to the URL and an auth header.
 *
 * @property {number} [maxFeatures]
 * Cap on the features held in memory. Older features outside the viewport are evicted when it's exceeded.
 */

/**
 * When a dataset is shown. `true` or `false`, or an object whose conditions must all be met:
 *
 * - `mapStyleId`: the current map style's id, or one of a list of ids
 * - `menu`: for each key, the menu plugin's state for it is one of the values. A radio group's key
 *   is its id, with the selected option's id as the value; a checkbox's key is its own id, with
 *   `true` or `false` as the value
 *
 * @typedef {boolean | { mapStyleId?: string | string[], menu?: Record<string, Array<string | boolean>> }} DatasetVisibleWhen
 */

/**
 * A rule that partitions a dataset into a visually distinct group of features, rendered as its own
 * map layer. Its style is merged over the parent dataset's.
 *
 * @typedef {Object} Sublayer
 *
 * @property {string} id - Unique identifier within the dataset.
 * @property {string} [label] - Name shown in the Layers menu and Key panels.
 * @property {FilterExpression} [filter] - Which of the dataset's features belong to this sublayer.
 * @property {DatasetStyle} [style] - Style overrides, merged over the dataset's style.
 * @property {boolean} [showInKey] - Shows this sublayer in the Key panel. Inherits from the dataset when not set.
 * @property {boolean} [showInMenu] - Shows this sublayer in the Layers menu. Inherits from the dataset when not set.
 */

/**
 * A data source and how it's rendered. Set one of `geojson`, `dynamicGeoJSON` or `tiles`.
 *
 * @typedef {Object} Dataset
 *
 * @property {string} id
 * Unique identifier for the dataset. Used in all method calls.
 *
 * @property {string} [label]
 * Name shown in the Layers menu and Key panels.
 *
 * @property {string | FeatureCollection} [geojson]
 * GeoJSON source: a URL for remote data, or a `FeatureCollection` for inline data.
 *
 * @property {DynamicGeoJSONConfig} [dynamicGeoJSON]
 * Fetches GeoJSON for the current viewport as the map moves. Use instead of `geojson` for data too
 * large to load at once.
 *
 * @property {string | string[]} [tiles]
 * Vector tile URL template, or templates, e.g. `'https://example.com/tiles/{z}/{x}/{y}'`. When set,
 * the dataset uses a vector tile source instead of GeoJSON.
 *
 * @property {string} [sourceLayer]
 * The layer to render within the vector tile source. Required with `tiles`.
 *
 * @property {{ origin: [number, number], extentAtZoom0: number }} [tileMatrixSet]
 * OpenLayers only. The tile grid the `tiles` are cut on, in EPSG:27700 metres. Defaults to the OS
 * National Grid tile grid, `{ origin: [-238375, 1376256], extentAtZoom0: 1835008 }`.
 *
 * @property {string} [idProperty]
 * Property that uniquely identifies features in a static `geojson` source. Needed for
 * {@link setFeatureVisibility}. For `dynamicGeoJSON`, set it inside that object instead.
 *
 * @property {boolean} [generateIds]
 * MapLibre only. Gives GeoJSON features integer IDs by their position, for `setFeatureVisibility`
 * when the features have no unique property. The IDs reset on every `setData`.
 *
 * @property {FilterExpression} [filter]
 * Only features that match are rendered.
 *
 * @property {number} [minZoom=6]
 * Minimum zoom level at which the dataset is visible.
 *
 * @property {number} [maxZoom=24]
 * Maximum zoom level at which the dataset is visible.
 *
 * @property {boolean} [visible=true]
 * Initial visibility of the dataset.
 *
 * @property {DatasetVisibleWhen} [visibleWhen]
 * Shows the dataset only for some map styles or menu choices. Applies on top of `visible`: both must
 * allow it. Sublayers inherit it.
 *
 * @property {boolean} [showInKey=false]
 * Shows the dataset in the Key panel, which needs the {@link MapKeyPluginOptions map key plugin}.
 * Sublayers inherit it.
 *
 * @property {boolean} [showInMenu=false]
 * Shows the dataset in the Layers menu, so users can turn it on and off. Sublayers inherit it.
 *
 * @property {string} [groupLabel]
 * Groups this dataset with others that have the same `groupLabel` in the Layers menu. They're shown
 * as a single collapsible group.
 *
 * @property {string} [groupId]
 * ID of the dataset's group in the Key panel, used to match {@link MapKeyPluginOptions.groups} and
 * {@link plugins/map-key/src/api/addSymbol.js#addSymbol} entries. Defaults to the group label (`groupLabel`, else the dataset's `label` for its
 * sublayers) in lower case, with spaces replaced by hyphens. Sublayers inherit it.
 *
 * @property {DatasetStyle} [style]
 * How the dataset looks. All style properties must be nested within this object.
 *
 * @property {Sublayer[]} [sublayers]
 * Rules that partition the dataset into visually distinct groups of features. Each sublayer is
 * rendered as its own map layer.
 */

/**
 * Options for the datasets plugin.
 *
 * @typedef {Object} DatasetsPluginOptions
 *
 * @property {Dataset[]} datasets
 * The datasets to render on the map.
 *
 * @property {boolean} [hasMenu=true]
 * Shows the Layers button and panel. Set to `false` when the layers are controlled by your own UI.
 *
 * @property {{ opacityMode?: 'dataset' | 'global' | 'multiply', opacity?: number, visible?: boolean }} [globals={ opacityMode: 'dataset', opacity: 1, visible: true }]
 * Starting state that applies across all datasets, as later set by {@link setGlobals},
 * {@link setOpacity} and {@link setDatasetVisibility} without a scope.
 *
 * @property {Partial<PluginManifest>} [manifest]
 * Overrides for the plugin's buttons, panels and controls, matched by `id`. See
 * {@link PluginDescriptor.manifest}.
 */

/**
 * Which dataset, or sublayer of a dataset, a method applies to.
 *
 * @typedef {Object} DatasetScope
 *
 * @property {string} [datasetId]
 * ID of the dataset. Where it's optional, leaving it out applies the method to all datasets.
 *
 * @property {string} [sublayerId]
 * ID of a sublayer of the dataset, to target only that sublayer.
 */

/**
 * The datasets plugin's methods, available on the plugin after the `datasets:ready` event.
 *
 * @typedef {Object} DatasetsPluginMethods
 *
 * @property {(dataset: Dataset) => void} addDataset
 * Add a dataset to the map.
 *
 * @property {(datasetId: string) => void} removeDataset
 * Remove a dataset from the map.
 *
 * @property {(visible: boolean, scope?: DatasetScope) => void} setDatasetVisibility
 * Show or hide datasets, a dataset or a sublayer. Without a scope, it applies to all datasets.
 *
 * @property {(visible: boolean, featureIds: Array<string | number>, scope: { datasetId: string }) => void} setFeatureVisibility
 * Show or hide features in a dataset, matched by its `idProperty`, or by generated IDs.
 *
 * @property {(style: DatasetStyle, scope: DatasetScope & { datasetId: string }) => void} setStyle
 * Change the style of a dataset or sublayer. Only the properties given are changed.
 *
 * @property {(scope: DatasetScope & { datasetId: string }) => DatasetStyle | null} getStyle
 * Get the style of a dataset or sublayer, or `null` if it isn't found.
 *
 * @property {(opacity: number, scope?: DatasetScope) => void} setOpacity
 * Set the opacity, from `0` to `1`, of a dataset or sublayer, or the global opacity without a scope.
 *
 * @property {(scope?: DatasetScope) => number | null} getOpacity
 * Get the opacity of a dataset or sublayer, or the global opacity without a scope. `null` if not found.
 *
 * @property {(geojson: FeatureCollection, scope: { datasetId: string }) => void} setData
 * Replace the GeoJSON data of a `geojson` dataset.
 *
 * @property {(datasetId: string) => void} refreshDataset
 * Reload a `dynamicGeoJSON` dataset: clear its features and fetch the current viewport again.
 *
 * @property {(values: { opacityMode: 'dataset' | 'global' | 'multiply' }) => void} setGlobals
 * Set state that applies across all datasets. Currently only `opacityMode`.
 */

/**
 * The datasets plugin. Its methods are added once the map is ready.
 *
 * @typedef {PluginDescriptor & DatasetsPluginMethods} DatasetsPlugin
 */

/**
 * Creates the datasets plugin, which renders GeoJSON and vector tile datasets on the map, with a
 * Layers menu for turning them on and off.
 *
 * @param {DatasetsPluginOptions} [options]
 * @returns {DatasetsPlugin}
 */
export default function createPlugin(
  options = /** @type {DatasetsPluginOptions} */ ({})
) {
  // Cast: the methods are added when the map is ready (see PluginInits.jsx)
  const plugin = /** @type {DatasetsPlugin} */ (
    /** @type {PluginDescriptor & Partial<DatasetsPluginMethods>} */ ({
      ...options,
      id: 'datasets',
      load: async () => {
        const { createManifest } = await import(
          /* webpackChunkName: "im-datasets-plugin" */ './manifest.js'
        )
        return createManifest(options)
      }
    })
  )

  return plugin
}
