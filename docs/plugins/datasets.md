# Datasets Plugin

<!-- jsdoc-source plugins/datasets/src -->

The datasets plugin renders GeoJSON and vector tile datasets on the map, with a Layers menu for turning them on and off. It supports polygon, line and symbol (point) layers, sublayer style rules, and runtime style and data updates.

> [!NOTE]
> To show a key of the datasets' symbols, also add the [Map Key](./map-key.md) plugin. Datasets and sublayers with `showInKey: true` appear in the key.

## ESM usage

```js
import createDatasetsPlugin from '@defra/interactive-map/plugins/datasets'

const datasetsPlugin = createDatasetsPlugin({
  datasets: [
    {
      id: 'my-parcels',
      label: 'My parcels',
      geojson: 'https://example.com/api/parcels',
      minZoom: 10,
      maxZoom: 24,
      showInKey: true,
      showInMenu: true,
      style: {
        stroke: '#d4351c',
        strokeWidth: 2,
        fill: 'transparent'
      }
    }
  ]
})

const interactiveMap = new InteractiveMap({
  plugins: [datasetsPlugin]
})
```

## UMD usage

Copy the entire `plugins/datasets/dist/umd/` directory to `/your-assets-path/plugins/datasets/umd/`. The plugin uses dynamic imports, so all files in the directory must be served from the same location. Then add the script tag:

```html
<script defer src="/your-assets-path/plugins/datasets/umd/index.js"></script>
```

```js
const datasetsPlugin = defra.datasetsPlugin({
  datasets: [
    {
      id: 'my-parcels',
      label: 'My parcels',
      geojson: 'https://example.com/api/parcels',
      minZoom: 10,
      maxZoom: 24,
      showInKey: true,
      showInMenu: true,
      style: {
        stroke: '#d4351c',
        strokeWidth: 2,
        fill: 'transparent'
      }
    }
  ]
})

const interactiveMap = new defra.InteractiveMap('map', {
  plugins: [datasetsPlugin]
})
```

> [!NOTE]
> **GOV.UK Prototype Kit** — skip the copy step. All files are served automatically. Use this path instead:
>
> ```html
> <script
>   defer
>   src="/plugin-assets/%40defra%2Finteractive-map/plugins/datasets/dist/umd/index.js"
> ></script>
> ```

## Options

Options are passed to the factory function when creating the plugin.

---

<!-- jsdoc property DatasetsPluginOptions.datasets -->

### `datasets`

**Type:** `Dataset[]`
**Required**

The datasets to render on the map.
<!-- /jsdoc -->

See [Dataset configuration](#dataset-configuration) below.

---

<!-- jsdoc property DatasetsPluginOptions.hasMenu -->

### `hasMenu`

**Type:** `boolean`
**Default:** `true`

Shows the Layers button and panel. Set to `false` when the layers are controlled by your own UI.
<!-- /jsdoc -->

---

<!-- jsdoc property DatasetsPluginOptions.globals -->

### `globals`

**Type:** `{ opacityMode?: 'dataset' | 'global' | 'multiply', opacity?: number, visible?: boolean }`
**Default:** `{ opacityMode: 'dataset', opacity: 1, visible: true }`

Starting state that applies across all datasets, as later set by [`setGlobals`](#setglobalsvalues), [`setOpacity`](#setopacityopacity-scope) and [`setDatasetVisibility`](#setdatasetvisibilityvisible-scope) without a scope.
<!-- /jsdoc -->

```js
createDatasetsPlugin({
  datasets,
  globals: { opacityMode: 'multiply', opacity: 0.8 }
})
```

---

<!-- jsdoc property DatasetsPluginOptions.manifest -->

### `manifest`

**Type:** `Partial<PluginManifest>`

Overrides for the plugin's buttons, panels and controls, matched by `id`. See [`PluginDescriptor.manifest`](./plugin-descriptor.md#manifest).
<!-- /jsdoc -->

---

## Dataset configuration

Each entry in the `datasets` array is a data source and how it's rendered. Set one of `geojson`, `dynamicGeoJSON` or `tiles`.

---

<!-- jsdoc property Dataset.id -->

### `id`

**Type:** `string`
**Required**

Unique identifier for the dataset. Used in all method calls.
<!-- /jsdoc -->

---

<!-- jsdoc property Dataset.label -->

### `label`

**Type:** `string`

Name shown in the Layers menu and Key panels.
<!-- /jsdoc -->

---

<!-- jsdoc property Dataset.geojson -->

### `geojson`

**Type:** `string | GeoJSON.FeatureCollection`

GeoJSON source: a URL for remote data, or a `FeatureCollection` for inline data.
<!-- /jsdoc -->

For data that needs authentication headers or viewport-based filtering, use `dynamicGeoJSON` instead.

---

<!-- jsdoc property Dataset.dynamicGeoJSON -->

### `dynamicGeoJSON`

**Type:** `DynamicGeoJSONConfig`

Fetches GeoJSON for the current viewport as the map moves. Use instead of `geojson` for data too large to load at once.
<!-- /jsdoc -->

The plugin calls your API as the map pans and zooms, and evicts features far from the viewport. A feature that's already held is kept as it is when a later fetch returns it again; use [`refreshDataset`](#refreshdatasetdatasetid) to reload changed data.

<!-- jsdoc table DynamicGeoJSONConfig -->

| Property           | Type                                                                                                                                        | Description                                                                                                                                                         |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `url`              | `string`                                                                                                                                    | **Required.** Base URL of the GeoJSON API                                                                                                                           |
| `idProperty`       | `string`                                                                                                                                    | **Required.** Property that uniquely identifies each feature, used to deduplicate features across fetches. A feature without it is identified by its own `id`       |
| `transformRequest` | `(url: string, context: { bbox: number[], zoom: number, dataset: Dataset }) => string \| { url: string, headers?: Record<string, string> }` | Called before each fetch, with the viewport as `[west, south, east, north]`. Return a URL, or a URL and headers, e.g. to add the bbox to the URL and an auth header |
| `maxFeatures`      | `number`                                                                                                                                    | Cap on the features held in memory. Older features outside the viewport are evicted when it's exceeded                                                              |

<!-- /jsdoc -->

**`transformRequest` signature:** `transformRequest(url, { bbox, zoom, dataset })`

| Argument  | Type       | Description                                             |
| --------- | ---------- | ------------------------------------------------------- |
| `url`     | `string`   | The base URL                                            |
| `bbox`    | `number[]` | Current viewport bounds as `[west, south, east, north]` |
| `zoom`    | `number`   | Current map zoom level                                  |
| `dataset` | `Dataset`  | The full dataset configuration                          |

```js
{
  id: 'land-parcels',
  dynamicGeoJSON: {
    url: 'https://example.com/api/parcels',
    idProperty: 'parcel_id',
    transformRequest: (url, { bbox }) => {
      const separator = url.includes('?') ? '&' : '?'
      return {
        url: `${url}${separator}bbox=${bbox.join(',')}`,
        headers: { Authorization: `Bearer ${getToken()}` }
      }
    },
    maxFeatures: 50000
  },
  minZoom: 10,
  style: { stroke: '#d4351c', strokeWidth: 2 }
}
```

---

<!-- jsdoc property Dataset.tiles -->

### `tiles`

**Type:** `string | string[]`

Vector tile URL template, or templates, e.g. `'https://example.com/tiles/{z}/{x}/{y}'`. When set, the dataset uses a vector tile source instead of GeoJSON.
<!-- /jsdoc -->

---

<!-- jsdoc property Dataset.sourceLayer -->

### `sourceLayer`

**Type:** `string`

The layer to render within the vector tile source. Required with `tiles`.
<!-- /jsdoc -->

---

<!-- jsdoc property Dataset.tileMatrixSet -->

### `tileMatrixSet`

**Type:** `{ origin: [number, number], extentAtZoom0: number }`

OpenLayers only. The tile grid the `tiles` are cut on, in EPSG:27700 metres. Defaults to the OS National Grid tile grid, `{ origin: [-238375, 1376256], extentAtZoom0: 1835008 }`.
<!-- /jsdoc -->

It's a square grid where zoom 0 is a single tile and each zoom level splits every tile into four. `origin` is the top-left corner of tile `0/0/0` and `extentAtZoom0` is its width. In the default grid, tile `z/x/y` is OS tile `(z-3)/x/y`. For tiles cut by a PostGIS function with `ST_TileEnvelope`, these are the bounds `ST_MakeEnvelope(-238375, -458752, 1596633, 1376256, 27700)`. MapLibre uses the map's own tile grid: Web Mercator, or the OS National Grid on an `EPSG:27700` map.

```js
tileMatrixSet: {
  origin: [0, 1300000],
  extentAtZoom0: 1300000
}
```

---

<!-- jsdoc property Dataset.idProperty -->

### `idProperty`

**Type:** `string`

Property that uniquely identifies features in a static `geojson` source. Needed for [`setFeatureVisibility`](#setfeaturevisibilityvisible-featureids-scope). For `dynamicGeoJSON`, set it inside that object instead.
<!-- /jsdoc -->

The plugin promotes this property to the underlying engine's feature ID (MapLibre's `promoteId`; OpenLayers' `ol/Feature` id), so feature IDs are stable and come from your data. The IDs you pass to `setFeatureVisibility` must match its values.

```js
// Features have { properties: { parcel_id: 'ABC123', ... } }
{
  id: 'my-parcels',
  geojson: 'https://example.com/api/parcels',
  idProperty: 'parcel_id'
}
```

---

<!-- jsdoc property Dataset.generateIds -->

### `generateIds`

**Type:** `boolean`

MapLibre only. Gives GeoJSON features integer IDs by their position, for `setFeatureVisibility` when the features have no unique property. The IDs reset on every `setData`.
<!-- /jsdoc -->

The IDs are 0-based array indexes, so if your data changes between `setData` calls, the same ID may refer to a different feature. Prefer `idProperty` whenever your data has a stable unique field. With OpenLayers, use `idProperty` instead.

```js
{
  id: 'my-parcels',
  geojson: 'https://example.com/api/parcels',
  generateIds: true
}
```

---

<!-- jsdoc property Dataset.filter -->

### `filter`

**Type:** `FilterExpression`

Only features that match are rendered.
<!-- /jsdoc -->

A MapLibre-style filter expression, applied to the dataset's map layers. The OpenLayers provider evaluates it with its own expression engine.

> [!NOTE]
> OpenLayers' expression parser is stricter than MapLibre's in places — e.g. `in`'s second argument must be a real array (`['literal', [...]]`), where MapLibre also accepts a bare scalar.

```js
filter: ['==', ['get', 'status'], 'active']
```

---

<!-- jsdoc property Dataset.minZoom -->

### `minZoom`

**Type:** `number`
**Default:** `6`

Minimum zoom level at which the dataset is visible.
<!-- /jsdoc -->

---

<!-- jsdoc property Dataset.maxZoom -->

### `maxZoom`

**Type:** `number`
**Default:** `24`

Maximum zoom level at which the dataset is visible.
<!-- /jsdoc -->

---

<!-- jsdoc property Dataset.visible -->

### `visible`

**Type:** `boolean`
**Default:** `true`

Initial visibility of the dataset.
<!-- /jsdoc -->

---

<!-- jsdoc property Dataset.visibleWhen -->

### `visibleWhen`

**Type:** `boolean | { mapStyleId?: string | string[], menu?: Record<string, Array<string | boolean>> }`

Shows the dataset only for some map styles or menu choices. Applies on top of `visible`: both must allow it. Sublayers inherit it.
<!-- /jsdoc -->

An object's conditions must all be met:

| Property     | Description                                                                                                                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mapStyleId` | The current map style's `id` is this, or one of these                                                                                                                                                                                                   |
| `menu`       | For each key, the [menu](./menu.md) plugin's state is one of the listed values. For a radio group, the key is the group's `id` and the values are option `id`s. For a checkbox, the key is the checkbox's own `id` and the values are `true` or `false` |

```js
// Only on the dark basemap
visibleWhen: {
  mapStyleId: 'dark'
}

// Only while the 'period' radio group has 'medieval' or 'roman' selected
visibleWhen: {
  menu: {
    period: ['medieval', 'roman']
  }
}
```

---

<!-- jsdoc property Dataset.showInKey -->

### `showInKey`

**Type:** `boolean`
**Default:** `false`

Shows the dataset in the Key panel, which needs the [map key plugin](./map-key.md#options). Sublayers inherit it.
<!-- /jsdoc -->

The entry shows the dataset's style symbol and label. Set `showInKey: false` on a sublayer to leave it out.

---

<!-- jsdoc property Dataset.showInMenu -->

### `showInMenu`

**Type:** `boolean`
**Default:** `false`

Shows the dataset in the Layers menu, so users can turn it on and off. Sublayers inherit it.
<!-- /jsdoc -->

Set `showInMenu: false` on a sublayer to leave it out.

The Layers button is only shown while at least one dataset or sublayer is in the menu.

---

<!-- jsdoc property Dataset.groupLabel -->

### `groupLabel`

**Type:** `string`

Groups this dataset with others that have the same `groupLabel` in the Layers menu. They're shown as a single collapsible group.
<!-- /jsdoc -->

---

<!-- jsdoc property Dataset.groupId -->

### `groupId`

**Type:** `string`

ID of the dataset's group in the Key panel, used to match [`MapKeyPluginOptions.groups`](./map-key.md#groups) and [`addSymbol`](./map-key.md#addsymbolsymboldefinition) entries. Defaults to the group label (`groupLabel`, else the dataset's `label` for its sublayers) in lower case, with spaces replaced by hyphens. Sublayers inherit it.
<!-- /jsdoc -->

So a dataset labelled `'Land covers'` with sublayers has the group ID `'land-covers'`.

---

<!-- jsdoc property Dataset.style -->

### `style`

**Type:** `DatasetStyle`

How the dataset looks. All style properties must be nested within this object.
<!-- /jsdoc -->

A style that sets none of `stroke`, `fill`, `fillPattern`, `fillPatternSvgContent`, `symbol` or `symbolSvgContent` draws a default red outline (`stroke: '#d4351c'`), described in the key as `'red outline'`. Setting any of them replaces that default, including an empty value such as `stroke: null` or `fill: 'transparent'`. Other properties, such as `strokeWidth` or `opacity`, apply to the default outline. For a sublayer, this applies to its style merged with the parent's.

**Common properties:**

| Property            | Type                               | Description                                           |
| ------------------- | ---------------------------------- | ----------------------------------------------------- |
| `opacity`           | `number`                           | Layer opacity from `0` to `1`                         |
| `symbolDescription` | `string \| Record<string, string>` | Accessible description of the symbol shown in the key |

**Polygon/line properties:**

| Property                     | Type                                       | Description                                                                                                                                                                   |
| ---------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stroke`                     | `string \| Record<string, string> \| null` | Stroke (outline) colour. A colour, or colours keyed by map style id, e.g. `{ outdoor: '#d4351c', dark: '#ffffff' }`                                                           |
| `strokeWidth`                | `number`                                   | Stroke width in pixels. **Default:** `2`                                                                                                                                      |
| `strokeDashArray`            | `number[]`                                 | Dash pattern for the stroke, e.g. `[4, 2]`                                                                                                                                    |
| `fill`                       | `string \| Record<string, string>`         | Fill colour. Use `'transparent'` for no fill. With a fill, the key symbol is a shape; without one it's a line. See [Map Key: Key symbol shape](./map-key.md#key-symbol-shape) |
| `fillPattern`                | `string`                                   | Named fill pattern, e.g. `'diagonal-cross-hatch'`, `'horizontal-hatch'`, `'dot'` or `'vertical-hatch'`                                                                        |
| `fillPatternSvgContent`      | `string`                                   | Raw SVG content for a custom fill pattern                                                                                                                                     |
| `fillPatternForegroundColor` | `string \| Record<string, string>`         | Foreground colour of the fill pattern                                                                                                                                         |
| `fillPatternBackgroundColor` | `string \| Record<string, string>`         | Background colour of the fill pattern                                                                                                                                         |

**Symbol (point) properties:**

Setting `symbol` or `symbolSvgContent` renders the dataset as a point layer instead of a polygon/line layer.

Each is documented in full in [Symbol Config](../api/symbol-config.md), under a `symbol` prefix here to distinguish them from the polygon/line properties in the same style object:

| Property                | Symbol Config property                                                                     |
| ----------------------- | ------------------------------------------------------------------------------------------ |
| `symbol`                | [`symbol`](../api/symbol-config.md#symbol)                                                 |
| `symbolSvgContent`      | [`svgContent`](../api/symbol-config.md#svgcontent)                                         |
| `symbolViewBox`         | [`viewBox`](../api/symbol-config.md#viewbox)                                               |
| `symbolAnchor`          | [`anchor`](../api/symbol-config.md#anchor)                                                 |
| `symbolSize`            | [`size`](../api/symbol-config.md#size)                                                     |
| `symbolBackgroundColor` | [`backgroundColor`](../api/symbol-config.md#backgroundcolor)                               |
| `symbolForegroundColor` | [`foregroundColor`](../api/symbol-config.md#foregroundcolor)                               |
| `symbolHaloWidth`       | Stroke width of the symbol's halo, in SVG units. Not currently documented in Symbol Config |
| `symbolGraphic`         | [`graphic`](../api/symbol-config.md#graphic)                                               |

They follow the same resolution order and support style-keyed colour objects in the same way as markers.

Any other `symbol*` property fills the [custom token](../api/symbol-config.md#custom-tokens) named after it without the prefix, so `symbolAccentColor` fills `{{accentColor}}`, on the map and in the key. Custom tokens are inherited by sublayers and can be changed with `setStyle`.

`haloColor`, `selectedColor` and `activeColor` are not settable here — they are basemap-level properties set on [`MapStyleConfig`](../api/map-style-config.md).

`symbolDescription` only affects how an entry looks in the Key panel — see [Map Key: Key display properties](./map-key.md#key-display-properties) for details.

```js
// Polygon/line dataset
style: {
  stroke: { outdoor: '#d4351c', dark: '#ffffff' },
  strokeWidth: 2,
  fill: 'rgba(212,53,28,0.1)',
  symbolDescription: { outdoor: 'Red outline' }
}

// Point dataset — registered symbol with colour overrides
style: {
  symbol: 'pin',
  symbolBackgroundColor: '#1d70b8',
  symbolForegroundColor: '#ffffff'
}

// Point dataset — style-keyed colours for multi-basemap support
style: {
  symbol: 'pin',
  symbolBackgroundColor: { outdoor: '#1d70b8', dark: '#5694ca' }
}

// Point dataset — custom inline SVG
style: {
  symbolSvgContent: '<circle cx="19" cy="19" r="12" fill="{{backgroundColor}}"/>',
  symbolViewBox: '0 0 38 38',
  symbolAnchor: [0.5, 0.5],
  symbolBackgroundColor: '#1d70b8'
}

// Point dataset — custom inline SVG with a custom token
style: {
  symbolSvgContent: '<circle cx="19" cy="19" r="12" fill="{{backgroundColor}}" stroke="{{accentColor}}"/>',
  symbolViewBox: '0 0 38 38',
  symbolBackgroundColor: '#1d70b8',
  symbolAccentColor: { outdoor: '#ffdd00', dark: '#f47738' }
}
```

---

<!-- jsdoc property Dataset.sublayers -->

### `sublayers`

**Type:** `Sublayer[]`

Rules that partition the dataset into visually distinct groups of features. Each sublayer is rendered as its own map layer.
<!-- /jsdoc -->

Sublayer styles merge over the parent's — the sublayer wins on any property it sets. Rendering type is driven by the merged result: `symbol` > `fillPattern`/`fill` > `stroke`.

#### `Sublayer` properties

<!-- jsdoc table Sublayer -->

| Property     | Type               | Description                                                                    |
| ------------ | ------------------ | ------------------------------------------------------------------------------ |
| `id`         | `string`           | **Required.** Unique identifier within the dataset                             |
| `label`      | `string`           | Name shown in the Layers menu and Key panels                                   |
| `filter`     | `FilterExpression` | Which of the dataset's features belong to this sublayer                        |
| `style`      | `DatasetStyle`     | Style overrides, merged over the dataset's style                               |
| `showInKey`  | `boolean`          | Shows this sublayer in the Key panel. Inherits from the dataset when not set   |
| `showInMenu` | `boolean`          | Shows this sublayer in the Layers menu. Inherits from the dataset when not set |

<!-- /jsdoc -->

**Polygon/line example:**

```js
{
  id: 'field-parcels',
  label: 'Field parcels',
  geojson: parcelsData,
  showInKey: true,
  showInMenu: true,
  sublayers: [
    {
      id: 'active',
      label: 'Active parcels',
      filter: ['==', ['get', 'status'], 'active'],
      style: {
        stroke: '#00703c',
        fill: 'rgba(0,112,60,0.1)',
        symbolDescription: 'Green outline'
      }
    },
    {
      id: 'inactive',
      label: 'Inactive parcels',
      filter: ['==', ['get', 'status'], 'inactive'],
      style: {
        stroke: '#d4351c',
        fillPattern: 'diagonal-cross-hatch',
        fillPatternForegroundColor: '#d4351c'
      }
    }
  ]
}
```

**Symbol (point) example — scheduled monuments by type:**

Here the parent defines the shared symbol shape; each sublayer only overrides what differs.

```js
{
  id: 'scheduled-monuments',
  geojson: scheduledMonumentsData,
  showInKey: true,
  showInMenu: true,
  style: { symbol: 'square' },
  sublayers: [
    {
      id: 'prehistoric',
      label: 'Prehistoric sites',
      filter: ['==', ['get', 'type'], 'prehistoric'],
      style: { symbolBackgroundColor: '#0f7a52' }
    },
    {
      id: 'roman',
      label: 'Roman sites',
      filter: ['==', ['get', 'type'], 'roman'],
      style: { symbolBackgroundColor: '#54319f' }
    },
    {
      id: 'medieval',
      label: 'Medieval sites',
      filter: ['==', ['get', 'type'], 'medieval'],
      style: { symbolBackgroundColor: '#ca357c' }
    }
  ]
}
```

---

## Methods

Methods are called on the plugin instance after the `datasets:ready` event.

The API follows a consistent pattern: the primary value is the first argument, with an optional scope object as the second argument. Omitting the scope applies the operation globally where supported.

---

<!-- jsdoc method addDataset -->

### `addDataset(dataset)`

Add a dataset to the map. Call it after the `datasets:ready` event.

| Argument  | Type      | Description                                                                        |
| --------- | --------- | ---------------------------------------------------------------------------------- |
| `dataset` | `Dataset` | The dataset to add. Accepts the same properties as the `datasets` option's entries |

<!-- /jsdoc -->

```js
interactiveMap.on('datasets:ready', () => {
  datasetsPlugin.addDataset({
    id: 'new-layer',
    geojson: 'https://example.com/api/features',
    minZoom: 10,
    style: { stroke: '#0000ff' }
  })
})
```

---

<!-- jsdoc method removeDataset -->

### `removeDataset(datasetId)`

Remove a dataset from the map.

| Argument    | Type     | Description                 |
| ----------- | -------- | --------------------------- |
| `datasetId` | `string` | ID of the dataset to remove |

<!-- /jsdoc -->

```js
datasetsPlugin.removeDataset('my-parcels')
```

---

<!-- jsdoc method setDatasetVisibility expand=scope -->

### `setDatasetVisibility(visible, scope?)`

Show or hide datasets, a dataset or a sublayer. Without a scope, it applies to all datasets.

Showing a dataset with sublayers keeps hidden any sublayers that were hidden on their own before the dataset was hidden.

| Argument           | Type      | Description                                                                                         |
| ------------------ | --------- | --------------------------------------------------------------------------------------------------- |
| `visible`          | `boolean` | `true` to show, `false` to hide                                                                     |
| `scope.datasetId`  | `string`  | Optional. ID of the dataset. Where it's optional, leaving it out applies the method to all datasets |
| `scope.sublayerId` | `string`  | Optional. ID of a sublayer of the dataset, to target only that sublayer                             |

<!-- /jsdoc -->

```js
// Global — all datasets
datasetsPlugin.setDatasetVisibility(false)
datasetsPlugin.setDatasetVisibility(true)

// Single dataset
datasetsPlugin.setDatasetVisibility(false, { datasetId: 'my-parcels' })

// Single sublayer
datasetsPlugin.setDatasetVisibility(false, {
  datasetId: 'my-parcels',
  sublayerId: 'active'
})
```

---

<!-- jsdoc method setFeatureVisibility -->

### `setFeatureVisibility(visible, featureIds, scope)`

Show or hide features in a dataset without removing them from its source. The IDs are matched against the dataset's `idProperty` values, or the features' own `id` when it has none.

The dataset needs `idProperty` or `generateIds: true` for features to be matched. A warning is logged if it has neither.

| Argument          | Type                      | Description                           |
| ----------------- | ------------------------- | ------------------------------------- |
| `visible`         | `boolean`                 | `true` to show, `false` to hide       |
| `featureIds`      | `Array<string \| number>` | IDs of the features to show or hide   |
| `scope.datasetId` | `string`                  | ID of the dataset the features are in |

<!-- /jsdoc -->

```js
// Dataset configured with idProperty: 'parcel_id'
datasetsPlugin.setFeatureVisibility(false, ['ABC123', 'DEF456'], {
  datasetId: 'my-parcels'
})

// Show previously hidden features
datasetsPlugin.setFeatureVisibility(true, ['ABC123'], {
  datasetId: 'my-parcels'
})
```

---

<!-- jsdoc method setStyle expand=scope -->

### `setStyle(style, scope)`

Change the style of a dataset or sublayer. Only the properties given are changed. A sublayer keeps inheriting every other property from its dataset.

For symbol datasets, pass `symbol` or any other `symbol*` property to change the symbol.

| Argument           | Type           | Description                                                                               |
| ------------------ | -------------- | ----------------------------------------------------------------------------------------- |
| `style`            | `DatasetStyle` | Style properties to change. Accepts the same properties as a dataset's `style`            |
| `scope.datasetId`  | `string`       | ID of the dataset. Where it's optional, leaving it out applies the method to all datasets |
| `scope.sublayerId` | `string`       | Optional. ID of a sublayer of the dataset, to target only that sublayer                   |

<!-- /jsdoc -->

```js
// Polygon/line dataset
datasetsPlugin.setStyle(
  { stroke: '#0000ff', strokeWidth: 3 },
  { datasetId: 'my-parcels' }
)

// Sublayer — polygon
datasetsPlugin.setStyle(
  {
    stroke: '#00703c',
    fillPattern: 'diagonal-cross-hatch',
    fillPatternForegroundColor: '#00703c'
  },
  { datasetId: 'my-parcels', sublayerId: 'active' }
)

// Sublayer — symbol colour override
datasetsPlugin.setStyle(
  { symbolBackgroundColor: '#912b88' },
  { datasetId: 'flood-warnings', sublayerId: 'severe' }
)
```

---

<!-- jsdoc method getStyle expand=scope -->

### `getStyle(scope)`

Get the current style of a dataset or sublayer.

**Returns:** `DatasetStyle | null`. The style, or `null` if the dataset or sublayer isn't found.

| Argument           | Type     | Description                                                                               |
| ------------------ | -------- | ----------------------------------------------------------------------------------------- |
| `scope.datasetId`  | `string` | ID of the dataset. Where it's optional, leaving it out applies the method to all datasets |
| `scope.sublayerId` | `string` | Optional. ID of a sublayer of the dataset, to target only that sublayer                   |

<!-- /jsdoc -->

```js
// Dataset style
const style = datasetsPlugin.getStyle({ datasetId: 'my-parcels' })

// Sublayer style
const style = datasetsPlugin.getStyle({
  datasetId: 'my-parcels',
  sublayerId: 'active'
})
```

---

<!-- jsdoc method setOpacity expand=scope -->

### `setOpacity(opacity, scope?)`

Set the opacity of a dataset or sublayer, or the global opacity without a scope. Safe to call on every change of a slider: it doesn't remove and re-add layers.

| Argument           | Type     | Description                                                                                         |
| ------------------ | -------- | --------------------------------------------------------------------------------------------------- |
| `opacity`          | `number` | From `0` (transparent) to `1` (fully opaque)                                                        |
| `scope.datasetId`  | `string` | Optional. ID of the dataset. Where it's optional, leaving it out applies the method to all datasets |
| `scope.sublayerId` | `string` | Optional. ID of a sublayer of the dataset, to target only that sublayer                             |

<!-- /jsdoc -->

```js
// Global — all datasets
datasetsPlugin.setOpacity(0.5)

// Single dataset
datasetsPlugin.setOpacity(0.5, { datasetId: 'my-parcels' })

// Single sublayer
datasetsPlugin.setOpacity(0.5, {
  datasetId: 'my-parcels',
  sublayerId: 'active'
})
```

---

<!-- jsdoc method getOpacity expand=scope -->

### `getOpacity(scope?)`

Get the opacity of a dataset or sublayer, or the global opacity without a scope, e.g. to set a slider's starting value. The global opacity is `1` until it's set.

**Returns:** `number | null`. The opacity, or `null` if the dataset or sublayer isn't found.

| Argument           | Type     | Description                                                                                         |
| ------------------ | -------- | --------------------------------------------------------------------------------------------------- |
| `scope.datasetId`  | `string` | Optional. ID of the dataset. Where it's optional, leaving it out applies the method to all datasets |
| `scope.sublayerId` | `string` | Optional. ID of a sublayer of the dataset, to target only that sublayer                             |

<!-- /jsdoc -->

```js
// Global — read back after setOpacity() for slider initialisation
const opacity = datasetsPlugin.getOpacity()

// Single dataset
const opacity = datasetsPlugin.getOpacity({ datasetId: 'my-parcels' })

// Single sublayer
const opacity = datasetsPlugin.getOpacity({
  datasetId: 'my-parcels',
  sublayerId: 'active'
})
```

---

<!-- jsdoc method setData -->

### `setData(geojson, scope)`

Replace the GeoJSON data of a dataset. Has no effect on vector tile or `dynamicGeoJSON` datasets: use [`refreshDataset`](#refreshdatasetdatasetid) to reload a `dynamicGeoJSON` one.

| Argument          | Type                        | Description                              |
| ----------------- | --------------------------- | ---------------------------------------- |
| `geojson`         | `GeoJSON.FeatureCollection` | The new data                             |
| `scope.datasetId` | `string`                    | ID of the dataset to replace the data of |

<!-- /jsdoc -->

```js
datasetsPlugin.setData(
  { type: 'FeatureCollection', features: [...] },
  { datasetId: 'my-parcels' }
)
```

---

<!-- jsdoc method refreshDataset -->

### `refreshDataset(datasetId)`

Reload a `dynamicGeoJSON` dataset: clear the features it holds and fetch the current viewport again. Use it when the data behind the API has changed, as features already held aren't replaced by later fetches. Has no effect on other datasets.

| Argument    | Type     | Description                 |
| ----------- | -------- | --------------------------- |
| `datasetId` | `string` | ID of the dataset to reload |

<!-- /jsdoc -->

```js
datasetsPlugin.refreshDataset('land-parcels')
```

---

<!-- jsdoc method setGlobals -->

### `setGlobals(values)`

Set state that applies across all datasets. Currently only `opacityMode`, which sets how the global opacity and each dataset's opacity combine:

- `'dataset'`: each dataset uses its own `style.opacity`, and the global opacity is ignored
- `'global'`: every dataset uses the global opacity, ignoring their own
- `'multiply'`: each dataset's opacity is multiplied by the global opacity

An invalid `opacityMode` is ignored, with a warning.

| Argument             | Type                                  | Description                                               |
| -------------------- | ------------------------------------- | --------------------------------------------------------- |
| `values.opacityMode` | `'dataset' \| 'global' \| 'multiply'` | How the global opacity and each dataset's opacity combine |

<!-- /jsdoc -->

```js
datasetsPlugin.setGlobals({ opacityMode: 'multiply' })
```

---

## Events

Subscribe to events using `interactiveMap.on()`.

---

### `datasets:ready`

Emitted once all datasets have been initialised and rendered on the map.

**Payload:** None

```js
interactiveMap.on('datasets:ready', () => {
  console.log('Datasets are ready')
  // Safe to call API methods from here
  const style = datasetsPlugin.getStyle({ datasetId: 'my-parcels' }) // unchanged — scope object
})
```
