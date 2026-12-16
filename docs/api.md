# API reference

<!-- jsdoc-source src/InteractiveMap/InteractiveMap.js -->
<!-- jsdoc-source src/types.js -->

**InteractiveMap** is a customisable mapping interface, designed for specific use cases and with a focus on accessibiity. It is provided as a high-level API that works in conjunction with a mapping framework such as MapLibre. Alternative mapping frameworks are catered for through the development of a custom provider.

The `InteractiveMap` object represents an instance of an InteractiveMap on your page. It emits events and provides methods that allow you to programmatically modify the map and trigger behaviour as users interact with it.

You create an instance of a InteractiveMap by specifying a `container` and `options` in the `constructor`. An InteractiveMap is then initialized on the page and returns an instance of an InteractiveMap object.

## Getting started <!-- no-sidebar -->

For installation and setup instructions, see the [Getting started](./getting-started.md) guide.

## Constructor

```js
const interactiveMap = new InteractiveMap(container, options)
```

> [!NOTE]
> UMD Usage: Replace InteractiveMap with defra.InteractiveMap if using pre-built scripts in the `<head>` tag. The rest of the code is identical.

Parameters:

### `container`

**Type:** `string`
**Required**

The `id` of a container element where the map will be rendered.

---

### `options`

**Type:** `Object`

Configuration object specifying map provider, map style, behaviour, and other settings. See Options below.

> [!NOTE]
> In addition to the options below, any option supported by your map engine can be passed and will be forwarded to the provider constructor. See your map provider's documentation for available options (e.g., [MapLibre MapOptions](https://maplibre.org/maplibre-gl-js/docs/API/type-aliases/MapOptions/)).

---

## Options

---

<!-- jsdoc property InteractiveMapConfig.appColorScheme -->

### `appColorScheme`

**Type:** `'light' | 'dark'`
**Default:** `'light'`

Colour scheme used by the application. Determines the colours of panels, buttons and controls.
<!-- /jsdoc -->

| Possible values             |
| :-------------------------- |
| **'light'** _(default)_     |
| Uses a light colour scheme. |
| **'dark'**                  |
| Uses a dark colour scheme.  |

---

<!-- jsdoc property InteractiveMapConfig.applicationModes -->

### `applicationModes`

**Type:** `Record<string, ApplicationModeOptions | false>`

Adjusts plugins' [application modes](#setapplicationmodeid-options), or defines your own, keyed by mode id. Plugins document the modes they set — for example the [draw plugin](./plugins/draw.md#application-mode) sets `'draw'` while drawing or editing. Your settings apply whenever that mode is current, whoever sets it.
<!-- /jsdoc -->

Each mode's value is either:

- **an object**, with either or both of:
  - `include` — for a plugin's mode, adds items to what it shows (including any a plugin excluded). For your own mode, makes it take over the interface: only these items stay visible.
  - `exclude` — hides items.
- **`false`** — turns the mode off entirely, so it adds no class and hides nothing.

Ids name buttons, panels and controls, and don't need to exist yet — an item you add later with [`addControl`](#addcontrolid-config) or similar is picked up when it appears.

```js
new InteractiveMap('map', {
  applicationModes: {
    draw: { include: ['search', 'shapeDimensions'], exclude: ['scaleBar'] }
  }
})
```

Or, when every item on your map is deliberate (e.g. a single-task map that goes straight into editing a shape), turn a mode off so it hides nothing and adds no class:

```js
new InteractiveMap('map', {
  applicationModes: {
    draw: false
  }
})
```

---

<!-- jsdoc property InteractiveMapConfig.autoColorScheme -->

### `autoColorScheme`

**Type:** `boolean`
**Default:** `false`

Whether to automatically determine the colour scheme based on the user's system preferences.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.backAndContinue -->

### `backAndContinue`

**Type:** `{ backLabel?: string, continueLabel?: string, continueEnabledWhen?: (context: { pluginStates: Record<string, PluginStateValues>, mapState: MapState }) => boolean } | null`
**Default:** `null`

Shows Back and/or Continue navigation buttons in the actions bar when the map is fullscreen. Intended for multi-step journey flows where the map is one step a user must complete before proceeding.
<!-- /jsdoc -->

Provide `backLabel` to render a Back button; provide `continueLabel` to render a Continue button. Both are optional — include either or both.

The Continue button always starts **disabled**. Enable it either declaratively via the `continueEnabledWhen` function or imperatively via [`setContinueEnabled()`](#setcontinueenabledenabled).

```js
new InteractiveMap('map', {
  behaviour: 'mapOnly',
  backAndContinue: {
    backLabel: 'Back',
    continueLabel: 'Continue',
    // Enable Continue once the user has selected at least one feature
    continueEnabledWhen: ({ pluginStates }) =>
      pluginStates.interact?.selectedFeatures.length > 0
  }
})
```

> [!NOTE]
> In `mapOnly` behaviour the Back button is hidden when there is no browser history to go back to (direct link / bookmark). In `buttonFirst` or `hybrid` behaviour the Back button navigates back in browser history if the map was opened via the button, or collapses the map if arrived via a direct link or bookmark.

---

<!-- jsdoc property InteractiveMapConfig.backgroundColor -->

### `backgroundColor`

**Type:** `string | Record<string, string>`
**Default:** `'var(--background-color)'`

Background colour applied to the map container. Allows application background colour to compliment the map style.
<!-- /jsdoc -->

May be provided as:

- A single CSS colour value applied to all map styles
- An object keyed by map style ID, where each value is a valid CSS colour

```js
// Single value applied to all map styles
new InteractiveMap('map', {
  backgroundColor: '#f5f5f0'
})

// Keyed by map style ID
new InteractiveMap('map', {
  backgroundColor: { outdoor: '#f5f5f0', dark: '#383F43' }
})
```

---

<!-- jsdoc property InteractiveMapConfig.behaviour -->

### `behaviour`

**Type:** `'buttonFirst' | 'hybrid' | 'inline' | 'mapOnly'`
**Default:** `'buttonFirst'`

Determines how and when the map is displayed.
<!-- /jsdoc -->

| Possible values                                                                                                                                                                                                                                                                                                                                                      |
| :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **'buttonFirst'** _(default)_                                                                                                                                                                                                                                                                                                                                        |
| Map is initially hidden and a button is displayed in its place. Selecting the button opens the map in fullscreen mode. The optional `pageTitle` property is appended to the page title. This provides a less intrusive experience for users who do not need or cannot use the map. It also minimises resources downloaded for services where the map is not central. |
| **'inline'**                                                                                                                                                                                                                                                                                                                                                         |
| The map is rendered inline with the body content and initially visible.                                                                                                                                                                                                                                                                                              |
| **'hybrid'**                                                                                                                                                                                                                                                                                                                                                         |
| A combination of buttonFirst and inline behaviour, controlled by the optional `hybridWidth`. At smaller sizes a button is displayed; at larger sizes the map is rendered inline. When fullscreen, the optional `pageTitle` property is appended to the page title.                                                                                                   |
| **'mapOnly'**                                                                                                                                                                                                                                                                                                                                                        |
| Renders the map fullscreen on all devices, using the existing page title.                                                                                                                                                                                                                                                                                            |

---

<!-- jsdoc property InteractiveMapConfig.bounds -->

### `bounds`

**Type:** `[number, number, number, number]`

Initial bounds [west, south, east, north]. Equivalent to `extent`; use whichever matches your map provider's terminology.
<!-- /jsdoc -->

Passed directly to the underlying map engine.

---

<!-- jsdoc property InteractiveMapConfig.buttonClass -->

### `buttonClass`

**Type:** `string`
**Default:** `'im-c-open-map-button'`

CSS class applied to the button used to open the map. The button is only displayed when the `'behaviour'` is `hybrid` or `buttonFirst`.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.buttonText -->

### `buttonText`

**Type:** `string`
**Default:** `'Map view'`

Text content displayed inside the button used to open the map. The button is only displayed when the `behaviour` is `hybrid` or `buttonFirst`.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.center -->

### `center`

**Type:** `[number, number]`

Initial centre [lng, lat] or [easting, northing] depending on the crs of the map provider.
<!-- /jsdoc -->

Passed directly to the underlying map engine.

---

<!-- jsdoc property InteractiveMapConfig.containerHeight -->

### `containerHeight`

**Type:** `string`
**Default:** `'600px'`

CSS height applied to the map container. Only used when the map is rendered inline; ignored when displayed fullscreen.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.deviceNotSupportedText -->

### `deviceNotSupportedText`

**Type:** `string`

Message displayed when the user's device or browser is not supported.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.enableFullscreen -->

### `enableFullscreen`

**Type:** `boolean`
**Default:** `false`

Whether a toggle button is displayed to allow the map to enter fullscreen mode. The button is only displayed when the map is rendered inline.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.enableMapControls -->

### `enableMapControls`

**Type:** `boolean`
**Default:** `true`

Whether the map controls are displayed — a button that reveals on-screen move, zoom, and precision buttons, plus a target point, typically used to place or select features on the map without a drag gesture.
<!-- /jsdoc -->

This gives a non-dragging way to operate the map, for anyone who can't perform a drag
or pinch gesture (e.g. switch access users) and for voice interfaces such as Voice
Control, which can trigger a button click but not a drag. When enabled, the standard
zoom control buttons (`enableZoomControls`) are hidden to avoid duplication.

> [!CAUTION]
> Disabling this leaves dragging as the only way to pan or reposition the map/features,
> which can fail [WCAG 2.5.7 (Dragging Movements)](https://www.w3.org/WAI/WCAG21/Understanding/dragging-movements.html)
> and make the map unusable for the users described above. Only disable it if you provide
> an equivalent non-dragging alternative elsewhere.

---

<!-- jsdoc property InteractiveMapConfig.enableMapLoading -->

### `enableMapLoading`

**Type:** `boolean`
**Default:** `false`

Whether a loading spinner and message are shown over the map until it has loaded. The spinner only appears if loading takes longer than 200ms. The map's controls can't be reached until it has loaded, or until [`mapLoadingTimeout`](#maploadingtimeout) has passed.
<!-- /jsdoc -->

The message is set with [`mapLoadingText`](#maploadingtext). Change the colours and sizes with these custom properties on `:root`, `body` or `.im-c-map-loading`:

| Custom property                        | Default                     | Description                    |
| -------------------------------------- | --------------------------- | ------------------------------ |
| `--im-map-loading-background`          | `rgba(255, 255, 255, 0.85)` | Overlay background             |
| `--im-map-loading-color`               | `--foreground-color`        | Text colour                    |
| `--im-map-loading-gap`                 | `16px`                      | Space between spinner and text |
| `--im-map-loading-font-size`           | `1.5rem`                    | Message size                   |
| `--im-map-loading-spinner-size`        | `96px`                      | Spinner diameter               |
| `--im-map-loading-spinner-width`       | `12px`                      | Spinner ring thickness         |
| `--im-map-loading-spinner-color`       | `#1d70b8`                   | Spinner highlight colour       |
| `--im-map-loading-spinner-track-color` | `#f3f2f1`                   | Spinner ring colour            |

---

<!-- jsdoc property InteractiveMapConfig.enableResetView -->

### `enableResetView`

**Type:** `boolean`
**Default:** `false`

Whether a reset view button is displayed. It moves the map to the configured `bounds` or `extent`, or to `center` and `zoom` if no bounds are set, not to a view read from the URL. The safe zone padding is applied.
<!-- /jsdoc -->

The button is disabled until the map is moved away from that view, and isn't displayed when none of `bounds`, `extent` or `center` are configured.

---

<!-- jsdoc property InteractiveMapConfig.enableZoomControls -->

### `enableZoomControls`

**Type:** `boolean`
**Default:** `true`

Whether zoom control buttons are displayed. Zoom controls are not displayed when the interface type is 'touch', or when `enableMapControls` is enabled.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.extent -->

### `extent`

**Type:** `[number, number, number, number]`

Initial extent [minX, minY, maxX, maxY]. Equivalent to `bounds`; use whichever matches your map provider's terminology.
<!-- /jsdoc -->

Passed directly to the underlying map engine.

---

<!-- jsdoc property InteractiveMapConfig.genericErrorText -->

### `genericErrorText`

**Type:** `string`

Fallback error message shown when the map fails to load.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.hasExitButton -->

### `hasExitButton`

**Type:** `boolean`
**Default:** `false`

Whether an exit button is displayed. The exit button is only displayed when the behaviour is `buttonFirst` or `hybrid` and the map is displayed fullscreen: `mapOnly` has no launcher button or history entry to exit back to.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.hybridWidth -->

### `hybridWidth`

**Type:** `number | null`

Optional viewport width breakpoint (in pixels) used by the `hybrid` behaviour. When not set, defaults to `maxMobileWidth`.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.keyboardHintText -->

### `keyboardHintText`

**Type:** `string`

HTML string shown as a hint when the viewport receives keyboard focus, prompting the user to open the keyboard shortcuts modal. It's also announced to screen reader users.
<!-- /jsdoc -->

> [!NOTE]
> It is unlikely you will need to override this. If you do, keep the text short to avoid breaking the layout of the tooltip.

---

<!-- jsdoc property InteractiveMapConfig.manageHistoryState -->

### `manageHistoryState`

**Type:** `boolean`
**Default:** `true`

Whether the library should manage browser history state (`pushState`/`replaceState`) when opening and closing the map. Set to `false` in SPA frameworks (e.g. React Router, Docusaurus) that intercept history API calls. When `false`, listen to the [`app:opened`](#appopened) and [`app:closed`](#appclosed) events and manage navigation in your router instead.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.mapControlsHintText -->

### `mapControlsHintText`

**Type:** `string`

Visually hidden text describing the map controls button, appended to [`keyboardHintText`](#keyboardhinttext) when [`enableMapControls`](#enablemapcontrols) is `true`.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.mapHintText -->

### `mapHintText`

**Type:** `string`

Visually hidden text, rendered immediately before the map for screen reader users, explaining that it must be focused before keyboard commands work. Prefixed with [`mapLabel`](#maplabel), so multiple maps on one page can be told apart.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.mapLabel -->

### `mapLabel`

**Type:** `string`
**Default:** `'Interactive map application'`

The name of the map, read out by screen readers when the map is focused. Always set your own. It's also prefixed onto [`mapHintText`](#maphinttext), so give each map on a page a different name.
<!-- /jsdoc -->

Describe what the map shows or what it's for, not where it is. Users can move the map, so a place name soon stops being true.

- Name the data or the task, for example 'Flood risk areas map' or 'Map for drawing your field boundaries'.
- Include the word 'map'.
- Only name a place if the map's data covers just that place.
- Leave out things that change as the map is used, such as location or zoom level.
- Keep it short, and give each map on a page a different name.

```js
new InteractiveMap('map', {
  mapLabel: 'Flood risk areas map'
})
```

---

<!-- jsdoc property InteractiveMapConfig.mapLoadedText -->

### `mapLoadedText`

**Type:** `string`
**Default:** `'Map loaded'`

Announced to screen reader users in the map when it finishes loading, when [`enableMapLoading`](#enablemaploading) is `true`.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.mapLoadingText -->

### `mapLoadingText`

**Type:** `string`
**Default:** `'Loading map'`

Message shown under the loading spinner when [`enableMapLoading`](#enablemaploading) is `true`. It's also added to the map's accessible name while the map loads, so screen readers hear it when the map is focused.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.mapLoadingTimeout -->

### `mapLoadingTimeout`

**Type:** `number`
**Default:** `30000`

Milliseconds after which the loading spinner is removed and the map's controls can be used, even if the map hasn't finished loading, when [`enableMapLoading`](#enablemaploading) is `true`. `0` turns the timeout off, so the spinner stays until the map has loaded.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.mapLoadingTimeoutText -->

### `mapLoadingTimeoutText`

**Type:** `string`
**Default:** `'Map may not have loaded fully'`

Announced to screen reader users in the map instead of [`mapLoadedText`](#maploadedtext) when [`mapLoadingTimeout`](#maploadingtimeout) has passed before the map finished loading.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.mapProvider -->

### `mapProvider`

**Type:** `MapProviderDescriptor`

A factory function that returns a map provider instance, e.g. `maplibreProvider()`.
<!-- /jsdoc -->

---

### `mapProviderOptions`

**Type:** `Object`

Settings for the map engine. Which settings apply depends on the package.

#### MapLibre (`@defra/interactive-map`)

<!-- jsdoc property MaplibreProviderConfig.workerUrl level=5 -->

##### `workerUrl`

**Type:** `string`

URL of the MapLibre worker file. This is set for you with webpack, Vite and the UMD scripts.
<!-- /jsdoc -->

With Rollup or esbuild, copy `node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs` to your assets and set its URL here. If it's missing, the console explains this.

```js
mapProviderOptions: {
  workerUrl: '/your-assets-path/maplibre-gl-worker.mjs'
}
```

<!-- jsdoc property MaplibreProviderConfig.crs level=5 -->

##### `crs`

**Type:** `'EPSG:4326' | 'EPSG:27700'`
**Default:** `'EPSG:4326'`

The coordinate system the map uses. Coordinates you give the map, and coordinates it gives back, are in this system.
<!-- /jsdoc -->

| Possible values | Description                                   |
| :-------------- | :-------------------------------------------- |
| `'EPSG:4326'`   | Longitude and latitude.                       |
| `'EPSG:27700'`  | British National Grid eastings and northings. |

On an `'EPSG:27700'` map, data from another coordinate system must be converted to eastings and northings before you add it, and vector tiles must be cut on the OS National Grid tile grid.

> [!CAUTION]
> `crs` is experimental. Setting it to `'EPSG:27700'` relies on MapLibre's experimental support for other projections. Do **not** use it in production unless fully tested.

```js
mapProviderOptions: {
  crs: 'EPSG:27700'
}
```

<!-- jsdoc property MaplibreProviderConfig.crsWorkerUrl level=5 -->

##### `crsWorkerUrl`

**Type:** `string`

URL of the projection file an `'EPSG:27700'` map needs. This is set for you with webpack, Vite and the UMD scripts.
<!-- /jsdoc -->

With Rollup or esbuild, copy `node_modules/@defra/interactive-map/dist/esm/bngTransform.mjs` to your assets and set its URL here. If it's missing, the console explains this.

```js
mapProviderOptions: { crs: 'EPSG:27700', crsWorkerUrl: '/your-assets-path/bngTransform.mjs' }
```

<!-- jsdoc property MaplibreProviderConfig.zoomAlignment level=5 -->

##### `zoomAlignment`

**Type:** `'uk' | 'world'`
**Default:** `'uk'`

Which zoom levels an `'EPSG:27700'` map uses. The values match the OpenLayers package's, so a zoom level shows the same scale with either package. Has no effect on an `'EPSG:4326'` map.
<!-- /jsdoc -->

| Possible values | Description                                                                  |
| :-------------- | :--------------------------------------------------------------------------- |
| `'uk'`          | OS tile grid zoom levels (0–13). Zoom 0 shows all of Great Britain.          |
| `'world'`       | The same zoom levels as the ArcGIS SDK. All of the UK shows at about zoom 7. |

```js
mapProviderOptions: { crs: 'EPSG:27700', zoomAlignment: 'world' }
```

#### OpenLayers (`@defra/interactive-map-openlayers`)

The map is always in British National Grid (EPSG:27700).

##### `zoomAlignment`

**Type:** `string`
**Default:** `'uk'`

Which zoom levels the map uses.

| Possible values | Description                                                                  |
| :-------------- | :--------------------------------------------------------------------------- |
| `'uk'`          | OS tile grid zoom levels (0–13). Zoom 0 shows all of Great Britain.          |
| `'world'`       | The same zoom levels as the ArcGIS SDK. All of the UK shows at about zoom 7. |

```js
mapProviderOptions: {
  zoomAlignment: 'world'
}
```

#### Esri (`@defra/interactive-map-esri`)

##### `setupConfig`

**Type:** `function`

Called with the ArcGIS SDK's `esriConfig` before the map is created, for example to set an API key.

```js
mapProviderOptions: {
  setupConfig: (esriConfig) => {
    esriConfig.apiKey = 'YOUR_API_KEY'
  }
}
```

---

<!-- jsdoc property InteractiveMapConfig.mapSize -->

### `mapSize`

**Type:** `'small' | 'medium' | 'large'`
**Default:** `'small'`

Visual size of text and features in the map itself.
<!-- /jsdoc -->

| Possible values         |
| :---------------------- |
| **'small'** _(default)_ |
| The default map size.   |
| **'medium'**            |
| Scaled **`150%`**       |
| **'large'**             |
| Scaled **`200%`**.      |

---

<!-- jsdoc property InteractiveMapConfig.mapStyle -->

### `mapStyle`

**Type:** `MapStyleConfig`

Map style configuration.
<!-- /jsdoc -->

See [MapStyleConfig](./api/map-style-config.md) for full details.

---

<!-- jsdoc property InteractiveMapConfig.mapViewQueryParam -->

### `mapViewQueryParam`

**Type:** `string`
**Default:** `'mv'`

URL query parameter used to control fullscreen/hybrid/buttonFirst state. Override if the default value clashes with an existing parameter on your page.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.markers -->

### `markers`

**Type:** `MarkerConfig[]`

Initial markers to display on the map.
<!-- /jsdoc -->

See [MarkerConfig](./api/marker-config.md) for full details.

---

<!-- jsdoc property InteractiveMapConfig.maxExtent -->

### `maxExtent`

**Type:** `[number, number, number, number]`

Maximum viewable extent [west, south, east, north]. Passed directly to the underlying map engine; how it is enforced depends on the provider.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.maxMobileWidth -->

### `maxMobileWidth`

**Type:** `number`
**Default:** `640`

Maximum viewport width (in pixels) considered to be a mobile device.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.maxZoom -->

### `maxZoom`

**Type:** `number`

Maximum zoom level.
<!-- /jsdoc -->

Passed directly to the underlying map engine.

---

<!-- jsdoc property InteractiveMapConfig.minDesktopWidth -->

### `minDesktopWidth`

**Type:** `number`
**Default:** `835`

Minimum viewport width (in pixels) considered to be a desktop device.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.minZoom -->

### `minZoom`

**Type:** `number`

Minimum zoom level.
<!-- /jsdoc -->

Passed directly to the underlying map engine.

---

<!-- jsdoc property InteractiveMapConfig.nudgePanDelta -->

### `nudgePanDelta`

**Type:** `number`
**Default:** `5`

Smaller pan distance (in pixels) used for fine-grained panning interactions.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.nudgeZoomDelta -->

### `nudgeZoomDelta`

**Type:** `number`
**Default:** `0.1`

Smaller zoom increment used for fine-grained zoom adjustments.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.pageTitle -->

### `pageTitle`

**Type:** `string`
**Default:** `'Map view'`

Supplementary text appended to the existing page title. Only used when the behaviour is `buttonFirst` or `hybrid` and the map is displayed fullscreen.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.panDelta -->

### `panDelta`

**Type:** `number`
**Default:** `100`

Distance (in pixels) the map pans during standard pan interactions.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.plugins -->

### `plugins`

**Type:** `PluginDescriptor[]`

Optional extensions that add features such as datasets, search, or custom panels to the map.
<!-- /jsdoc -->

See [PluginDescriptor](./plugins/plugin-descriptor.md) for full details.

---

<!-- jsdoc property InteractiveMapConfig.preserveStateOnClose -->

### `preserveStateOnClose`

**Type:** `boolean`
**Default:** `false`

Controls whether closing the map destroys the map instance or hides it while preserving its current state. When `true`, state is retained between open and close — for example in a map/list toggle, a user can interact with the map, switch to the list view, then reopen the map and pick up exactly where they left off. Only applies to the `hybrid` and `buttonFirst` behaviours.
<!-- /jsdoc -->

---

<!-- jsdoc property InteractiveMapConfig.readMapText -->

### `readMapText`

**Type:** `boolean`
**Default:** `false`

Whether map text labels can be selected and read aloud by assistive technologies.
<!-- /jsdoc -->

> [!CAUTION]
> This is experimental. It currently only works with MapLibre and specific styles. Do **not** enable in production unless fully tested.

---

<!-- jsdoc property InteractiveMapConfig.reverseGeocodeProvider -->

### `reverseGeocodeProvider`

**Type:** `ReverseGeocodeProviderDescriptor`

A function that returns a reverse geocode provider used to convert map coordinates to a place name, for example when announcing the current map position to screen reader users. Like the map provider, it is only called when the map is opened so the provider code is not sent to the user unless needed.
<!-- /jsdoc -->

When set, this also enables a <kbd>Option</kbd>/<kbd>Alt</kbd> + <kbd>I</kbd> (<kbd>Ctrl</kbd> + <kbd>I</kbd> on Windows/Linux — Alt+letter is reserved there for browser/OS menu mnemonics) keyboard shortcut that announces the place name at the map's current centre along with the visible area's dimensions. It has no visual affordance, so its keyboard shortcuts help panel entry is screen-reader-only.

```js
new InteractiveMap('map', {
  reverseGeocodeProvider: openNamesProvider()
})
```

---

<!-- jsdoc property InteractiveMapConfig.symbolDefaults -->

### `symbolDefaults`

**Type:** `Partial<SymbolDefaults>`

App-wide defaults for symbol and marker appearance.
<!-- /jsdoc -->

| Property          | Default     |
| ----------------- | ----------- |
| `symbol`          | `'pin'`     |
| `backgroundColor` | `'#ca3535'` |
| `foregroundColor` | `'#ffffff'` |

```js
new InteractiveMap('map', {
  symbolDefaults: {
    symbol: 'circle',
    backgroundColor: { outdoor: '#1d70b8', dark: '#4c9ed9' }
  }
})
```

See [Symbol Config](./api/symbol-config.md) for the full property list.

---

<!-- jsdoc property InteractiveMapConfig.transformRequest -->

### `transformRequest`

**Type:** `(url: string, resourceType: string) => { url?: string, headers?: Record<string, string>, credentials?: RequestCredentials } | null | undefined`

Function to transform outgoing requests, for example to add authentication headers. This option is specific to MapLibre and is passed directly to the underlying MapLibre instance.
<!-- /jsdoc -->

```js
;(url, resourceType) => {
  ;(url, headers, credentials)
}
```

See the [MapLibre documentation](https://maplibre.org/maplibre-gl-js/docs/API/type-aliases/RequestParameters/) for full details.

> [!NOTE]
> For ESRI SDK, request transformation is handled in the EsriMapProvider configuration rather than through this option.

---

<!-- jsdoc property InteractiveMapConfig.urlPosition -->

### `urlPosition`

**Type:** `'sync' | 'readOnly' | 'none'`
**Default:** `'sync'`

Controls how map center and zoom interact with the page URL.
<!-- /jsdoc -->

| Value        | Behaviour                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `'sync'`     | Reads center/zoom from the URL on load and writes back on pan/zoom — enables bookmarking and sharing the current map view |
| `'readOnly'` | Seeds the initial view from the URL but never writes back                                                                 |
| `'none'`     | Ignores the URL entirely — use when you don't want the user's pan/zoom to be persisted or shared                          |

---

<!-- jsdoc property InteractiveMapConfig.zoom -->

### `zoom`

**Type:** `number`

Initial zoom level.
<!-- /jsdoc -->

Passed directly to the underlying map engine.

---

<!-- jsdoc property InteractiveMapConfig.zoomDelta -->

### `zoomDelta`

**Type:** `number`
**Default:** `1`

Amount to change the zoom level for standard zoom interactions.
<!-- /jsdoc -->

---

## Methods

---

<!-- jsdoc method on -->

### `on(eventName, handler)`

Subscribe to an event.

| Argument    | Type                           | Description                                             |
| ----------- | ------------------------------ | ------------------------------------------------------- |
| `eventName` | `string`                       | Event name. See [`Events`](#events) for the event names |
| `handler`   | `(...args: unknown[]) => void` | Event handler                                           |

<!-- /jsdoc -->

```js
interactiveMap.on('app:ready', () => {
  console.log('Map is ready')
})
```

See [Events](#events) for available event names.

---

<!-- jsdoc method off -->

### `off(eventName, handler)`

Unsubscribe from an event.

| Argument    | Type                           | Description                 |
| ----------- | ------------------------------ | --------------------------- |
| `eventName` | `string`                       | Event name                  |
| `handler`   | `(...args: unknown[]) => void` | The event handler to remove |

<!-- /jsdoc -->

```js
const handler = () => console.log('Ready')
interactiveMap.on('app:ready', handler)
interactiveMap.off('app:ready', handler)
```

---

<!-- jsdoc method addMarker -->

### `addMarker(id, coords, options?)`

Add a marker to the map.

| Argument  | Type               | Description                                                                                      |
| --------- | ------------------ | ------------------------------------------------------------------------------------------------ |
| `id`      | `string`           | Unique marker identifier                                                                         |
| `coords`  | `[number, number]` | Coordinates [lng, lat] or [easting, northing] depending on CRS                                   |
| `options` | `MarkerOptions`    | Optional. Marker appearance options. See [`MarkerOptions`](./api/marker-config.md#markeroptions) |

<!-- /jsdoc -->

See [MarkerOptions](./api/marker-config.md#markeroptions) for configuration options.

```js
interactiveMap.addMarker('home', [-0.1276, 51.5074], {
  backgroundColor: '#1d70b8'
})
```

---

<!-- jsdoc method updateMarker -->

### `updateMarker(id, options?)`

Update an existing marker's properties. Does nothing if the marker id is not found.

Merges the provided options into the existing marker — unspecified properties are preserved. Pass `coords` inside `options` to move the marker to new coordinates.

| Argument  | Type                                            | Description                                   |
| --------- | ----------------------------------------------- | --------------------------------------------- |
| `id`      | `string`                                        | Marker identifier to update                   |
| `options` | `MarkerOptions & { coords?: [number, number] }` | Optional. Properties to merge into the marker |

<!-- /jsdoc -->

```js
// Show the label bubble on an existing marker
interactiveMap.updateMarker('home', { showLabel: true })

// Move the marker to new coordinates
interactiveMap.updateMarker('home', { coords: [-0.1276, 51.5074] })

// Change colour and move simultaneously
interactiveMap.updateMarker('home', {
  coords: [-0.1276, 51.5074],
  backgroundColor: '#d4351c'
})
```

---

<!-- jsdoc method removeMarker -->

### `removeMarker(id)`

Remove a marker from the map.

| Argument | Type     | Description                 |
| -------- | -------- | --------------------------- |
| `id`     | `string` | Marker identifier to remove |

<!-- /jsdoc -->

```js
interactiveMap.removeMarker('home')
```

---

<!-- jsdoc method addButton -->

### `addButton(id, config)`

Add a button to the UI at runtime.

| Argument | Type                           | Description                                                                |
| -------- | ------------------------------ | -------------------------------------------------------------------------- |
| `id`     | `string`                       | Unique button identifier                                                   |
| `config` | `Omit<ButtonDefinition, 'id'>` | Button configuration. See [`ButtonDefinition`](./api/button-definition.md) |

<!-- /jsdoc -->

See [ButtonDefinition](./api/button-definition.md) for configuration options.

```js
// Simple button
interactiveMap.addButton('my-button', {
  label: 'Click me',
  iconId: 'info',
  onClick: (event, context) => console.log('Clicked'),
  mobile: { slot: 'top-right' },
  tablet: { slot: 'top-right' },
  desktop: { slot: 'top-right' }
})

// Button with a popup menu (experimental: only reliable when centred in the action bar)
interactiveMap.addButton('my-menu', {
  label: 'Options',
  iconId: 'menu',
  mobile: { slot: 'top-right' },
  tablet: { slot: 'top-right' },
  desktop: { slot: 'top-right' },
  menuItems: [
    { id: 'opt-a', label: 'Option A', onClick: () => console.log('A') },
    { id: 'opt-b', label: 'Option B', onClick: () => console.log('B') }
  ]
})
```

---

<!-- jsdoc method addPanel -->

### `addPanel(id, config)`

Adds a new panel with content to the UI at runtime. Focus is moved to the panel by default — set `focus: false` in the config to suppress this when adding panels on page load.

| Argument | Type                          | Description                                                             |
| -------- | ----------------------------- | ----------------------------------------------------------------------- |
| `id`     | `string`                      | Unique panel identifier                                                 |
| `config` | `Omit<PanelDefinition, 'id'>` | Panel configuration. See [`PanelDefinition`](./api/panel-definition.md) |

<!-- /jsdoc -->

See [PanelDefinition](./api/panel-definition.md) for all configuration options.

```js
interactiveMap.addPanel('info-panel', {
  label: 'Information',
  html: '<p>Panel content here</p>',
  mobile: { slot: 'drawer' },
  tablet: { slot: 'left-top' },
  desktop: { slot: 'left-top' }
})
```

---

<!-- jsdoc method removePanel -->

### `removePanel(id)`

Removes a panel from the UI entirely. Use [`hidePanel`](#hidepanelid) instead if you want to show it again later.

| Argument | Type     | Description                |
| -------- | -------- | -------------------------- |
| `id`     | `string` | Panel identifier to remove |

<!-- /jsdoc -->

```js
interactiveMap.removePanel('info-panel')
```

---

<!-- jsdoc method showPanel -->

### `showPanel(id, options?)`

Shows a panel that already exists but is hidden. Focus is moved to the panel by default — set `focus: false` to suppress this, useful when you want focus to remain on the triggering button.

When the panel is later closed, focus returns to `triggeringElement` if one is given or can be inferred, falling back to the map viewport otherwise. If `triggeringElement` isn't passed, whatever has focus at the time is used (e.g. a selected item in the map features list). Pass it when the panel is opened from something that doesn't hold focus at the time, e.g. a timer, or a mouse click, which doesn't reliably focus its target in every browser.

| Argument                    | Type          | Description                                                                                 |
| --------------------------- | ------------- | ------------------------------------------------------------------------------------------- |
| `id`                        | `string`      | Panel identifier to show                                                                    |
| `options.focus`             | `boolean`     | Optional. Whether to move focus to the panel. **Default:** `true`                           |
| `options.triggeringElement` | `HTMLElement` | Optional. Element to return focus to when the panel closes. Defaults to the focused element |

<!-- /jsdoc -->

```js
interactiveMap.showPanel('info-panel')

// Keep focus on the triggering button
interactiveMap.showPanel('info-panel', { focus: false })
```

---

<!-- jsdoc method hidePanel -->

### `hidePanel(id)`

Hides a panel without removing it, preserving its content for when it is shown again.

If focus is inside the panel, it moves to the element that opened the panel, or to the map if that element is no longer on the page. Otherwise focus stays where it is.

| Argument | Type     | Description              |
| -------- | -------- | ------------------------ |
| `id`     | `string` | Panel identifier to hide |

<!-- /jsdoc -->

```js
interactiveMap.hidePanel('info-panel')
```

---

<!-- jsdoc method setApplicationMode -->

### `setApplicationMode(id, options?)`

Enters an application mode — for example for a step in a journey that needs a pared-down interface. Modes form a stack: the new mode goes on top, and setting a mode that's already on the stack replaces its lists and moves it to the top. Only the current mode, the top of the stack, applies: the app root gets the class `im-o-app--mode-{id}`, and modes underneath wait until they're current again. Hidden items stay mounted, so their state is preserved, and modal panels are never hidden.

| Argument          | Type               | Description                                                                                                       |
| ----------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `id`              | `string`           | Mode id, used as-is in the class, so keep it class-safe                                                           |
| `options.include` | `string[] \| null` | Optional. Buttons, panels and controls to keep visible. If nothing else defines the mode, only these stay visible |
| `options.exclude` | `string[] \| null` | Optional. Buttons, panels and controls to hide                                                                    |

<!-- /jsdoc -->

Plugins set modes too (e.g. the [draw plugin](./plugins/draw.md#application-mode) sets `'draw'`). Define your own mode's lists in the [`applicationModes`](#applicationmodes) option and call `setApplicationMode(id)`, or pass them here. Options passed here are applied last, after the plugins' manifests and your `applicationModes` option.

Without any lists, nothing is hidden and only the class is added.

```js
// Only the map styles button and panel, and your own button, stay visible
interactiveMap.setApplicationMode('review', {
  include: ['mapStyles', 'myButton']
})

// Later, bring everything back
interactiveMap.clearApplicationMode('review')
```

> [!NOTE]
> Don't set or clear a plugin's mode id yourself (e.g. `'draw'`): it only changes the interface, so clearing it mid-draw would show everything again while drawing carries on. To adjust or disable a plugin's mode, use [`applicationModes`](#applicationmodes) instead.

---

<!-- jsdoc method clearApplicationMode -->

### `clearApplicationMode(id)`

Leaves an application mode, removing it from the stack so the mode underneath (if any) takes over.

| Argument | Type     | Description |
| -------- | -------- | ----------- |
| `id`     | `string` | Mode id     |

<!-- /jsdoc -->

---

<!-- jsdoc method addControl -->

### `addControl(id, config)`

Add a custom control to the UI at runtime.

| Argument | Type                            | Description                                                                                                                                  |
| -------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`     | `string`                        | Unique control identifier. Also the id to list in an application mode's `include`/`exclude`, e.g. in [`applicationModes`](#applicationmodes) |
| `config` | `Omit<ControlDefinition, 'id'>` | Control configuration. See [`ControlDefinition`](./api/control-definition.md)                                                                |

<!-- /jsdoc -->

See [ControlDefinition](./api/control-definition.md) for configuration options.

---

<!-- jsdoc method showHint expand=options -->

### `showHint(text, options?)`

Show a toast hint, announced to screen readers. Replaces any hint currently showing and restarts its dismiss timer — there is only ever one hint visible at a time.

| Argument           | Type     | Description                                                                                                            |
| ------------------ | -------- | ---------------------------------------------------------------------------------------------------------------------- |
| `text`             | `string` | Hint text. May contain simple HTML (e.g. `<kbd>`)                                                                      |
| `options.duration` | `number` | Optional. Auto-dismiss delay in milliseconds. Pass `0` to persist until `dismissHint()` is called. **Default:** `4000` |
| `options.announce` | `string` | Optional. Plain-text override for the screen-reader announcement. Defaults to `text` with any HTML tags stripped       |

<!-- /jsdoc -->

```js
interactiveMap.showHint('Press <kbd>Enter</kbd> to select')

// Persist until explicitly dismissed
interactiveMap.showHint('Draw mode active', { duration: 0 })
interactiveMap.dismissHint()
```

---

<!-- jsdoc method dismissHint -->

### `dismissHint()`

Dismiss the active toast hint, if any. No-op if no hint is showing. Mainly useful for hints shown with `{ duration: 0 }`, which otherwise persist indefinitely.
<!-- /jsdoc -->

The active hint is also dismissed automatically when the user presses <kbd>Escape</kbd> anywhere within this map instance. With multiple map instances on a page, Escape only dismisses the hint belonging to the instance the keypress originated in.

```js
interactiveMap.dismissHint()
```

---

<!-- jsdoc method setContinueEnabled -->

### `setContinueEnabled(enabled)`

Enable or disable the Continue button added by [`backAndContinue`](#backandcontinue). Use this for imperative control — for example, enabling Continue after an async operation or in response to an external event. For reactive state-derived conditions, prefer the `continueEnabledWhen` function in `backAndContinue` instead.

| Argument  | Type      | Description                                                 |
| --------- | --------- | ----------------------------------------------------------- |
| `enabled` | `boolean` | `true` to enable the Continue button, `false` to disable it |

<!-- /jsdoc -->

> [!NOTE]
> If `continueEnabledWhen` is configured alongside `setContinueEnabled`, the function will override the imperative call on the next state change.

```js
// Enable Continue after a draw operation completes
interactiveMap.on('draw:merged', () => {
  interactiveMap.setContinueEnabled(true)
})

// Disable it again if the merge is undone
interactiveMap.on('draw:unmerged', () => {
  interactiveMap.setContinueEnabled(false)
})
```

---

<!-- jsdoc method toggleButtonState -->

### `toggleButtonState(id, prop, value?)`

Set or toggle a button state. Where applicable the corresponding ARIA attribute is updated — `aria-pressed`, `aria-disabled`, or `aria-expanded`.

| Argument | Type                                                | Description                                                     |
| -------- | --------------------------------------------------- | --------------------------------------------------------------- |
| `id`     | `string`                                            | Button identifier                                               |
| `prop`   | `'hidden' \| 'pressed' \| 'disabled' \| 'expanded'` | The button state to change                                      |
| `value`  | `boolean`                                           | Optional. If provided, sets state explicitly; otherwise toggles |

<!-- /jsdoc -->

```js
// Toggle the pressed state
interactiveMap.toggleButtonState('my-button', 'pressed')

// Explicitly disable a button
interactiveMap.toggleButtonState('my-button', 'disabled', true)

// Hide a button
interactiveMap.toggleButtonState('my-button', 'hidden', true)

// Set expanded state (e.g. for a button controlling collapsible content)
interactiveMap.toggleButtonState('my-button', 'expanded', true)

// Control a menu item's state using its id
interactiveMap.toggleButtonState('opt-a', 'pressed', true)
```

---

<!-- jsdoc method fitToBounds expand=options -->

### `fitToBounds(bounds, options?)`

Fit the map view to a bounding box or GeoJSON geometry. Safe zone padding is automatically applied so the content remains fully visible.

| Argument                 | Type                                                                                                   | Description                                                                                                                                                                                                                                        |
| ------------------------ | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bounds`                 | `[number, number, number, number] \| GeoJSON.Feature \| GeoJSON.FeatureCollection \| GeoJSON.Geometry` | Bounds as [west, south, east, north] or [minX, minY, maxX, maxY] depending on CRS, or a GeoJSON Feature, FeatureCollection, or geometry, whose bbox is computed automatically                                                                      |
| `options.preferPan`      | `boolean`                                                                                              | Optional. Leave the map where it is if the bounds are already inside the safe zone and not under an open panel. Otherwise pan to centre them in the safe zone, keeping the current zoom, and only zoom out if they don't fit. **Default:** `false` |
| `options.paddingPercent` | `number \| { top?: number, right?: number, bottom?: number, left?: number }`                           | Optional. Space kept clear inside the safe zone, as a percentage of its size: left and right use its width, top and bottom its height. One value for every side, or set per side. Limited to 0–25. **Default:** `0`                                |

<!-- /jsdoc -->

The safe zone is the part of the map not covered by buttons, the footer, the action bar or large open panels. A side's open panels count once together they cover more than half the map's height or width. If open panels would leave less than a quarter of the room across or down the map, the safe zone ignores panels in that direction, so the content isn't fitted into a sliver. It may then sit partly behind a panel.

With `preferPan`:

- If the bounds are already inside the safe zone and not under an open panel, the map doesn't move.
- If they fit at the current zoom, the map pans to centre them in the safe zone.
- If they don't fit, the map fits them, zooming out.

`paddingPercent` is a percentage of the safe zone's size, not pixels, so it scales with the screen and with open panels. Left and right use the safe zone's width, top and bottom its height. With `preferPan`, the bounds must fit inside the safe zone less this space to be panned to. A fitted shape keeps this space around it.

```js
// Flat bbox
interactiveMap.fitToBounds([-0.489, 51.28, 0.236, 51.686])

// GeoJSON Feature
interactiveMap.fitToBounds({
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [-0.1276, 51.5074] },
  properties: {}
})

// GeoJSON FeatureCollection
interactiveMap.fitToBounds({
  type: 'FeatureCollection',
  features: [featureA, featureB]
})

// Pan if it fits, keeping 10% of the safe zone clear on every side
interactiveMap.fitToBounds(feature, { preferPan: true, paddingPercent: 10 })

// Set the space per side
interactiveMap.fitToBounds(feature, {
  paddingPercent: { top: 5, right: 10, bottom: 5, left: 10 }
})
```

---

<!-- jsdoc method setView -->

### `setView(options)`

Set the map center and zoom. Safe zone padding is automatically applied.

| Argument         | Type               | Description                                                                                                                             |
| ---------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `options.center` | `[number, number]` | Optional. Center [lng, lat] or [easting, northing] depending on CRS. NOTE - if value is null/undefined/0/false/etc this becomes a no-op |
| `options.zoom`   | `number`           | Optional. Zoom level                                                                                                                    |

<!-- /jsdoc -->

```js
interactiveMap.setView({ center: [-0.1276, 51.5074], zoom: 12 })
```

---

<!-- jsdoc method resetView -->

### `resetView()`

Move the map to the configured `bounds` or `extent`, or to `center` and `zoom` if no bounds are set. Ignores any view read from the URL when the map loaded. Safe zone padding is automatically applied.
<!-- /jsdoc -->

```js
interactiveMap.resetView()
```

---

<!-- jsdoc method open -->

### `open()`

Programmatically open the map. Equivalent to the user clicking the open button. If the map has been hidden (e.g. in hybrid mode), it will be shown; otherwise the app will be loaded for the first time.
<!-- /jsdoc -->

```js
interactiveMap.open()
```

---

<!-- jsdoc method close -->

### `close()`

Programmatically close the map. Triggers the same logic as the exit button. If `preserveStateOnClose` is `true`, the map is hidden but not destroyed; otherwise the app is removed entirely.
<!-- /jsdoc -->

```js
interactiveMap.close()
```

---

## Events

Subscribe to events using `interactiveMap.on()` and unsubscribe with `interactiveMap.off()`.

```js
// Subscribe to an event
interactiveMap.on('app:ready', () => {
  console.log('Map is ready!')
})

// Unsubscribe from an event
const handler = ({ panelId }) => console.log('Panel opened:', panelId)
interactiveMap.on('app:panelopened', handler)
interactiveMap.off('app:panelopened', handler)
```

---

### `app:ready`

Emitted when the app is ready—layout and padding have been calculated and the map is about to be rendered. Emitted before `map:ready`.

**Payload:** None

```js
interactiveMap.on('app:ready', () => {
  console.log('App is ready')
})
```

---

### `app:continue`

Emitted when the user clicks the Continue button added by [`backAndContinue`](#backandcontinue). Includes a snapshot of all plugin states and the current map state at the moment Continue was clicked.

**Payload:**

| Property       | Type     | Description                                                                          |
| -------------- | -------- | ------------------------------------------------------------------------------------ |
| `pluginStates` | `object` | All plugin states keyed by plugin ID (e.g. `pluginStates.interact.selectedFeatures`) |
| `mapState`     | `object` | Current map state including `zoom`, `center`, `bounds` and other map properties      |

```js
interactiveMap.on('app:continue', ({ pluginStates, mapState }) => {
  const selectedFeatures = pluginStates.interact?.selectedFeatures ?? []
  console.log(
    'User continued with',
    selectedFeatures.length,
    'features at zoom',
    mapState.zoom
  )
})
```

---

### `map:ready`

Emitted when the underlying map instance has been created and initial app state (style and size) has settled. The map is created once the layout and safe zone have been calculated, and uses the safe zone as its initial padding.

The base map may still be loading when `map:ready` fires. Wait for [`map:loaded`](#maploaded) before adding sources or layers to the underlying map.

**Payload:**

| Property     | Type   | Description                                               |
| ------------ | ------ | --------------------------------------------------------- |
| `map`        | Object | The underlying map instance (all providers)               |
| `view`       | Object | The map view (ESRI only)                                  |
| `crs`        | string | The coordinate reference system (e.g. `'EPSG:4326'`)      |
| `mapStyleId` | string | The ID of the active map style                            |
| `mapSize`    | string | The active map size (`'small'`, `'medium'`, or `'large'`) |

```js
interactiveMap.on('map:ready', ({ map, mapStyleId, mapSize }) => {
  console.log('Active style:', mapStyleId, 'Size:', mapSize)
})
```

---

### `map:loaded`

Emitted once, when the initial base map has loaded. Emitted after `map:ready`. Sources and layers can be added to the underlying map from this point.

**Payload:** None on MapLibre and OpenLayers. ESRI passes the current map state (`center`, `bounds`, `resolution`, `zoom`, `isAtMaxZoom`, `isAtMinZoom`).

```js
interactiveMap.on('map:loaded', () => {
  console.log('Base map loaded')
})
```

---

### `map:stylechange`

Emitted when the map style finishes loading after a style change.

**Payload:** `{ mapStyleId: string }`

```js
interactiveMap.on('map:stylechange', ({ mapStyleId }) => {
  console.log('Style changed to', mapStyleId)
})
```

---

### `map:sizechange`

Emitted when the map size changes.

**Payload:** `{ mapSize: string }`

```js
interactiveMap.on('map:sizechange', ({ mapSize }) => {
  console.log('Map size changed to', mapSize)
})
```

---

### `app:panelopened`

Emitted when a closed panel opens. Showing or adding a panel that's already open doesn't emit it again.

**Payload:** `{ panelId: string }`

```js
interactiveMap.on('app:panelopened', ({ panelId }) => {
  console.log('Panel opened:', panelId)
})
```

---

### `app:panelclosed`

Emitted when a panel is closed.

**Payload:** `{ panelId: string }`

```js
interactiveMap.on('app:panelclosed', ({ panelId }) => {
  console.log('Panel closed:', panelId)
})
```

---

### `app:opened`

Emitted when the map becomes visible — either on first load (`loadApp`) or when restored after being hidden (`showApp`). In `hybrid` behaviour, this fires when the viewport is wide enough to show the map inline, or when the user opens a `buttonFirst` map.

**Payload:**

| Property         | Type      | Description                                                                  |
| ---------------- | --------- | ---------------------------------------------------------------------------- |
| `isFullscreen`   | `boolean` | Whether the map is currently in fullscreen mode (`true`) or inline (`false`) |
| `statePreserved` | `boolean` | `false` on first load; `true` when showing a previously hidden map           |

```js
interactiveMap.on('app:opened', ({ isFullscreen }) => {
  console.log('Map opened, fullscreen:', isFullscreen)
})
```

---

### `app:closed`

Emitted when the map is hidden or removed. In `hybrid` behaviour, fires when the viewport narrows below the breakpoint.

**Payload:**

| Property         | Type      | Description                                                                                       |
| ---------------- | --------- | ------------------------------------------------------------------------------------------------- |
| `statePreserved` | `boolean` | `true` when the map is hidden but kept in memory (e.g. hybrid resize); `false` when fully removed |

```js
interactiveMap.on('app:closed', ({ statePreserved }) => {
  console.log('Map closed, state preserved:', statePreserved)
})
```

---

### `app:fullscreenchange`

Emitted when the map transitions between fullscreen and inline display while it is already visible. This covers the case in `hybrid` behaviour where the viewport crosses the breakpoint threshold without the map being hidden and re-shown — for example, when a user resizes a desktop browser window between narrow and wide. Use this alongside [`app:opened`](#appopened) to keep external UI (such as buttons rendered outside the map container) in sync with the map's display mode.

**Payload:**

| Property       | Type      | Description                                                            |
| -------------- | --------- | ---------------------------------------------------------------------- |
| `isFullscreen` | `boolean` | Whether the map is now in fullscreen mode (`true`) or inline (`false`) |

```js
interactiveMap.on('app:fullscreenchange', ({ isFullscreen }) => {
  console.log('Display mode changed, fullscreen:', isFullscreen)
})
```
