# MapStyleConfig

<!-- jsdoc-source src/types.js -->

Configuration for a map style (basemap appearance).

## Properties

---

<!-- jsdoc property MapStyleConfig.id -->

### `id`

**Type:** `string`

Unique identifier for the style. Used to reference the style programmatically.
<!-- /jsdoc -->

---

<!-- jsdoc property MapStyleConfig.type -->

### `type`

**Type:** `'vector' | 'raster' | 'wms' | 'ogc-vt'`

Tile layer type: how the map provider builds the basemap source. When omitted, the standard Mapbox GL vector tile path is used.

- `'vector'` — standard Mapbox GL vector tile path. `url` should point to a Mapbox GL style document.
- `'raster'` — XYZ raster tile source. `url` should be a tile URL template with `{x}`, `{y}`, `{z}` placeholders.
- `'wms'` — WMS raster tile source. `url` should be the WMS service endpoint and `params` should provide the WMS request parameters.
- `'ogc-vt'` — OGC API - Tiles vector tile source. `url` should point to an OGC style endpoint that returns a Mapbox GL style document.

<!-- /jsdoc -->

> [!NOTE]
> This property is only relevant when using the **OpenLayers provider**. The ESRI and MapLibre providers always use the standard Mapbox GL vector tile format and ignore this property.

---

<!-- jsdoc property MapStyleConfig.renderMode -->

### `renderMode`

**Type:** `'hybrid' | 'vector'`

Sets the render mode on the OpenLayers `VectorTileLayer`. When omitted, OpenLayers defaults to `'hybrid'`.

- `'hybrid'` (default) — polygon and line elements are rendered as images, so pixels are scaled during zoom animations. Point symbols and texts are accurately rendered as vectors and can stay upright on rotated views, but get lifted above all polygon and line elements.
- `'vector'` — everything is rendered as vectors and the original render order is maintained. Use this mode for improved performance and visual experience on vector tile layers with not too many rendered features (e.g. for highlighting a subset of features of another layer with the same source).

<!-- /jsdoc -->

> [!NOTE]
> This property is only relevant when using the **OpenLayers provider** with vector tile styles (standard or `'ogc-vt'`). It is ignored for raster styles and by other providers.

```js
// Standard vector tile
{
  id: 'outdoor',
  url: 'https://raw.githubusercontent.com/OrdnanceSurvey/OS-Vector-Tile-API-Stylesheets/main/OS_VTS_27700_Outdoor.json',
  renderMode: 'vector'
}

// OGC vector tile
{
  id: 'outdoor-ngd',
  type: 'ogc-vt',
  url: 'https://api.os.uk/maps/vector/ngd/ota/v1/collections/ngd-base/styles/27700?key=YOUR_API_KEY',
  renderMode: 'vector'
}
```

---

<!-- jsdoc property MapStyleConfig.url -->

### `url`

**Type:** `string`
**Required**

URL for the style. For the default vector tile path and `'ogc-vt'`, a URL that returns a Mapbox GL style document (Mapbox Style Specification). For `'raster'`, an XYZ tile URL template with `{x}`, `{y}` and `{z}` placeholders. For `'wms'`, the WMS service endpoint (the GetMap URL).
<!-- /jsdoc -->

```js
// OS Vector Tile API — Outdoor (EPSG:27700)
{
  url: 'https://raw.githubusercontent.com/OrdnanceSurvey/OS-Vector-Tile-API-Stylesheets/main/OS_VTS_27700_Outdoor.json'
}
```

> [!NOTE]
> The **OpenLayers provider** supports three additional URL forms via the `type` property.
>
> ```js
> // type 'ogc-vt' — OS NGD OGC API - Tiles, Outdoor (EPSG:27700)
> {
>   type: 'ogc-vt',
>   url: 'https://api.os.uk/maps/vector/ngd/ota/v1/collections/ngd-base/styles/27700?key=YOUR_API_KEY'
> }
>
> // type 'raster' — OS Maps API, Raster Outdoor (EPSG:27700)
> {
>   type: 'raster',
>   url: 'https://api.os.uk/maps/raster/v1/zxy/Outdoor_27700/{z}/{x}/{y}.png?key=YOUR_API_KEY'
> }
>
> // type 'wms' — APGB aerial imagery via Getmapping WMS (EPSG:27700)
> {
>   type: 'wms',
>   url: 'https://www.getmapping.com/GmWMS/YOUR_MEMBER_GUID/ApgbBng.wmsx',
>   params: { LAYERS: 'APGB_Latest_UK_125mm' }
> }
> ```

---

<!-- jsdoc property MapStyleConfig.params -->

### `params`

**Type:** `Record<string, string>`

WMS request parameters. Passed directly to the OpenLayers `TileWMS` source. Most WMS GetMap requests should include `LAYERS`.
<!-- /jsdoc -->

> [!NOTE]
> This property is only relevant when using the **OpenLayers provider** with `type: 'wms'`. It is ignored by other providers and by other `type` values.

```js
{
  type: 'wms',
  url: 'https://www.getmapping.com/GmWMS/YOUR_MEMBER_GUID/ApgbBng.wmsx',
  params: { LAYERS: 'APGB_Latest_UK_125mm' }
}
```

---

<!-- jsdoc property MapStyleConfig.extent -->

### `extent`

**Type:** `[number, number, number, number]`

Bounding box `[minX, minY, maxX, maxY]` in EPSG:27700 — the units the OpenLayers provider's tile grid is built in. When set, no tiles outside this area are requested, avoiding failed tile requests where the basemap has no coverage. Omit to request tiles across the whole tile grid regardless of real coverage (the default). Only limits which tiles are _requested_ — panning and zooming outside the extent is unaffected.
<!-- /jsdoc -->

> [!NOTE]
> This property is only relevant when using the **OpenLayers provider** with `type: 'raster'`. A bare XYZ tile URL template has no capabilities document to determine real coverage from, so the consumer configuring the style must supply it directly. It is ignored by other providers and by other `type` values.

```js
{
  type: 'raster',
  url: 'https://api.os.uk/maps/raster/v1/zxy/Outdoor_27700/{z}/{x}/{y}.png?key=YOUR_API_KEY',
  extent: [-238375, 0, 700000, 1300000] // OS National Grid coverage
}
```

---

<!-- jsdoc property MapStyleConfig.label -->

### `label`

**Type:** `string`

Display label for the style.
<!-- /jsdoc -->

---

<!-- jsdoc property MapStyleConfig.appColorScheme -->

### `appColorScheme`

**Type:** `'light' | 'dark'`

Colour scheme for the app UI chrome — panels, buttons, and controls. Set to `'dark'` when the surrounding UI should use the dark theme to complement the basemap. Independent of `mapColorScheme`; for example an aerial basemap might use `mapColorScheme: 'dark'` while keeping `appColorScheme` unset (light panels).
<!-- /jsdoc -->

---

<!-- jsdoc property MapStyleConfig.mapColorScheme -->

### `mapColorScheme`

**Type:** `'light' | 'dark'`

Colour scheme for elements rendered on top of the map. Sets the default values of `haloColor`, `selectedColor`, `activeColor`, and `foregroundColor` when those are not explicitly provided. Set to `'dark'` when the basemap is dark (e.g. night or aerial) so that overlays remain legible against it.
<!-- /jsdoc -->

- `'light'` (default) — dark overlays (`#0b0c0c`) on a light basemap, white halo
- `'dark'` — light overlays (`#ffffff`) on a dark or aerial basemap, dark halo

---

<!-- jsdoc property MapStyleConfig.backgroundColor -->

### `backgroundColor`

**Type:** `string`

CSS background colour. Allows the viewport background to match the background layer of the style, preventing flash of incorrect colour during load.
<!-- /jsdoc -->

---

<!-- jsdoc property MapStyleConfig.attribution -->

### `attribution`

**Type:** `string`

Attribution text for the map style.
<!-- /jsdoc -->

---

<!-- jsdoc property MapStyleConfig.showAttributionOnMobile -->

### `showAttributionOnMobile`

**Type:** `boolean`

Attribution is hidden on mobile by default, to save space. Some basemap providers' terms require it to remain visible on all devices — set this to `true` to keep it visible on mobile for this style.
<!-- /jsdoc -->

---

<!-- jsdoc property MapStyleConfig.logo -->

### `logo`

**Type:** `string`

URL to logo image.
<!-- /jsdoc -->

---

<!-- jsdoc property MapStyleConfig.logoAltText -->

### `logoAltText`

**Type:** `string`

Alt text for the logo image.
<!-- /jsdoc -->

---

<!-- jsdoc property MapStyleConfig.thumbnail -->

### `thumbnail`

**Type:** `string`

URL to thumbnail image. Used in style switcher UI.
<!-- /jsdoc -->

---

<!-- jsdoc property MapStyleConfig.haloColor -->

### `haloColor`

**Type:** `string`

Halo colour for elements rendered on top of the map (e.g. symbol outlines). Provides contrast between overlay elements and the map background.
<!-- /jsdoc -->

Falls back to the `mapColorScheme` default when not set (`#ffffff` for light, `#0b0c0c` for dark). Injected as the `--map-overlay-halo-color` CSS custom property.

---

<!-- jsdoc property MapStyleConfig.selectedColor -->

### `selectedColor`

**Type:** `string`

Theme colour for committed selection — used by map overlay components to indicate a selected feature.
<!-- /jsdoc -->

Falls back to the `mapColorScheme` default when not set (`#0b0c0c` for light, `#ffffff` for dark). Injected as the `--map-overlay-selected-color` CSS custom property.

---

<!-- jsdoc property MapStyleConfig.activeColor -->

### `activeColor`

**Type:** `string`

Theme colour for the active (keyboard cursor) focus ring — shown on the item currently under the keyboard cursor, whether or not it is committed to the selection.
<!-- /jsdoc -->

Falls back to `#ffdd00` (GOV.UK yellow) for both light and dark schemes when not set.

---

<!-- jsdoc property MapStyleConfig.foregroundColor -->

### `foregroundColor`

**Type:** `string`

Foreground colour for elements rendered on top of the map (e.g. text or iconography in overlay controls).
<!-- /jsdoc -->

Falls back to the `mapColorScheme` default when not set (`#0b0c0c` for light, `#ffffff` for dark). Injected as the `--map-overlay-foreground-color` CSS custom property.
