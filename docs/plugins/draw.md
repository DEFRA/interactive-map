# Draw Plugin

<!-- jsdoc-source plugins/draw/src -->

The draw plugin lets users draw and edit points, lines and polygons on the map. They can place vertices by click, tap or keyboard, and snap to existing map layers. Shapes are checked as they're built. Polygons can also be split and merged.

Hooks let you add your own checks at each stage: as vertices are placed, as the shape changes, and when it's finished. Use them to apply your own rules, help users fix or review their shapes, and attach your own data.

It works the same with `@defra/interactive-map` (MapLibre) and `@defra/interactive-map-openlayers`.

> [!NOTE]
> `@defra/interactive-map-esri` has a separate draw plugin, imported the same way, with limited features. It only draws and edits polygons, and doesn't support the options, validation or most of the methods below. See [Esri draw plugin](#esri-draw-plugin).

## ESM usage

```js
import createDrawPlugin from '@defra/interactive-map/plugins/draw'

const drawPlugin = createDrawPlugin()

const interactiveMap = new InteractiveMap('map', {
  plugins: [drawPlugin]
})

interactiveMap.on('map:ready', () => {
  interactiveMap.addButton('drawPolygon', {
    label: 'Draw polygon',
    onClick: () => drawPlugin.newPolygon(crypto.randomUUID())
  })
})
```

## UMD usage

Copy the entire `plugins/draw/dist/umd/` directory to `/your-assets-path/plugins/draw/umd/`. The plugin loads the rest of its files when it's used, so all files in the directory must be served from the same location. Then add the script tag:

```html
<script defer src="/your-assets-path/plugins/draw/umd/index.js"></script>
```

```js
const drawPlugin = defra.drawPlugin()

const interactiveMap = new defra.InteractiveMap('map', {
  plugins: [drawPlugin]
})
```

> [!NOTE]
> **GOV.UK Prototype Kit** — skip the copy step. All files are served automatically. Use this path instead:
>
> ```html
> <script
>   defer
>   src="/plugin-assets/%40defra%2Finteractive-map/plugins/draw/dist/umd/index.js"
> ></script>
> ```

## Options

Options are passed to the factory function when creating the plugin.

---

<!-- jsdoc property DrawPluginOptions.snapLayers -->

### `snapLayers`

**Type:** `string[]`

Vector tile source-layer names to snap vertices to. They depend on your basemap style. When set, a Snap button lets users turn snapping on and off. Can be overridden for each draw or edit.
<!-- /jsdoc -->

There's no universal default, so check your style's vector tile sources for the source-layer names to use. The example below (`'OS/TopographicArea_1/Agricultural Land'`) is specific to an Ordnance Survey basemap style. The Snap button appears in the top row. To override the layers, pass `snapLayers` to `newPolygon`, `newLine`, `newPoint`, `editFeature` or `split`.

```js
createDrawPlugin({
  snapLayers: [
    'OS/TopographicArea_1/Agricultural Land',
    'OS/TopographicLine/Building Outline'
  ]
})
```

---

<!-- jsdoc property DrawPluginOptions.snapMinZoom -->

### `snapMinZoom`

**Type:** `number`

The lowest zoom snapping works at. Below it, the Snap button is disabled.
<!-- /jsdoc -->

Use it to only snap at the zooms where the snap layers are shown. The user's on/off choice is kept. When the user has snap on and zooms below it during a draw or edit, a hint tells them to zoom in. While the button is disabled, the same text is its tooltip and is read by screen readers with the button.

```js
createDrawPlugin({
  snapLayers: ['OS/TopographicLine/Field Boundary'],
  snapMinZoom: 16
})
```

---

<!-- jsdoc property DrawPluginOptions.snapZoomInHintText -->

### `snapZoomInHintText`

**Type:** `string`
**Default:** `'Zoom in to use snap'`

Hint shown when the user zooms below [`snapMinZoom`](#snapminzoom) with snap on. It's also read with the Snap button while it's disabled.
<!-- /jsdoc -->

---

<!-- jsdoc property DrawPluginOptions.onGeometryPreview -->

### `onGeometryPreview`

**Type:** `OnGeometryPreview`

Synchronous check while a shape is drawn or dragged, and before a vertex is placed. Can be overridden per call. See [`onGeometryPreview`](#ongeometrypreviewevent).
<!-- /jsdoc -->

---

<!-- jsdoc property DrawPluginOptions.onGeometryChange -->

### `onGeometryChange`

**Type:** `OnGeometryChange`

Check after each change to a shape. Can return a Promise, so the shape can be checked against a service. Can be overridden per call. See [`onGeometryChange`](#ongeometrychangeevent-context).
<!-- /jsdoc -->

---

<!-- jsdoc property DrawPluginOptions.onGeometryFinish -->

### `onGeometryFinish`

**Type:** `OnGeometryFinish`

Check when a shape is finished. Can return a Promise. Can be overridden per call. See [`onGeometryFinish`](#ongeometryfinishevent-context).
<!-- /jsdoc -->

---

### Colour and size overrides

> [!NOTE]
> Each colour accepts a plain colour string or a style-keyed object (e.g. `{ light: '#1d70b8', dark: '#ffffff' }`).

<!-- jsdoc table DrawPluginOptions include=shapeStroke,shapeFill,strokeWidth,editStroke,editFill,editVertex,editMidpoint,editActive,editHalo,invalidStroke,splitValid,splitInvalid,snapVertex,snapEdge,snapRadius -->

| Property        | Type                               | Description                                                                                     |
| --------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------- |
| `shapeStroke`   | `string \| Record<string, string>` | Stroke colour of a shape that isn't being drawn or edited, when the feature has none of its own |
| `shapeFill`     | `string \| Record<string, string>` | Fill colour of a shape that isn't being drawn or edited, when the feature has none of its own   |
| `strokeWidth`   | `number`                           | Default stroke width in pixels. **Default:** `2`                                                |
| `editStroke`    | `string \| Record<string, string>` | Stroke colour of the shape being drawn or edited                                                |
| `editFill`      | `string \| Record<string, string>` | Fill colour of the shape being drawn or edited                                                  |
| `editVertex`    | `string \| Record<string, string>` | Colour of placed, unselected vertex handles                                                     |
| `editMidpoint`  | `string \| Record<string, string>` | Colour of the midpoint handles used to insert a vertex on an edge                               |
| `editActive`    | `string \| Record<string, string>` | Colour of the selected vertex handle                                                            |
| `editHalo`      | `string \| Record<string, string>` | Colour of the halo behind vertex and midpoint handles                                           |
| `invalidStroke` | `string \| Record<string, string>` | Stroke colour of the dashed outline shown while the shape fails validation                      |
| `splitValid`    | `string \| Record<string, string>` | Colour of the split line while it would make a valid split                                      |
| `splitInvalid`  | `string \| Record<string, string>` | Colour of the split line while it wouldn't make a valid split                                   |
| `snapVertex`    | `string \| Record<string, string>` | Colour of the snap indicator over a vertex                                                      |
| `snapEdge`      | `string \| Record<string, string>` | Colour of the snap indicator over an edge                                                       |
| `snapRadius`    | `number`                           | Snap tolerance in pixels. **Default:** `12`                                                     |

<!-- /jsdoc -->

```js
createDrawPlugin({
  shapeStroke: { light: '#1d70b8', dark: '#5694ca' },
  editStroke: '#0b0c0c',
  strokeWidth: 3,
  snapRadius: 16
})
```

---

<!-- jsdoc property DrawPluginOptions.manifest -->

### `manifest`

**Type:** `Partial<PluginManifest>`

Overrides for the plugin's buttons, panels and controls, matched by `id`. See [`PluginDescriptor.manifest`](./plugin-descriptor.md#manifest).
<!-- /jsdoc -->

## Validation

Every change is checked against the built-in rules, then against your own callbacks if you set them.

### Built-in rules

| Rule              | Description                                                                                                                        |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Minimum vertices  | A polygon needs 3 vertices and a line 2 before it can be finished                                                                  |
| Self-intersection | A polygon that crosses itself can't be finished. A vertex that would make the drawn path cross itself is rejected and never placed |
| Non-zero area     | A flat polygon, with all its vertices in a line, can't be finished                                                                 |

While a rule fails, the shape has a dashed outline.

### Callbacks

| Callback                                             | Description                                                                                                |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| [`onGeometryPreview`](#ongeometrypreviewevent)       | Live checks while a shape is drawn or dragged, and before a vertex is placed. Must answer straight away    |
| [`onGeometryChange`](#ongeometrychangeevent-context) | After each change. Can return a Promise. The latest result enables or disables Done                        |
| [`onGeometryFinish`](#ongeometryfinishevent-context) | When a shape is finished. Can return a Promise. Decides whether the shape is created, or the edit finishes |

#### Setting the callbacks

Set them at plugin level, `createDrawPlugin({ onGeometryPreview, onGeometryChange, onGeometryFinish })`, or per call in the options of `newPolygon`, `newLine`, `newPoint` and `editFeature`. Each per-call callback replaces only its plugin-level equivalent for that session. The others still apply. To do more than one thing on a change, call each from one callback.

They aren't used by `split`, `merge`, `addFeature`, `setStyle` or `setProperties`.

#### What they return

| Value                 | Description                                                                                                                                                                                                      |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `true`                | Valid                                                                                                                                                                                                            |
| `undefined`           | Valid                                                                                                                                                                                                            |
| `false`               | Invalid, with no reason shown                                                                                                                                                                                    |
| `result.valid`        | Whether the shape is valid                                                                                                                                                                                       |
| `result.reason`       | Why the shape is invalid. Shown as a hint and sent with [`draw:geometryinvalid`](#drawgeometryinvalid)                                                                                                           |
| `result.announcement` | Read out by screen readers instead of draw's own message. When it's set, `reason` isn't shown as a hint, so you can show it yourself. From `onGeometryPreview`, it's only read out for a rejected vertex         |
| `result.properties`   | Properties to add to the finished shape. `onGeometryFinish` only, on a passing result. See [Adding properties to the finished shape](#adding-properties-to-the-finished-shape)                                   |
| `result.reopen`       | `true` to reopen a new shape in edit mode, valid, instead of creating it. `onGeometryFinish` only, on a passing result for phase `'create'`. See [Reopening a shape that passes](#reopening-a-shape-that-passes) |

#### What they receive

| Property            | Description                                                                                                                                                                                         |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `event.feature`     | The shape being checked, as a GeoJSON feature                                                                                                                                                       |
| `event.phase`       | Why the callback was called. See each callback below                                                                                                                                                |
| `event.mode`        | The draw mode: `'draw_polygon'`, `'draw_line'`, `'draw_point'`, `'edit_vertex'` or `'edit_point'`                                                                                                   |
| `event.vertexIndex` | The vertex being placed or changed. Only on `'place'`, and on a `'change'` to a single vertex                                                                                                       |
| `event.numVertices` | How many vertices have been placed, not counting the one following the pointer. Only on `'preview'`                                                                                                 |
| `event.detail`      | The `detail` passed to [`recheckGeometry`](#recheckgeometrydetail). Only on `'recheck'`                                                                                                             |
| `context.signal`    | An `AbortSignal`, aborted when a newer change is checked or the session ends. A result for an aborted check is ignored. Pass it to `fetch` to cancel the request. Not passed to `onGeometryPreview` |
| `context.revision`  | A number that increases with every check. Not passed to `onGeometryPreview`                                                                                                                         |

#### Debouncing

Debouncing and timeouts are up to you. Waiting on `signal` gives a debounce that cancels itself when the shape changes again:

```js
const wait = (ms, signal) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(signal.reason)
      },
      { once: true }
    )
  })

createDrawPlugin({
  onGeometryPreview: (event) => ({
    valid: isEastOfWalesBorder(event.feature.geometry),
    reason: 'Points must be placed east of the England/Wales border'
  }),
  onGeometryChange: async ({ feature }, { signal }) => {
    infoPanel.update(measureArea(feature))
    await wait(300, signal)
    const response = await fetch('/api/boundary-checks', {
      method: 'POST',
      body: JSON.stringify(feature),
      signal
    })
    return response.json() // { valid, reason }
  }
})
```

## `onGeometryPreview(event)`

**Signature:** `onGeometryPreview(event) => result`

Called while a shape is drawn or dragged (phase `'preview'`), and before a vertex is placed (phase `'place'`), where an invalid result rejects the vertex. Must answer straight away: a Promise counts as valid. It runs on every frame of a drag, so keep it quick.

| Phase       | When                                                                                                                                   |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `'preview'` | While a shape is drawn or dragged. Drives the dashed outline and the Add point button. While editing, it also enables or disables Done |
| `'place'`   | Before a vertex is placed by a click, tap, <kbd>Enter</kbd> or Add point. An invalid result rejects the vertex                         |

Use it for rules about a single vertex, such as where the first point can go. `onGeometryChange` isn't called until the shape has its minimum number of vertices.

## `onGeometryChange(event, context)`

**Signature:** `onGeometryChange(event, context) => result | Promise<result>`

Called after each change to a shape, once the built-in rules pass. Only the result for the latest change counts. Can return a Promise, e.g. to check the shape with a service.

| Phase           | When                                                                                                     |
| --------------- | -------------------------------------------------------------------------------------------------------- |
| `'change'`      | The shape changed, including with [`setGeometry`](#setgeometrygeometry) or undo                          |
| `'edit-start'`  | `editFeature` opened the shape                                                                           |
| `'recheck'`     | [`recheckGeometry`](#recheckgeometrydetail) was called                                                   |
| `'create'`      | Only without `onGeometryFinish`. A new shape was finished without a passing result, such as a new point  |
| `'edit-finish'` | Only without `onGeometryFinish`, when the last result set `recheckOnFinish`. Done was pressed on an edit |

If it fails, throws or rejects, the shape can't be finished: call `recheckGeometry()` to retry. If the shape is finished while a check is running, draw waits for the result.

While a check is running, Done stays as the last result of `onGeometryChange` or `onGeometryFinish` left it: disabled if that result failed, otherwise enabled. When `editFeature` opens a shape, Done is disabled until its `'edit-start'` check passes.

## `onGeometryFinish(event, context)`

**Signature:** `onGeometryFinish(event, context) => result | Promise<result>`

Called when a shape is finished (phase `'create'`) or Done is pressed on an edit (phase `'edit-finish'`), to check the whole shape once. Can return a Promise. A passing result can add `properties` to the shape, or `reopen` a new shape in edit mode. Without it, finishing uses the latest `onGeometryChange` result. If `onGeometryChange` already checks the shape with your service, you don't need `onGeometryFinish`.

| Phase           | When                              |
| --------------- | --------------------------------- |
| `'create'`      | A new shape or point was finished |
| `'edit-finish'` | Done was pressed on an edit       |

Draw waits for the result. A new shape that fails, or passes with [`reopen`](#reopening-a-shape-that-passes), reopens in edit mode ([`draw:reopened`](#drawreopened)), where Undo starts empty and Cancel discards it. An edit that fails stays open. If the latest `onGeometryChange` result failed, the shape can't be finished, so `onGeometryFinish` isn't called. If an `onGeometryChange` check is still running when the shape is finished, it's cancelled and `onGeometryFinish` decides.

This updates a panel on every change, and validates the shape once it's finished:

```js
createDrawPlugin({
  // Returns nothing, so every change counts as valid
  onGeometryChange: ({ feature }, { signal }) => {
    contextPanel.update(feature, { signal })
  },
  onGeometryFinish: ({ feature }, { signal }) =>
    validateWithService(feature, { signal })
})
```

Don't `await` the panel update. `onGeometryChange` would then be pending until the panel replies: a slow reply is announced as "Checking shape", and finishing the shape cancels it.

#### Adding properties to the finished shape

A passing result can include `properties` to store with the shape, such as what the check found. Draw adds them before the shape is created or the edit finishes, so they're in [`draw:created`](#drawcreated) and [`draw:edited`](#drawedited). They follow the same rules as [`setProperties`](#setpropertiesfeatureid-properties).

```js
createDrawPlugin({
  onGeometryFinish: async ({ feature }, { signal }) => {
    try {
      return await validateWithService(feature, { signal })
    } catch {
      // Let the user finish, but record that the shape wasn't checked
      return {
        valid: true,
        properties: { drawRules: { checked: false, reason: 'error' } }
      }
    }
  }
})
```

Keep them under one key of your own, such as `drawRules`, so they don't clash with other properties. `properties` is ignored on a failing result, and from `onGeometryPreview` and `onGeometryChange`.

#### Reopening a shape that passes

A passing result for a new shape can include `reopen: true`, to show the user something before the shape is created, such as suggestions, without blocking it. The shape reopens in edit mode with Done enabled, and [`draw:reopened`](#drawreopened) is sent with `status: 'valid'`.

Pressing Done on the unchanged shape creates it from that same result, including its `properties`, without calling `onGeometryFinish` again. If the user changes the shape first, `onGeometryFinish` is called with phase `'edit-finish'`.

```js
createDrawPlugin({
  onGeometryFinish: async ({ feature, phase }) =>
    phase === 'create' && hasSuggestions(feature)
      ? {
          valid: true,
          reopen: true,
          announcement: '1 suggestion for your shape. Check the issues panel'
        }
      : { valid: true }
})
```

`reopen` is ignored on a failing result, which reopens the shape anyway, on `'edit-finish'`, and from `onGeometryPreview` and `onGeometryChange`.

## Methods

Methods are called on the plugin instance. `newPolygon`, `newLine`, `newPoint`, `editFeature`, `addFeature`, `setStyle`, `setProperties`, `deleteFeature`, `split`, `merge`, `setGeometry` and `recheckGeometry` all need `mapProvider.draw` to be ready — call them after [`draw:ready`](#drawready).

---

<!-- jsdoc method newPolygon expand=options -->

### `newPolygon(featureId, options?)`

Start drawing a new polygon. Needs the plugin to be ready: call it after `draw:ready`.

| Argument                    | Type                               | Description                                                                                             |
| --------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `featureId`                 | `string`                           | ID to give the finished feature                                                                         |
| `options.snapLayers`        | `string[]`                         | Optional. Overrides the plugin-level `snapLayers` for this session                                      |
| `options.onGeometryPreview` | `OnGeometryPreview`                | Optional. Replaces the plugin-level `onGeometryPreview` for this session. See [Validation](#validation) |
| `options.onGeometryChange`  | `OnGeometryChange`                 | Optional. Replaces the plugin-level `onGeometryChange` for this session. See [Validation](#validation)  |
| `options.onGeometryFinish`  | `OnGeometryFinish`                 | Optional. Replaces the plugin-level `onGeometryFinish` for this session. See [Validation](#validation)  |
| `options.stroke`            | `string \| Record<string, string>` | Optional. Stroke colour for this shape                                                                  |
| `options.fill`              | `string \| Record<string, string>` | Optional. Fill colour for this shape                                                                    |
| `options.strokeWidth`       | `number`                           | Optional. Stroke width in pixels for this shape                                                         |
| `options.properties`        | `Record<string, unknown>`          | Optional. Custom GeoJSON properties to set on the finished feature                                      |

<!-- /jsdoc -->

```js
drawPlugin.newPolygon(crypto.randomUUID(), {
  stroke: '#e6c700',
  fill: 'rgba(255, 221, 0, 0.1)'
})
```

---

<!-- jsdoc method newLine -->

### `newLine(featureId, options?)`

Start drawing a new line. Takes the same options as `newPolygon`. Needs the plugin to be ready: call it after `draw:ready`.

| Argument    | Type              | Description                                |
| ----------- | ----------------- | ------------------------------------------ |
| `featureId` | `string`          | ID to give the finished feature            |
| `options`   | `NewShapeOptions` | Optional. The same options as `newPolygon` |

<!-- /jsdoc -->

```js
drawPlugin.newLine(crypto.randomUUID(), {
  stroke: { outdoor: '#99704a', dark: '#ffffff' },
  strokeWidth: 6
})
```

---

<!-- jsdoc method newPoint expand=options -->

### `newPoint(featureId, options?)`

Start drawing a new point. Unlike `newPolygon` and `newLine`, the point is created as soon as it's placed: there's no Done step. Points with no symbol options use the plugin's default marker.

| Argument                        | Type                               | Description                                                                                             |
| ------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `featureId`                     | `string`                           | ID to give the finished feature                                                                         |
| `options.snapLayers`            | `string[]`                         | Optional. Overrides the plugin-level `snapLayers` for this session                                      |
| `options.onGeometryPreview`     | `OnGeometryPreview`                | Optional. Replaces the plugin-level `onGeometryPreview` for this session. See [Validation](#validation) |
| `options.onGeometryChange`      | `OnGeometryChange`                 | Optional. Replaces the plugin-level `onGeometryChange` for this session. See [Validation](#validation)  |
| `options.onGeometryFinish`      | `OnGeometryFinish`                 | Optional. Replaces the plugin-level `onGeometryFinish` for this session. See [Validation](#validation)  |
| `options.properties`            | `Record<string, unknown>`          | Optional. Custom GeoJSON properties to set on the finished feature                                      |
| `options.symbol`                | `string`                           | Optional. Built-in symbol id: `'pin'`, `'circle'`, `'square'`, `'hexagon'`, `'triangle'` or `'diamond'` |
| `options.symbolSvgContent`      | `string`                           | Optional. Custom SVG markup, used instead of `symbol`                                                   |
| `options.symbolBackgroundColor` | `string \| Record<string, string>` | Optional. Symbol background colour                                                                      |
| `options.symbolForegroundColor` | `string \| Record<string, string>` | Optional. Symbol foreground colour                                                                      |
| `options.symbolGraphic`         | `string`                           | Optional. The symbol's inner graphic: a built-in name or SVG path data                                  |
| `options.symbolHaloWidth`       | `number`                           | Optional. Symbol halo width                                                                             |
| `options.symbolViewBox`         | `string`                           | Optional. SVG `viewBox`, for use with `symbolSvgContent`                                                |
| `options.symbolAnchor`          | `[number, number]`                 | Optional. Normalised `[x, y]` anchor point                                                              |
| `options.symbolSize`            | `'small' \| 'medium' \| 'large'`   | Optional. Symbol size. See [Symbol Config](../api/symbol-config.md#size)                                |

<!-- /jsdoc -->

These mirror [MarkerOptions](../api/marker-config.md#markeroptions)' `symbol`-family properties (prefixed with `symbol` here to sit alongside other feature properties) — see [Symbol Config](../api/symbol-config.md) for the full resolution order and SVG token structure.

```js
drawPlugin.newPoint(crypto.randomUUID(), {
  symbol: 'pin',
  symbolBackgroundColor: { outdoor: '#d4351c', dark: '#ff6b6b' }
})
```

---

<!-- jsdoc method editFeature expand=options -->

### `editFeature(featureId, options?)`

Open an existing feature in edit mode: vertex editing for a `Polygon` or `LineString`, or dragging for a `Point`.

**Returns:** `boolean`. `false`, without doing anything, if the feature doesn't exist or the plugin isn't ready. Check it before assuming the edit session started.

| Argument                    | Type                | Description                                                                                             |
| --------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------- |
| `featureId`                 | `string`            | ID of the feature to edit                                                                               |
| `options.snapLayers`        | `string[]`          | Optional. Overrides the plugin-level `snapLayers` for this session                                      |
| `options.onGeometryPreview` | `OnGeometryPreview` | Optional. Replaces the plugin-level `onGeometryPreview` for this session. See [Validation](#validation) |
| `options.onGeometryChange`  | `OnGeometryChange`  | Optional. Replaces the plugin-level `onGeometryChange` for this session. See [Validation](#validation)  |
| `options.onGeometryFinish`  | `OnGeometryFinish`  | Optional. Replaces the plugin-level `onGeometryFinish` for this session. See [Validation](#validation)  |

<!-- /jsdoc -->

```js
const editSuccess = drawPlugin.editFeature(selectedFeatureId)
if (!editSuccess) {
  return
}
```

---

<!-- jsdoc method addFeature expand=feature -->

### `addFeature(feature)`

Add a `Point`, `LineString` or `Polygon` feature to the map without a draw session, e.g. to load existing shapes on `draw:ready`. A feature saved from [`draw:created`](#drawcreated) or [`draw:edited`](#drawedited) keeps its style in `properties`, so it can be added back as it is. A feature with a missing or unsupported geometry is ignored, with a warning.

| Argument              | Type                                                     | Description                                                                                                              |
| --------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `feature.id`          | `string`                                                 | Feature ID                                                                                                               |
| `feature.type`        | `'Feature'`                                              | Optional. GeoJSON type. **Default:** `'Feature'`                                                                         |
| `feature.geometry`    | `GeoJSON.Point \| GeoJSON.LineString \| GeoJSON.Polygon` | A `Point`, `LineString` or `Polygon` geometry                                                                            |
| `feature.stroke`      | `string \| Record<string, string>`                       | Optional. Stroke colour (`LineString` and `Polygon`). Replaces any stroke colours in `properties`                        |
| `feature.fill`        | `string \| Record<string, string>`                       | Optional. Fill colour (`Polygon`). Replaces any fill colours in `properties`                                             |
| `feature.strokeWidth` | `number`                                                 | Optional. Stroke width in pixels (`LineString` and `Polygon`). Replaces any stroke widths in `properties`                |
| `feature.properties`  | `Record<string, unknown>`                                | Optional. GeoJSON properties. A `Point`'s symbol properties go here (see [`newPoint`](#newpointfeatureid-options) above) |

<!-- /jsdoc -->

```js
interactiveMap.on('draw:ready', () => {
  drawPlugin.addFeature({
    id: 'test1234',
    type: 'Feature',
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-2.879, 54.709],
          [-2.877, 54.708],
          [-2.875, 54.708],
          [-2.879, 54.709]
        ]
      ]
    },
    stroke: 'rgba(0,112,60,1)',
    fill: 'rgba(0,112,60,0.2)',
    strokeWidth: 2
  })

  drawPlugin.addFeature({
    id: 'monument1',
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [-2.878, 54.709] },
    properties: { symbol: 'square', symbolBackgroundColor: '#28a197' }
  })
})
```

---

<!-- jsdoc method setStyle -->

### `setStyle(featureId, styleChanges?)`

Change a feature's style: its `stroke`, `fill` and `strokeWidth` or, for a point, its symbol properties (see [`newPoint`](#newpointfeatureid-options) above). Only the properties given are changed. Setting `stroke`, `fill` or `strokeWidth` replaces all of its values, including colours set for each map style.

**Returns:** `boolean`. `false` if the feature doesn't exist.

| Argument       | Type               | Description                                                                                                                                                                   |
| -------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `featureId`    | `string`           | ID of the feature to change                                                                                                                                                   |
| `styleChanges` | `DrawStyleChanges` | Optional. The style properties to change: any mix of `stroke`, `fill`, `strokeWidth`, or the `symbol`-family properties listed under [`newPoint`](#newpointfeatureid-options) |

<!-- /jsdoc -->

So `setStyle(id, { stroke: '#d4351c' })` shows the new colour in every map style. Colours for each style are stored as properties named after the style, such as `strokeDark` for a style with the ID `dark`, so avoid giving your own properties names like these.

```js
drawPlugin.setStyle('monument1', {
  symbolBackgroundColor: { outdoor: '#1d70b8', dark: '#4c9ed9' }
})
```

---

<!-- jsdoc method setProperties -->

### `setProperties(featureId, properties?)`

Add or change a feature's own properties, such as details from a form. They're kept on the feature, so later [`draw:edited`](#drawedited) events include them, and cancelling an edit keeps them.

New values replace old ones with the same name, and objects are replaced, not merged. `undefined` values are skipped, and `null` is kept, to clear a property. Style and draw's internal properties are ignored, with a warning: use [`setStyle`](#setstylefeatureid-stylechanges) for style.

**Returns:** `boolean`. `false` if the feature doesn't exist.

| Argument     | Type                      | Description                           |
| ------------ | ------------------------- | ------------------------------------- |
| `featureId`  | `string`                  | ID of the feature to change           |
| `properties` | `Record<string, unknown>` | Optional. Properties to add or change |

<!-- /jsdoc -->

```js
detailsForm.addEventListener('submit', () => {
  drawPlugin.setProperties('field-1', {
    name: form.name.value,
    landUse: form.landUse.value
  })
})
```

---

<!-- jsdoc method deleteFeature -->

### `deleteFeature(featureIds)`

Remove one or more features from the map.

| Argument     | Type                 | Description                                         |
| ------------ | -------------------- | --------------------------------------------------- |
| `featureIds` | `string \| string[]` | ID of the feature to remove, or IDs of the features |

<!-- /jsdoc -->

```js
drawPlugin.deleteFeature('test1234')
drawPlugin.deleteFeature(['test1234', 'test5678'])
```

---

<!-- jsdoc method split -->

### `split(featureId, options?)`

Start drawing a line across a polygon to split it in two. It always snaps to the polygon's own outline, as well as any `snapLayers`.

Splitting doesn't change the map: it doesn't remove the polygon or add the two new ones. Listen for [`draw:split`](#drawsplit), then call `deleteFeature` and `addFeature` yourself.

| Argument             | Type       | Description                                                            |
| -------------------- | ---------- | ---------------------------------------------------------------------- |
| `featureId`          | `string`   | ID of the polygon to split                                             |
| `options.snapLayers` | `string[]` | Optional. More layers to snap to, as well as the polygon's own outline |

<!-- /jsdoc -->

```js
drawPlugin.split(selectedFeatureId)

interactiveMap.on('draw:split', (event) => {
  drawPlugin.deleteFeature([event.originalFeatureId])
  event.featureCollection.features.forEach((feature, index) => {
    drawPlugin.addFeature({
      id: `${event.originalFeatureId}-${index === 0 ? 'a' : 'b'}`,
      type: feature.type,
      geometry: feature.geometry,
      properties: feature.properties
    })
  })
})
```

---

<!-- jsdoc method merge -->

### `merge(featureIds)`

Merge contiguous polygons into one.

Like `split`, merging doesn't change the map. Use the returned feature, or listen for [`draw:merge`](#drawmerge), then call `deleteFeature` and `addFeature` yourself.

**Returns:** `GeoJSON.Feature | null`. The merged feature, or `null` if the polygons can't be merged, e.g. because they aren't contiguous.

| Argument     | Type       | Description                  |
| ------------ | ---------- | ---------------------------- |
| `featureIds` | `string[]` | IDs of the polygons to merge |

<!-- /jsdoc -->

```js
drawPlugin.merge(selectedFeatureIds)

interactiveMap.on('draw:merge', (event) => {
  drawPlugin.deleteFeature(event.originalFeatureIds)
  drawPlugin.addFeature({
    id: event.originalFeatureIds[0],
    type: event.feature.type,
    geometry: event.feature.geometry,
    properties: event.feature.properties
  })
})
```

---

<!-- jsdoc method setGeometry -->

### `setGeometry(geometry)`

Replace the shape in the current edit session, e.g. with a corrected boundary from a service. The change can be undone, and is checked like any other change, with phase `'change'`.

**Returns:** `boolean`. `false`, without doing anything, outside an edit session or when the geometry type differs from the shape's.

| Argument   | Type                                                     | Description                                                  |
| ---------- | -------------------------------------------------------- | ------------------------------------------------------------ |
| `geometry` | `GeoJSON.Point \| GeoJSON.LineString \| GeoJSON.Polygon` | The new geometry, of the same type as the shape being edited |

<!-- /jsdoc -->

```js
drawPlugin.setGeometry(correctedBoundary)
```

---

<!-- jsdoc method recheckGeometry -->

### `recheckGeometry(detail?)`

Call `onGeometryChange` again for the current shape, unchanged, with phase `'recheck'`. Use it when the answer may have changed without the shape changing, e.g. after the user chooses to ignore a warning, or to retry a check that failed.

**Returns:** `boolean`. `false`, without doing anything, outside a draw or edit session, or before the shape has been checked.

| Argument | Type      | Description                                                                                            |
| -------- | --------- | ------------------------------------------------------------------------------------------------------ |
| `detail` | `unknown` | Optional. Passed to `onGeometryChange` as `event.detail`, e.g. to tell an ignored warning from a retry |

<!-- /jsdoc -->

```js
const ignoredWarnings = new Set()

let warnings = []

createDrawPlugin({
  onGeometryChange: async ({ feature, detail }, { signal }) => {
    // Ignoring a warning reuses the last answer; anything else, including a retry, asks again
    if (detail?.reason !== 'ignore') {
      warnings = await checkBoundary(feature, { signal })
    }
    return {
      valid: warnings.every((warning) => ignoredWarnings.has(warning.id))
    }
  }
})

const onIgnoreWarning = (warning) => {
  ignoredWarnings.add(warning.id)
  drawPlugin.recheckGeometry({ reason: 'ignore' })
}

const onRetry = () => drawPlugin.recheckGeometry({ reason: 'retry' })
```

---

## Application mode

While drawing or editing, the plugin sets the `'draw'` [application mode](../api.md#setapplicationmodeid-options), which gives the interface over to drawing: every button, panel and control, in every slot, is hidden except draw's own and these defaults:

```js
;['mapStyles', 'mapControls', 'scaleBar']
```

Everything reappears as it was when the draw or edit mode ends. Hidden items stay mounted, so open panels keep their state and scroll position, and modal panels are never hidden. The app root also gets the class `im-o-app--mode-draw`.

Adjust it with the [`applicationModes`](../api.md#applicationmodes) option, keyed by the mode id. For example, to also keep search and a control of your own, and hide the scale bar:

```js
new InteractiveMap('map', {
  applicationModes: {
    draw: { include: ['search', 'myControl'], exclude: ['scaleBar'] }
  }
})
```

Or set `draw: false` when every button on the map is deliberate — for example a single-task map that goes straight into editing a shape — so nothing is hidden.

> [!NOTE]
> The mode only changes the interface. Other plugins' own behaviour keeps running while their buttons are hidden, so disable any that shouldn't respond while drawing.

> [!IMPORTANT]
> If you use the [interact plugin](interact.md), disable it while drawing or editing. Otherwise map clicks select features as well as placing points, and both plugins show and hide the same crosshair. Call `interactPlugin.disable()` on [`draw:started`](#drawstarted) and [`draw:editstart`](#draweditstart), and `interactPlugin.enable()` on [`draw:created`](#drawcreated), [`draw:edited`](#drawedited) and [`draw:cancelled`](#drawcancelled).

## Buttons and keyboard shortcuts

The plugin registers its own toolbar buttons automatically — Cancel, Add point and Done in the actions bar, plus Undo, Snap and Delete point in the middle of the top row — which show and enable themselves based on the current draw/edit state. You don't need to render these yourself; augment them with your own trigger buttons (e.g. "Draw polygon", "Draw line") the way the [Draw tools example](../examples/draw-tools.mdx) does.

> [!NOTE]
> While drawing, a crosshair marks where the next point is placed. On touch, it's shown with the Add point button. Keyboard users get the crosshair and press <kbd>Enter</kbd> to add a point. Opening the map controls shows the crosshair and Add point button for every input type. Edit modes don't use the crosshair: vertices and midpoints are selected directly.

| Shortcut                                                                               | Action                        |
| -------------------------------------------------------------------------------------- | ----------------------------- |
| <kbd>Enter</kbd>                                                                       | Add point (draw)              |
| <kbd>Spacebar</kbd>                                                                    | Select nearest point (edit)   |
| <kbd>Option</kbd>/<kbd>Alt</kbd> + <kbd>↑</kbd>/<kbd>↓</kbd>/<kbd>←</kbd>/<kbd>→</kbd> | Select adjacent point (edit)  |
| <kbd>↑</kbd>/<kbd>↓</kbd>/<kbd>←</kbd>/<kbd>→</kbd>                                    | Move point (edit)             |
| <kbd>Shift</kbd> + <kbd>↑</kbd>/<kbd>↓</kbd>/<kbd>←</kbd>/<kbd>→</kbd>                 | Nudge point, fine step (edit) |
| <kbd>Delete</kbd>                                                                      | Delete point (edit)           |
| <kbd>Command</kbd>/<kbd>Ctrl</kbd> + <kbd>Z</kbd>                                      | Undo                          |

A selected edit vertex also claims the map's [`enableMapControls`](../api.md#enablemapcontrols) D-pad, if enabled, so it can be nudged with the on-screen directional buttons as well as the keyboard.

## Events

Subscribe to events using `interactiveMap.on()`.

---

### `draw:ready`

Emitted once the draw plugin has initialised. Safe to call API methods from here.

**Payload:** None

---

### `draw:started`

Emitted when `newPolygon`, `newLine`, or `newPoint` starts a new draw session.

**Payload:**

| Property            | Description                                                                  |
| ------------------- | ---------------------------------------------------------------------------- |
| `payload.mode`      | **Type:** `'draw_polygon' \| 'draw_line' \| 'draw_point'`<br />The draw mode |
| `payload.featureId` | **Type:** `string`<br />ID of the new feature                                |

---

### `draw:editstart`

Emitted when `editFeature` opens an existing feature for editing.

**Payload:**

| Property            | Description                                                                                   |
| ------------------- | --------------------------------------------------------------------------------------------- |
| `payload.mode`      | **Type:** `'edit_polygon' \| 'edit_line' \| 'edit_point'`<br />The kind of shape being edited |
| `payload.featureId` | **Type:** `string`<br />ID of the feature being edited                                        |

---

### `draw:created`

Emitted when a new shape finishes drawing and passes its checks. Also fires for a new shape that was reopened in edit mode ([`draw:reopened`](#drawreopened)) and then finished — from the caller's perspective it's still a creation, not an edit.

**Payload:** the finished `GeoJSON.Feature`

---

### `draw:edited`

Emitted when an existing feature finishes an edit session (via `editFeature`).

**Payload:** the edited `GeoJSON.Feature`

---

### `draw:reopened`

Emitted when a new shape is finished and reopens in edit mode: because its check failed, or because a passing `onGeometryFinish` result asked to reopen it (see [Reopening a shape that passes](#reopening-a-shape-that-passes)). See [Validation](#validation).

**Payload:**

| Property          | Description                                                                                                                                                           |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `payload.feature` | **Type:** `GeoJSON.Feature`<br />The reopened shape                                                                                                                   |
| `payload.status`  | **Type:** `'valid' \| 'invalid' \| 'error'`<br />`'valid'` if a passing result asked to reopen it, `'invalid'` if the check failed, `'error'` if it threw or rejected |
| `payload.reason`  | **Type:** `string \| null`<br />Why the check failed, or `null` if it passed or the result gave no reason                                                             |

---

### `draw:cancelled`

Emitted when the Cancel button is pressed during a draw or edit session. Cancelling a new shape that's waiting on its check, or has reopened in edit mode, removes it from the map. Also emitted when a new session starts while a finished shape is still waiting on its check, which discards it.

**Payload:** the feature being drawn/edited at the time of cancellation

---

### `draw:updated`

Emitted after a committed vertex operation (add/move/insert/delete) while editing. It isn't emitted while a new shape is being drawn. To keep a panel up to date while drawing and editing, use [`onGeometryChange`](#ongeometrychangeevent-context).

**Payload:** the updated `GeoJSON.Feature`

---

### `draw:vertexselection`

Emitted when the selected vertex changes in edit mode.

**Payload:**

| Property              | Description                                                                   |
| --------------------- | ----------------------------------------------------------------------------- |
| `payload.index`       | **Type:** `number`<br />The selected vertex, or `-1` when nothing is selected |
| `payload.numVertices` | **Type:** `number`<br />How many vertices the shape has                       |

---

### `draw:interfacetypechange`

Emitted when the input device changes mid-session (e.g. switching from mouse to touch and panning via the Move control) — sync your own `interfaceType` state from this if you're tracking it independently.

**Payload:**

| Property                | Description                                                                   |
| ----------------------- | ----------------------------------------------------------------------------- |
| `payload.interfaceType` | **Type:** `'mouse' \| 'touch' \| 'keyboard'`<br />The input device now in use |

---

### `draw:geometryinvalid`

Emitted whenever a check — a built-in rule, a placement rejected by `onGeometryPreview`, or an invalid result from `onGeometryChange` for the latest change — fails. Not emitted for the `'edit-start'` check of a feature that was already invalid. The `reason` is also shown as a hint toast, unless the result has its own `announcement`, or the shape simply hasn't reached its minimum vertex count yet. See [Validation](#validation).

**Payload:**

| Property              | Description                                                                                                                                          |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `payload.feature`     | **Type:** `GeoJSON.Feature`<br />The shape that failed the check                                                                                     |
| `payload.reason`      | **Type:** `string`<br />Why the check failed                                                                                                         |
| `payload.source`      | **Type:** `'rules' \| 'callback'`<br />`'rules'` for a built-in rule, `'callback'` for `onGeometryPreview`, `onGeometryChange` or `onGeometryFinish` |
| `payload.phase`       | **Type:** `string`<br />The phase of the check that failed. See [Validation](#validation)                                                            |
| `payload.mode`        | **Type:** `string`<br />The draw mode                                                                                                                |
| `payload.vertexIndex` | **Type:** `number`<br />The vertex involved, when there is one                                                                                       |

---

### `draw:add`

Emitted after `addFeature` adds a feature to the map.

**Payload:** the added `GeoJSON.Feature`

---

### `draw:delete`

Emitted after `deleteFeature` removes a feature.

**Payload:**

| Property            | Description                                                                 |
| ------------------- | --------------------------------------------------------------------------- |
| `payload.featureId` | **Type:** `string \| string[]`<br />The ID or IDs passed to `deleteFeature` |

---

### `draw:stylechange`

Emitted after `setStyle` updates a feature's style.

**Payload:**

| Property             | Description                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `payload.featureId`  | **Type:** `string`<br />ID of the updated feature                                                                                                |
| `payload.properties` | **Type:** `Object`<br />The style properties that changed. A removed colour is `null`, so you can merge this into your saved copy of the feature |

---

### `draw:propertieschange`

Emitted after `setProperties` updates a feature's properties.

**Payload:**

| Property             | Description                                              |
| -------------------- | -------------------------------------------------------- |
| `payload.featureId`  | **Type:** `string`<br />ID of the updated feature        |
| `payload.properties` | **Type:** `Object`<br />The properties that were changed |

---

### `draw:split`

Emitted when `split` computes a successful split.

**Payload:**

| Property                    | Description                                                           |
| --------------------------- | --------------------------------------------------------------------- |
| `payload.originalFeatureId` | **Type:** `string`<br />ID of the polygon that was split              |
| `payload.featureCollection` | **Type:** `GeoJSON.FeatureCollection`<br />The two resulting polygons |

---

### `draw:merge`

Emitted when `merge` computes a successful merge.

**Payload:**

| Property                     | Description                                                    |
| ---------------------------- | -------------------------------------------------------------- |
| `payload.originalFeatureIds` | **Type:** `string[]`<br />IDs of the polygons that were merged |
| `payload.feature`            | **Type:** `GeoJSON.Feature`<br />The merged polygon            |

```js
interactiveMap.on('draw:created', (feature) => {
  console.log('New feature drawn:', feature.id)
})

interactiveMap.on('draw:geometryinvalid', ({ reason }) => {
  console.log('Validation failed:', reason)
})
```

## Esri draw plugin

`@defra/interactive-map-esri` has its own draw plugin, built on the ArcGIS `SketchViewModel`. It draws and edits a single polygon at a time, with Done and Cancel buttons. It takes no options of its own apart from [`manifest`](#manifest), and has no snapping, validation callbacks, split or merge.

### Methods

<!-- jsdoc summary plugins/draw-es/src/api/newPolygon.js#newPolygon,plugins/draw-es/src/api/editFeature.js#editFeature,plugins/draw-es/src/api/addFeature.js#addFeature,plugins/draw-es/src/api/deleteFeature.js#deleteFeature -->

| Method                                  | Description                                                                                                                        |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `newPolygon(featureId)`                 | Start drawing a new polygon with this ID. When it's finished, it opens for reshaping until Done is pressed                         |
| `editFeature(featureId)`                | Reshape a polygon already added to the map, zooming to it                                                                          |
| `addFeature(feature, simplifyOptions?)` | Add a polygon `GeoJSON.Feature` to the map. Returns `{ success: boolean }`: `success` is `false` if the geometry couldn't be drawn |
| `deleteFeature(featureId)`              | Remove a polygon, ending any draw or edit                                                                                          |

<!-- /jsdoc -->

### Events

| Event            | Payload                                                           |
| ---------------- | ----------------------------------------------------------------- |
| `draw:ready`     | None                                                              |
| `draw:created`   | The new polygon, as a `GeoJSON.Feature`, when it's first finished |
| `draw:updated`   | The polygon, as a `GeoJSON.Feature`, after each reshape           |
| `draw:done`      | `{ newFeature }`: the finished polygon, as a `GeoJSON.Feature`    |
| `draw:cancelled` | None. The polygon is put back as it was                           |
| `draw:add`       | The feature passed to `addFeature`                                |
| `draw:delete`    | `{ featureId }`                                                   |
