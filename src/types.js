// src/types.js
// This file contains shared JSDoc type definitions used across the core codebase.
// These are used by TypeScript to generate .d.ts files.

/**
 * A functional component type. Uses React types for better IDE support (compatible with Preact via aliasing).
 *
 * @typedef {import('react').ComponentType<any>} ComponentType
 */

/**
 * Configuration for how a button behaves at a specific breakpoint (mobile, tablet, desktop).
 *
 * @typedef {Object} ButtonBreakpointConfig
 *
 * @property {number} [order]
 * For **ungrouped buttons**, this is the button's position within its slot.
 *
 * @property {boolean} [showLabel=true]
 * Whether to show the label. If `false`, a tooltip is generated from the label instead.
 *
 * @property {string} slot
 * The [slot](./slots.md) where the button should appear at this breakpoint. Slots are named regions in
 * the UI layout.
 */

/**
 * Configuration for how a control behaves at a specific breakpoint (mobile, tablet, desktop).
 *
 * @typedef {Object} ControlBreakpointConfig
 *
 * @property {number} [order]
 * Position within the slot (or, when targeting a panel, within that panel's body). See
 * [Ordering](./slots.md#ordering).
 *
 * @property {string} slot
 * The [slot](./slots.md) where the control should appear at this breakpoint. Slots are named regions
 * in the UI layout. A control can also target a panel's body directly — including a panel registered
 * by a different plugin — see [Panel-Injected Controls](./slots.md#panel-injected-controls).
 *
 * @property {string} [tab]
 * Groups this control into a tab within its target panel, alongside the panel's own content and any
 * other controls targeting it. See [Panel Tabs](./slots.md#panel-tabs).
 */

/**
 * Configuration for how a panel behaves at a specific breakpoint (mobile, tablet, desktop).
 *
 * @typedef {Object} PanelBreakpointConfig
 *
 * @property {boolean} [dismissible]
 * Whether the panel can be dismissed (closed) by the user. When `false` and `open` is `true`, the
 * panel is always visible at this breakpoint and any associated panel-toggle button is automatically
 * suppressed.
 *
 * @property {boolean} [exclusive]
 * Whether the panel is exclusive. An exclusive panel will hide other panels when it becomes visible.
 *
 * @property {boolean} [open]
 * Whether the panel is open. When `true` and combined with `dismissible: false`, the panel is always
 * visible at this breakpoint and will be restored automatically when the breakpoint is entered.
 *
 * @property {boolean} [showLabel]
 * Whether to show the panel heading. If `false`, the heading is visually hidden but remains accessible
 * to screen readers.
 *
 * @property {boolean} [modal]
 * Whether the panel is modal. A modal panel overlays the map and requires user interaction to dismiss.
 *
 * @property {string} slot
 * The [slot](./slots.md) where the panel should appear at this breakpoint. Slots are named regions in
 * the UI layout.
 *
 * @property {string} [tab]
 * Groups the panel's own content into a tab alongside any controls injected into it. Optional even
 * once tabs are active — the panel's own content falls back to an implicit tab labelled with the
 * panel's `label` when omitted. See [Panel Tabs](./slots.md#panel-tabs).
 *
 * @property {string} [width]
 * Panel width. Accepts any valid CSS width value (e.g., `'300px'`, `'50%'`).
 */

/**
 * Context object passed to plugin callbacks and components, providing access to config, state and services.
 *
 * @typedef {Object} PluginContext
 *
 * @property {Object} [appConfig]
 * Application configuration passed to the InteractiveMap constructor.
 *
 * @property {Object} [appState]
 * Current application state, such as the `breakpoint` and `interfaceType`.
 *
 * @property {Object} [iconRegistry]
 * Registry of icons available for use in buttons and controls.
 *
 * @property {MapProvider} [mapProvider]
 * The map provider instance. Provides methods to interact with the underlying map engine.
 *
 * @property {Object} [mapState]
 * Current map state, such as the `zoom`, `center` and `bounds`.
 *
 * @property {Object} [pluginConfig]
 * Plugin-specific configuration. Contains all properties from the {@link PluginDescriptor} except `id`
 * and `load`.
 *
 * @property {Object} [pluginState]
 * Plugin-specific state managed by the plugin's reducer, plus utilities for updating state.
 *
 * @property {Object} [services]
 * Core services for interacting with the application.
 *
 * @property {(id: string, options?: ApplicationModeOptions) => void} [setApplicationMode]
 * Plugin components only. Enters an application mode, putting it on top of the stack (or moving it to
 * the top if it's already set). Its lists usually come from the manifest's applicationModes; options
 * adjust them for this call, applied last.
 *
 * @property {(id: string) => void} [clearApplicationMode]
 * Plugin components only. Leaves an application mode, so the mode underneath (if any) takes over.
 */

/**
 * What an application mode shows while it's the current mode (the top of the stack; modes underneath
 * don't apply). The current mode adds `im-o-app--mode-{id}` to the app root. A mode is defined by the
 * plugin manifests that declare it (combined), else the host's applicationModes config, else the
 * options it was set with; later rules append (include) and remove (exclude) items. Hidden items stay
 * mounted (display: none), so their state survives, and modal panels are never hidden. Without any
 * lists, nothing is hidden.
 *
 * @typedef {Object} ApplicationModeOptions
 *
 * @property {string[] | null} [include]
 * In a mode's definition: only these buttons, panels and controls (by id), plus the declaring
 * plugins' own items, stay visible. In a later rule: these are added.
 *
 * @property {string[] | null} [exclude]
 * These buttons, panels and controls (by id) are hidden.
 */

/**
 * The host's application modes, keyed by mode id. For a mode a plugin declares, include appends
 * items and exclude removes them; for any other mode it's the definition. false disables a mode
 * entirely (no class, nothing hidden), whoever sets it.
 *
 * @typedef {Object<string, ApplicationModeOptions | false>} ApplicationModesConfig
 */

/**
 * Defines an item in a button's popup menu.
 *
 * @typedef {Object} MenuItemDefinition
 *
 * @property {string} id
 * Unique identifier for the menu item. Used to control item state via {@link
 * src/InteractiveMap/InteractiveMap.js#toggleButtonState}.
 *
 * @property {string} label
 * Display text for the item.
 *
 * @property {string} [iconId]
 * Icon identifier from the icon registry.
 *
 * @property {string} [iconSvgContent]
 * Raw SVG content for the item icon. The outer `<svg>` tag should be excluded.
 *
 * @property {boolean} [isPressed]
 * Initial checked state of the item. When set, the item renders as `menuitemcheckbox` with
 * `aria-checked` reflecting the pressed state. Use {@link
 * src/InteractiveMap/InteractiveMap.js#toggleButtonState} with the item's `id` to update at runtime.
 *
 * @property {boolean} [keepFocus=false]
 * When `true`, focus returns to the menu's trigger button after the item is selected, rather than
 * moving to the panel (if `panelId` is set) or the map viewport.
 *
 * @property {(e: MouseEvent) => void} [onClick]
 * Click handler. Receives the native event as its only argument. Not called when `panelId` is set.
 *
 * @property {string} [panelId]
 * Associated panel identifier. When set, selecting the item opens the panel and moves focus to it. The
 * item's `onClick` is not called.
 *
 * @property {(context: PluginContext) => boolean} [pressedWhen]
 * Reactive callback to determine if the item should appear checked. When set, the item renders as
 * `menuitemcheckbox`. Plugin buttons only.
 */

/**
 * Defines a button that can be rendered in the UI at various breakpoints.
 *
 * @typedef {Object} ButtonDefinition
 *
 * @property {string | ((context: PluginContext) => string)} [ariaControls]
 * Id of a custom control this button toggles, applied as `aria-controls`. Use when the button opens or
 * expands a custom control rendered elsewhere by the plugin. Can be a string or a function that
 * receives the [Context](./context.md) and returns the id.
 *
 * @property {string | ((context: PluginContext) => string | undefined)} [description]
 * Extra information shown in the button's tooltip, after the label when the label isn't shown, and
 * read by screen readers after the label. Can be a string or a function that receives the
 * [Context](./context.md) and returns the text. When the function returns nothing, the button has no
 * description.
 *
 * @property {ButtonBreakpointConfig} [desktop]
 * Desktop breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
 *
 * @property {(context: PluginContext) => boolean} [enableWhen]
 * Callback to determine if the button should be enabled. Returns `true` or `false`. Sets
 * `aria-disabled` accordingly. Only evaluated for plugin-defined buttons; use {@link
 * src/InteractiveMap/InteractiveMap.js#toggleButtonState toggleButtonState} for host buttons.
 *
 * @property {(context: PluginContext) => boolean} [excludeWhen]
 * Callback to determine if the button should be excluded from rendering entirely.
 *
 * @property {{ label: string, slotOrder?: number }} [group]
 * Groups this button with other buttons that share the same `label` (kebab-cased) — two or more
 * buttons sharing a group are rendered inside a semantic `<div role="group">` wrapper, collapsing
 * their visual borders into a single grouped unit.
 *
 * @property {(context: PluginContext) => boolean} [hiddenWhen]
 * Callback to determine if the button should be hidden. Sets `display: none` if true. Only evaluated
 * for plugin-defined buttons; use {@link src/InteractiveMap/InteractiveMap.js#toggleButtonState
 * toggleButtonState} for host buttons.
 *
 * @property {string} [iconId]
 * Icon identifier from the icon registry.
 *
 * @property {string} [iconSvgContent]
 * Raw SVG content for the button icon. The outer `<svg>` tag should be excluded.
 *
 * @property {string} id
 * Unique button identifier. It's also the id to list in an application mode's `include` or `exclude`,
 * e.g. in the {@link InteractiveMapConfig.applicationModes applicationModes} option.
 *
 * @property {boolean} [inline=true]
 * Whether the button is rendered when the app isn't fullscreen. Set to `false` to only show the button
 * when fullscreen.
 *
 * @property {boolean} [isPressed]
 * Initial pressed state of the button. Sets `aria-pressed` when provided. Use {@link
 * src/InteractiveMap/InteractiveMap.js#toggleButtonState} to update at runtime.
 *
 * @property {string | (() => string)} label
 * Accessible label. Used for the button label or tooltip if `showLabel` is false. Can be a string or a
 * function that returns a string. If a function is used, it receives the [Context](./context.md) as an
 * argument.
 *
 * @property {MenuItemDefinition[]} [menuItems]
 * Array of items to render in a popup menu when the button is clicked. When provided, the button acts
 * as a menu trigger (`aria-haspopup`) rather than invoking `onClick` directly.
 *
 * @property {ButtonBreakpointConfig} mobile
 * Mobile breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
 *
 * @property {(event: MouseEvent, context: PluginContext) => void} [onClick]
 * Click handler for the button. Receives the event and [Context](./context.md).
 *
 * @property {boolean} [keepFocus=false]
 * When `true`, focus remains on the button after activation rather than moving elsewhere.
 *
 * @property {string} [panelId]
 * Associated panel identifier. When set, clicking the button toggles the panel open/closed.
 *
 * @property {(context: PluginContext) => boolean} [pressedWhen]
 * Callback to determine if the button should appear pressed. Sets `aria-pressed` accordingly. Only
 * evaluated for plugin-defined buttons; use {@link
 * src/InteractiveMap/InteractiveMap.js#toggleButtonState toggleButtonState} for host buttons.
 *
 * @property {(context: PluginContext) => boolean} [busyWhen]
 * Callback to determine if the action behind the button is in progress, for example while a check it
 * depends on is running. Sets `aria-busy` accordingly. Evaluated on every render, like a function
 * label.
 *
 * @property {ButtonBreakpointConfig} tablet
 * Tablet breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
 */

/**
 * Defines a custom control component that can be rendered in the UI at various breakpoints.
 *
 * @typedef {Object} ControlDefinition
 *
 * @property {string} id
 * Unique control identifier.
 *
 * @property {string} label
 * Accessible label for the control.
 *
 * @property {ComponentType} render
 * A React/Preact component to render. Receives [Context](./context.md) as props (or {@link
 * PluginContext} when used in a plugin manifest).
 *
 * @property {ControlBreakpointConfig} mobile
 * Mobile breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
 *
 * @property {ControlBreakpointConfig} tablet
 * Tablet breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
 *
 * @property {ControlBreakpointConfig} desktop
 * Desktop breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
 */

/**
 * Interface for map provider implementations that wrap underlying map libraries.
 *
 * @typedef {Object} MapProvider
 *
 * @property {any} map
 * Underlying map instance.
 *
 * @property {{ supportedShortcuts: string[], supportsMapSizes: boolean }} capabilities
 * Map provider capabilities.
 *
 * @property {(config: any) => Promise<void>} initMap
 * Initialize the map.
 *
 * @property {() => void} destroyMap
 * Destroy the map.
 *
 * @property {(options: { center?: [number, number], zoom?: number }) => void} setView
 * Set map view with optional center ([lng, lat] or [easting, northing] depending on the crs of the map provider) and zoom.
 *
 * @property {(delta: number) => void} zoomIn
 * Zoom in by delta.
 *
 * @property {(delta: number) => void} zoomOut
 * Zoom out by delta.
 *
 * @property {(offset: [number, number]) => void} panBy
 * Pan map by pixel offset [x, y]. Positive x pans right, positive y pans down.
 *
 * @property {(bounds: [number, number, number, number] | object, options?: { padding?: { top: number, right: number, bottom: number, left: number } }) => void} fitToBounds
 * Fit map view to the specified bounds [west, south, east, north] or [minX, minY, maxX, maxY] depending on the crs, or a GeoJSON Feature, FeatureCollection, or geometry.
 * `padding` is extra space in pixels kept around the bounds, inside the map's padding.
 *
 * @property {(padding: { top?: number, bottom?: number, left?: number, right?: number }) => void} setPadding
 * Set map padding as pixel insets from the top, bottom, left and right edges of the map.
 *
 * @property {() => [number, number]} getCenter
 * Get current center coordinates [lng, lat] or [easting, northing] depending on the crs of the map provider.
 *
 * @property {() => number} getZoom
 * Get current zoom level.
 *
 * @property {() => [number, number, number, number]} getBounds
 * Get current bounds as [west, south, east, north] or [minX, minY, maxX, maxY] depending on the crs of the map provider.
 *
 * @property {(point: { x: number, y: number }) => any[]} getFeaturesAtPoint
 * Query rendered features at a screen pixel position (x from left edge, y from top edge of viewport).
 *
 * @property {(layerIds: string[]) => any[]} getVisibleFeatures
 * Return all GeoJSON features currently visible in the viewport on the given layers,
 * respecting layer visibility and any active filters. Returns [] if unsupported.
 *
 * @property {() => string} getAreaDimensions
 * Get the dimensions of the visible map area as a formatted string (e.g., '400m by 750m').
 *
 * @property {(from: [number, number], to: [number, number]) => string} getCardinalMove
 * Get cardinal direction and distance between two coordinates ([lng, lat] or [easting, northing] depending on the crs of the map provider). Returns a formatted string (e.g., 'north 400 metres' or 'south 400 metres, west 750 metres').
 *
 * @property {() => number} getResolution
 * Get map resolution in metres per pixel.
 *
 * @property {(coords: [number, number]) => { x: number, y: number }} mapToScreen
 * Convert map coordinates ([lng, lat] or [easting, northing] depending on the crs of the map provider) to screen pixel position (x from left edge, y from top edge of viewport).
 *
 * @property {(point: { x: number, y: number }) => [number, number]} screenToMap
 * Convert screen pixel position (x from left edge, y from top edge of viewport) to map coordinates ([lng, lat] or [easting, northing] depending on the crs of the map provider).
 *
 * @property {(selectedFeatures: any[], activeFeatures: any[], stylesMap: any) => any} [updateHighlightedFeatures]
 * @experimental Update highlighted features on the map.
 *
 * @property {(direction: string) => any} [highlightNextLabel]
 * @experimental Highlight the next label in the specified direction for keyboard navigation.
 *
 * @property {() => any} [highlightLabelAtCenter]
 * @experimental Highlight the label nearest to the map center.
 *
 * @property {() => void} [clearHighlightedLabel]
 * @experimental Clear any highlighted label.
 */

/**
 * Options for `interactiveMap.fitToBounds()`.
 *
 * @typedef {Object} FitToBoundsOptions
 *
 * @property {boolean} [preferPan=false]
 * Leave the map where it is if the bounds are already inside the safe zone and not under an open
 * panel. Otherwise pan to centre them in the safe zone, keeping the current zoom, and only zoom out if they don't fit.
 *
 * @property {number | { top?: number, right?: number, bottom?: number, left?: number }} [paddingPercent=0]
 * Space kept clear inside the safe zone, as a percentage of its size: left and right use its width,
 * top and bottom its height. One value for every side, or set per side. Limited to 0–25.
 */

/**
 * Configuration options for a map provider.
 *
 * @typedef {Object} MapProviderConfig
 *
 * @property {'EPSG:4326' | 'EPSG:27700'} crs
 * Coordinate reference system.
 */

/**
 * Configuration options for the MapLibre provider.
 *
 * @typedef {Object} MaplibreProviderConfig
 *
 * @property {string} [workerUrl]
 * URL of the MapLibre worker file. Set automatically with webpack, Vite and the UMD
 * build; with other bundlers (such as esbuild), serve `maplibre-gl/dist/maplibre-gl-worker.mjs`
 * and set its URL here.
 */

/**
 * Configuration options for the OpenLayers provider.
 *
 * @typedef {Object} OpenLayersProviderConfig
 *
 * @property {'uk' | 'world'} [zoomAlignment='uk']
 * Which zoom-level sequence the map's view resolutions follow. 'uk' uses the OS tile
 * grid zoom levels (0–13, zoom 0 shows all of Great Britain). 'world' uses the ESRI LOD
 * sequence, for zoom levels that match the ESRI SDK (full UK visible around zoom 7).
 */

/**
 * Descriptor for lazy-loading a map provider.
 *
 * @typedef {Object} MapProviderDescriptor
 *
 * @property {() => { isSupported: boolean, error?: string }} checkDeviceCapabilities
 * Check if device is supported.
 *
 * @property {() => Promise<MapProviderLoadResult>} load
 * Load the map provider.
 */

/**
 * Result returned when a map provider is loaded.
 *
 * @typedef {Object} MapProviderLoadResult
 *
 * @property {new (options: any) => MapProvider} MapProvider
 * Map provider constructor.
 *
 * @property {MapProviderConfig} mapProviderConfig
 * Map provider configuration.
 *
 * @property {any} [mapFramework]
 * Underlying map framework.
 */

/**
 * Configuration for a map style (basemap appearance).
 *
 * @typedef {Object} MapStyleConfig
 *
 * @property {'light' | 'dark'} [appColorScheme]
 * Colour scheme for the app UI chrome — panels, buttons, and controls. Set to `'dark'` when the
 * surrounding UI should use the dark theme to complement the basemap. Independent of `mapColorScheme`;
 * for example an aerial basemap might use `mapColorScheme: 'dark'` while keeping `appColorScheme`
 * unset (light panels).
 *
 * @property {string} [attribution]
 * Attribution text for the map style.
 *
 * @property {boolean} [showAttributionOnMobile]
 * Attribution is hidden on mobile by default, to save space. Some basemap providers' terms require it
 * to remain visible on all devices — set this to `true` to keep it visible on mobile for this style.
 *
 * @property {string} [backgroundColor]
 * CSS background colour. Allows the viewport background to match the background layer of the style,
 * preventing flash of incorrect colour during load.
 *
 * @property {string} [id]
 * Unique identifier for the style. Used to reference the style programmatically.
 *
 * @property {string} [label]
 * Display label for the style.
 *
 * @property {string} [logo]
 * URL to logo image.
 *
 * @property {string} [logoAltText]
 * Alt text for the logo image.
 *
 * @property {'light' | 'dark'} [mapColorScheme]
 * Colour scheme for elements rendered on top of the map. Sets the default values of `haloColor`,
 * `selectedColor`, `activeColor`, and `foregroundColor` when those are not explicitly provided. Set to
 * `'dark'` when the basemap is dark (e.g. night or aerial) so that overlays remain legible against it.
 *
 * @property {string} [thumbnail]
 * URL to thumbnail image. Used in style switcher UI.
 *
 * @property {string} [haloColor]
 * Halo colour for elements rendered on top of the map (e.g. symbol outlines). Provides contrast
 * between overlay elements and the map background.
 *
 * @property {string} [selectedColor]
 * Theme colour for committed selection — used by map overlay components to indicate a selected
 * feature.
 *
 * @property {string} [activeColor]
 * Theme colour for the active (keyboard cursor) focus ring — shown on the item currently under the
 * keyboard cursor, whether or not it is committed to the selection.
 *
 * @property {string} [foregroundColor]
 * Foreground colour for elements rendered on top of the map (e.g. text or iconography in overlay
 * controls).
 *
 * @property {'vector' | 'raster' | 'wms' | 'ogc-vt'} [type]
 * Tile layer type: how the map provider builds the basemap source. When omitted, the standard Mapbox
 * GL vector tile path is used.
 *
 * - `'vector'` — standard Mapbox GL vector tile path. `url` should point to a Mapbox GL style
 * document.
 * - `'raster'` — XYZ raster tile source. `url` should be a tile URL template with `{x}`, `{y}`, `{z}`
 * placeholders.
 * - `'wms'` — WMS raster tile source. `url` should be the WMS service endpoint and `params` should
 * provide the WMS request parameters.
 * - `'ogc-vt'` — OGC API - Tiles vector tile source. `url` should point to an OGC style endpoint that
 * returns a Mapbox GL style document.
 *
 * @property {'hybrid' | 'vector'} [renderMode]
 * Sets the render mode on the OpenLayers `VectorTileLayer`. When omitted, OpenLayers defaults to
 * `'hybrid'`.
 *
 * - `'hybrid'` (default) — polygon and line elements are rendered as images, so pixels are scaled
 *   during zoom animations. Point symbols and texts are accurately rendered as vectors and can stay
 *   upright on rotated views, but get lifted above all polygon and line elements.
 * - `'vector'` — everything is rendered as vectors and the original render order is maintained. Use
 *   this mode for improved performance and visual experience on vector tile layers with not too many
 *   rendered features (e.g. for highlighting a subset of features of another layer with the same
 *   source).
 *
 * @property {string} url
 * URL for the style. For the default vector tile path and `'ogc-vt'`, a URL that returns a Mapbox GL
 * style document (Mapbox Style Specification). For `'raster'`, an XYZ tile URL template with `{x}`,
 * `{y}` and `{z}` placeholders. For `'wms'`, the WMS service endpoint (the GetMap URL).
 *
 * @property {Object} [params]
 * WMS request parameters. Passed directly to the OpenLayers `TileWMS` source. Most WMS GetMap requests
 * should include `LAYERS`.
 *
 * @property {[number, number, number, number]} [extent]
 * Bounding box `[minX, minY, maxX, maxY]` in EPSG:27700 — the units the OpenLayers provider's tile
 * grid is built in. When set, no tiles outside this area are requested, avoiding failed tile requests
 * where the basemap has no coverage. Omit to request tiles across the whole tile grid regardless of
 * real coverage (the default). Only limits which tiles are *requested* — panning and zooming outside
 * the extent is unaffected.
 */

/**
 * App-wide symbol appearance defaults. All properties are optional.
 * Color values may be a plain string or an object keyed by map style ID.
 *
 * @typedef {Object} SymbolDefaults
 *
 * @property {string} [symbol='pin']
 * Registered symbol ID to use. Built-in values: `'pin'`, `'circle'`, `'square'`, `'hexagon'`,
 * `'triangle'`, `'diamond'`. Ignored when `svgContent` is set.
 *
 * @property {'small' | 'medium' | 'large'} [size='medium']
 * Size of the symbol on the map: `'small'` is 75% and `'large'` 125% of `'medium'`. The shape and its
 * graphic scale; the white halo and the selected/active rings stay the same width. The [map
 * key](../plugins/map-key.md) always shows symbols at `'medium'`.
 *
 * @property {string} [svgContent]
 * Inner SVG path content (no `<svg>` wrapper) to render as the symbol. Use `{{token}}` placeholders
 * for colours. When set, `symbol` is ignored.
 *
 * @property {string} [viewBox='0 0 44 44']
 * SVG `viewBox` attribute. Use alongside `svgContent` when your paths use a different coordinate
 * space. Ignored by built-in symbols.
 *
 * @property {[number, number]} [anchor=[0.5, 0.5]]
 * Normalised `[x, y]` anchor point — which point on the symbol sits on the geographic coordinate. Each
 * built-in symbol has its own default: the tip for `'pin'`, the centroid for `'triangle'`, and the
 * centre for the others.
 *
 * @property {string | Record<string, string>} [backgroundColor='#ca3535']
 * Background fill colour of the symbol shape.
 *
 * @property {string | Record<string, string>} [foregroundColor='#ffffff']
 * Foreground fill colour — the inner graphic element (e.g. the dot inside a pin).
 *
 * @property {string} [graphic]
 * SVG `d` attribute value for the foreground graphic path. Replaces the inner shape (e.g. the dot
 * inside a pin) while keeping the background, halo and selection ring intact.
 */

/**
 * Configuration for a map marker.
 *
 * @typedef {Object} MarkerConfig
 *
 * @property {[number, number]} coords
 * Coordinates [lng, lat] or [easting, northing] depending on the CRS of the map provider.
 *
 * @property {string} id
 * Unique marker identifier. Use this ID to reference the marker when calling `removeMarker()`.
 *
 * @property {MarkerOptions} [options]
 * Optional marker appearance options. See [MarkerOptions](#markeroptions) below.
 */

/**
 * Options for customizing marker appearance. Any key corresponds to a token in the symbol's SVG template.
 * Color values may be a plain string or an object keyed by map style ID e.g. `{ outdoor: '#fff', dark: '#000' }`.
 *
 * @typedef {Object} MarkerOptions
 *
 * @property {string} [symbol]
 * Symbol to use for this marker. Built-in symbols: `'pin'`, `'circle'`, `'square'`, `'hexagon'`,
 * `'triangle'`, `'diamond'`. For a custom one-off symbol, use `svgContent` instead.
 *
 * @property {'small' | 'medium' | 'large'} [size]
 * Size of the marker's symbol — see {@link SymbolDefaults.size Symbol Config}.
 *
 * @property {string} [svgContent]
 * Inner SVG path content (no `<svg>` wrapper) to render instead of a registered symbol. Use
 * `{{token}}` placeholders for colours. When set, `symbol` is ignored.
 *
 * @property {string} [viewBox]
 * SVG `viewBox` attribute for the symbol. Use alongside `svgContent` when your paths use a different
 * coordinate space. Defaults to the registered symbol's `viewBox`, or `'0 0 44 44'`.
 *
 * @property {[number, number]} [anchor]
 * Normalised [x, y] anchor point — which point on the symbol sits on the geographic coordinate. On a
 * built-in symbol it's a fraction of the shape; on a custom SVG symbol it's a fraction of its
 * `viewBox`. See {@link SymbolDefaults.anchor Symbol Config: `anchor`}.
 *
 * @property {string | Record<string, string>} [backgroundColor]
 * Background fill colour of the symbol.
 *
 * @property {string | Record<string, string>} [foregroundColor]
 * Foreground fill colour of the symbol (e.g. the inner dot on a pin).
 *
 * @property {string} [graphic]
 * SVG `d` attribute value for the foreground graphic path. Replaces the foreground shape of the
 * symbol while keeping its background, halo and selection ring intact. Each built-in symbol
 * (`pin`, `circle`) provides a default dot; pass a different `d` string to swap it.
 * Use named values from `graphics.js` or supply your own path data.
 *
 * @example
 * import { graphics } from './config/symbolConfig.js'
 * markers.add('id', coords, { symbol: 'pin', graphic: graphics.cross })
 *
 * @property {string} [label]
 * Plain-text label for this marker. Serves two purposes:
 *
 * - **Accessible name** — always used as the `aria-label` on the marker SVG, even when no bubble is
 * visible.
 * - **Visible bubble** — rendered as a tooltip-style label above the symbol when `showLabel` is
 * `true`, or as a standalone label with a down-arrow when `symbol` is `null`.
 *
 * @property {boolean} [showLabel=false]
 * Whether to render a visible label bubble above the marker symbol. When `false`, `label` is still
 * used as the accessible name of the marker.
 */

/**
 * Options for a toast hint shown via `showHint()`.
 *
 * @typedef {Object} HintOptions
 *
 * @property {number} [duration=4000]
 * Auto-dismiss delay in milliseconds. Pass `0` to persist until `dismissHint()` is called.
 *
 * @property {string} [announce]
 * Plain-text override for the screen-reader announcement. Defaults to `text` with any HTML tags stripped.
 */

/**
 * Defines a panel that can be rendered in the UI at various breakpoints.
 *
 * @typedef {Object} PanelDefinition
 *
 * @property {PanelBreakpointConfig} desktop
 * Desktop breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
 *
 * @property {boolean} [focus=true]
 * Whether to move focus to the panel when it opens. Set to `false` to prevent the panel from receiving
 * focus — useful for panels present on page load, or informational panels that should not interrupt
 * the user's current flow. Modal panels always receive focus regardless of this setting.
 *
 * @property {string} [html]
 * HTML content to render in the panel.
 *
 * @property {string} id
 * Unique panel identifier. Use this ID to associate a button with the panel via the `panelId`
 * property.
 *
 * @property {string} label
 * Accessible label. Used as the panel heading.
 *
 * @property {PanelBreakpointConfig} mobile
 * Mobile breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
 *
 * @property {number | { top?: number, right?: number, bottom?: number, left?: number }} [paddingPercent=0]
 * Space to keep around `visibleGeometry`, as a percentage of the safe zone's size. Left and right use
 * its width, top and bottom its height. Limited to 0–25 on each side. See {@link
 * src/InteractiveMap/InteractiveMap.js#fitToBounds}.
 *
 * @property {boolean} [preferPan=true]
 * Whether to pan rather than zoom to show `visibleGeometry`. With `false`, the map fits the geometry
 * when the panel opens over it. See {@link src/InteractiveMap/InteractiveMap.js#fitToBounds}.
 *
 * @property {ComponentType} [render]
 * A React/Preact component to render as the panel content. Receives [Context](./context.md) as props
 * (or {@link PluginContext} when used in a plugin manifest).
 *
 * @property {PanelBreakpointConfig} tablet
 * Tablet breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
 *
 * @property {object | ((context: object) => object)} [visibleGeometry]
 * GeoJSON Feature, FeatureCollection or geometry to keep in view when the panel opens. Can be the
 * GeoJSON, or a function that receives the [Context](./context.md) and returns it. The function is
 * called each time the panel opens, however it opens, so it can return a shape that changes. If it
 * returns nothing, the map doesn't move. If the panel opens over any part of it, the map pans to
 * centre it in the safe zone, or zooms out to fit it if it doesn't fit at the current zoom. If it
 * isn't under the panel, including when it's off screen, the map doesn't move.
 */

/**
 * Descriptor for lazy-loading a plugin.
 *
 * @typedef {Object} PluginDescriptor
 *
 * @property {string} id
 * Unique plugin identifier.
 *
 * @property {() => Promise<PluginManifest>} load
 * Async function that loads and returns a {@link PluginManifest}.
 *
 * @property {Partial<PluginManifest>} [manifest]
 * Optional manifest overrides. Allows overriding properties of the loaded {@link PluginManifest}.
 */

/**
 * Definition for a custom icon that can be registered and used by buttons.
 *
 * @typedef {Object} IconDefinition
 *
 * @property {string} id
 * Unique icon identifier. Use this ID to reference the icon in button definitions via the `iconId`
 * property.
 *
 * @property {string} svgContent
 * Raw SVG content without the outer `<svg>` tag. The component will wrap your content in an
 * appropriately sized SVG element.
 */

/**
 * Describes a single row in the keyboard shortcuts help panel (opened via Shift+?).
 * Plugins register these via `PluginManifest.keyboardShortcuts`; core (built-in)
 * shortcuts share this same shape internally.
 *
 * @typedef {Object} KeyboardShortcutDefinition
 *
 * @property {string} command
 * HTML string describing the key combination, wrapped in `<kbd>` tags:
 *
 * @property {'viewport' | 'listbox' | 'global'} [context='viewport']
 * **Optional, default:** `'viewport'`
 *
 * @property {string} [group='Navigate']
 * **Optional, default:** `'Navigate'`
 *
 * @property {string} id
 * Unique shortcut identifier. Re-registering with an id already used by your plugin replaces that
 * entry.
 *
 * @property {string[]} [requiredConfig]
 * **Optional**
 *
 * @property {string} title
 * Accessible title shown in the help panel.
 *
 * @property {boolean} [visuallyHidden=false]
 * **Optional, default:** `false`
 */

/**
 * Manifest defining a plugin's buttons, panels, controls, API methods, and state.
 *
 * @typedef {Object} PluginManifest
 *
 * @property {Record<string, Function>} [api]
 * Public methods exposed by the plugin for external use. These methods can be called via the plugin
 * instance:
 *
 * @property {Object<string, ApplicationModeOptions>} [applicationModes]
 * The {@link PluginContext.setApplicationMode application modes} your plugin enters, keyed by mode id,
 * and what each one shows. Your plugin enters and leaves them with `setApplicationMode(id)` and
 * `clearApplicationMode(id)`.
 *
 * @property {ButtonDefinition[]} [buttons]
 * Button definitions to register in the UI.
 *
 * @property {ControlDefinition[]} [controls]
 * Custom control definitions to register in the UI.
 *
 * @property {IconDefinition[]} [icons]
 * Icon definitions to register in the icon registry.
 *
 * @property {ComponentType} [InitComponent]
 * A React/Preact component rendered when the plugin loads. Use this for initialisation logic, side
 * effects, or rendering hidden UI elements.
 *
 * @property {KeyboardShortcutDefinition[]} [keyboardShortcuts]
 * Keyboard shortcut definitions shown in the keyboard shortcuts help panel (opened via
 * <kbd>Shift</kbd> + <kbd>?</kbd>). Registering one only adds a row to the help panel — bind the
 * actual key handling separately, e.g. in your plugin's `InitComponent`.
 *
 * @property {PanelDefinition[]} [panels]
 * Panel definitions to register in the UI.
 *
 * @property {{ initialState: Record<string, any>, actions: Record<string, Function> }} [reducer]
 * Reducer configuration for plugin state management.
 */

/**
 * Function that performs reverse geocoding to get an address from coordinates.
 *
 * @typedef {(url: string, transformRequest: TransformRequestFn | undefined, crs: string, zoom: number, coord: [number, number]) => Promise<string | null>} ReverseGeocodeFn
 */

/**
 * Descriptor for lazy-loading a reverse geocode provider.
 *
 * @typedef {Object} ReverseGeocodeProviderDescriptor
 *
 * @property {() => Promise<ReverseGeocodeFn>} load
 * Load reverse geocode function.
 *
 * @property {TransformRequestFn} [transformRequest]
 * Request transformer.
 *
 * @property {string} [url]
 * Provider URL.
 */

/**
 * Function to transform outgoing requests (e.g., to add authentication headers).
 *
 * @typedef {(request: Request) => Request | Promise<Request>} TransformRequestFn
 */

/**
 * Configuration options for the InteractiveMap constructor.
 *
 * Some properties (zoom, center, minZoom, maxZoom, bounds, extent) are passed
 * directly to the underlying map engine. See your map provider's documentation
 * for detailed behaviour.
 *
 * @typedef {Object} InteractiveMapConfig
 *
 * @property {'light' | 'dark'} [appColorScheme='light']
 * Colour scheme used by the application. Determines the colours of panels, buttons and controls.
 *
 * @property {ApplicationModesConfig} [applicationModes]
 * Adjusts plugins' {@link setApplicationMode application modes}, or defines your own, keyed by mode
 * id. Plugins document the modes they set — for example the [draw
 * plugin](./plugins/draw.md#application-mode) sets `'draw'` while drawing or editing. Your settings
 * apply whenever that mode is current, whoever sets it.
 *
 * @property {boolean} [autoColorScheme=false]
 * Whether to automatically determine the colour scheme based on the user's system preferences.
 *
 * @property {string | Record<string, string>} [backgroundColor='var(--background-color)']
 * Background colour applied to the map container. Allows application background colour to compliment
 * the map style.
 *
 * @property {'buttonFirst' | 'hybrid' | 'inline' | 'mapOnly'} [behaviour='buttonFirst']
 * Determines how and when the map is displayed.
 *
 * @property {[number, number, number, number]} [bounds]
 * Initial bounds [west, south, east, north]. Equivalent to `extent`; use whichever matches your map
 * provider's terminology.
 *
 * @property {string} [buttonClass='im-c-open-map-button']
 * CSS class applied to the button used to open the map. The button is only displayed when the
 * `'behaviour'` is `hybrid` or `buttonFirst`.
 *
 * @property {string} [buttonText='Map view']
 * Text content displayed inside the button used to open the map. The button is only displayed when the
 * `behaviour` is `hybrid` or `buttonFirst`.
 *
 * @property {[number, number]} [center]
 * Initial centre [lng, lat] or [easting, northing] depending on the crs of the map provider.
 *
 * @property {string} [containerHeight='600px']
 * CSS height applied to the map container. Only used when the map is rendered inline; ignored when
 * displayed fullscreen.
 *
 * @property {string} [deviceNotSupportedText]
 * Message displayed when the user's device or browser is not supported.
 *
 * @property {boolean} [enableFullscreen=false]
 * Whether a toggle button is displayed to allow the map to enter fullscreen mode. The button is only
 * displayed when the map is rendered inline.
 *
 * @property {boolean} [enableMapControls=true]
 * Whether the map controls are displayed — a button that reveals on-screen move, zoom, and precision
 * buttons, plus a target point, typically used to place or select features on the map without a drag
 * gesture.
 *
 * @property {boolean} [enableMapLoading=false]
 * Whether a loading spinner and message are shown over the map until it has loaded. The spinner only
 * appears if loading takes longer than 200ms. The map's controls can't be reached until it has loaded,
 * or until {@link InteractiveMapConfig.mapLoadingTimeout mapLoadingTimeout} has passed.
 *
 * @property {boolean} [enableResetView=false]
 * Whether a reset view button is displayed. It moves the map to the configured `bounds` or `extent`,
 * or to `center` and `zoom` if no bounds are set, not to a view read from the URL. The safe zone
 * padding is applied.
 *
 * @property {boolean} [enableZoomControls=true]
 * Whether zoom control buttons are displayed. Zoom controls are not displayed when the interface type
 * is 'touch', or when `enableMapControls` is enabled.
 *
 * @property {[number, number, number, number]} [extent]
 * Initial extent [minX, minY, maxX, maxY]. Equivalent to `bounds`; use whichever matches your map
 * provider's terminology.
 *
 * @property {string} [genericErrorText]
 * Fallback error message shown when the map fails to load.
 *
 * @property {{ backLabel?: string, continueLabel?: string, continueEnabledWhen?: function }} [backAndContinue=null]
 * Shows Back and/or Continue navigation buttons in the actions bar when the map is fullscreen.
 * Intended for multi-step journey flows where the map is one step a user must complete before
 * proceeding.
 *
 * @property {boolean} [hasExitButton=false]
 * Whether an exit button is displayed. The exit button is only displayed when the behaviour is
 * `buttonFirst` or `hybrid` and the map is displayed fullscreen: `mapOnly` has no launcher button or
 * history entry to exit back to.
 *
 * @property {number | null} [hybridWidth]
 * Optional viewport width breakpoint (in pixels) used by the `hybrid` behaviour. When not set,
 * defaults to `maxMobileWidth`.
 *
 * @property {string} [keyboardHintText]
 * HTML string shown as a hint when the viewport receives keyboard focus, prompting the user to open
 * the keyboard shortcuts modal. It's also announced to screen reader users.
 *
 * @property {string} [mapHintText]
 * Visually hidden text, rendered immediately before the map for screen reader users, explaining that
 * it must be focused before keyboard commands work. Prefixed with {@link InteractiveMapConfig.mapLabel
 * mapLabel}, so multiple maps on one page can be told apart.
 *
 * @property {string} [mapLabel='Interactive map application']
 * The name of the map, read out by screen readers when the map is focused. Always set your own. It's
 * also prefixed onto {@link InteractiveMapConfig.mapHintText mapHintText}, so give each map on a page
 * a different name.
 *
 * @property {string} [mapLoadedText='Map loaded']
 * Announced to screen reader users in the map when it finishes loading, when {@link
 * InteractiveMapConfig.enableMapLoading enableMapLoading} is `true`.
 *
 * @property {string} [mapLoadingText='Loading map']
 * Message shown under the loading spinner when {@link InteractiveMapConfig.enableMapLoading
 * enableMapLoading} is `true`. It's also added to the map's accessible name while the map loads, so
 * screen readers hear it when the map is focused.
 *
 * @property {number} [mapLoadingTimeout=30000]
 * Milliseconds after which the loading spinner is removed and the map's controls can be used, even if
 * the map hasn't finished loading, when {@link InteractiveMapConfig.enableMapLoading enableMapLoading}
 * is `true`. `0` turns the timeout off, so the spinner stays until the map has loaded.
 *
 * @property {string} [mapLoadingTimeoutText='Map may not have loaded fully']
 * Announced to screen reader users in the map instead of {@link InteractiveMapConfig.mapLoadedText
 * mapLoadedText} when {@link InteractiveMapConfig.mapLoadingTimeout mapLoadingTimeout} has passed
 * before the map finished loading.
 *
 * @property {string} [mapControlsHintText]
 * Visually hidden text describing the map controls button, appended to {@link
 * InteractiveMapConfig.keyboardHintText keyboardHintText} when {@link
 * InteractiveMapConfig.enableMapControls enableMapControls} is `true`.
 *
 * @property {MapProviderDescriptor} [mapProvider]
 * A factory function that returns a map provider instance, e.g. `maplibreProvider()`.
 *
 * @property {'small' | 'medium' | 'large'} [mapSize='small']
 * Visual size of text and features in the map itself.
 *
 * @property {MapStyleConfig} [mapStyle]
 * Map style configuration.
 *
 * @property {string} [mapViewQueryParam='mv']
 * URL query parameter used to control fullscreen/hybrid/buttonFirst state. Override if the default
 * value clashes with an existing parameter on your page.
 *
 * @property {'sync' | 'readOnly' | 'none'} [urlPosition='sync']
 * Controls how map center and zoom interact with the page URL.
 *
 * @property {MarkerConfig[]} [markers]
 * Initial markers to display on the map.
 *
 * @property {Partial<SymbolDefaults>} [symbolDefaults]
 * App-wide defaults for symbol and marker appearance.
 *
 * @property {[number, number, number, number]} [maxExtent]
 * Maximum viewable extent [west, south, east, north]. Passed directly to the underlying map engine;
 * how it is enforced depends on the provider.
 *
 * @property {number} [maxMobileWidth=640]
 * Maximum viewport width (in pixels) considered to be a mobile device.
 *
 * @property {number} [maxZoom]
 * Maximum zoom level.
 *
 * @property {number} [minDesktopWidth=835]
 * Minimum viewport width (in pixels) considered to be a desktop device.
 *
 * @property {number} [minZoom]
 * Minimum zoom level.
 *
 * @property {number} [nudgePanDelta=5]
 * Smaller pan distance (in pixels) used for fine-grained panning interactions.
 *
 * @property {number} [nudgeZoomDelta=0.1]
 * Smaller zoom increment used for fine-grained zoom adjustments.
 *
 * @property {string} [pageTitle='Map view']
 * Supplementary text appended to the existing page title. Only used when the behaviour is
 * `buttonFirst` or `hybrid` and the map is displayed fullscreen.
 *
 * @property {number} [panDelta=100]
 * Distance (in pixels) the map pans during standard pan interactions.
 *
 * @property {PluginDescriptor[]} [plugins]
 * Optional extensions that add features such as datasets, search, or custom panels to the map.
 *
 * @property {boolean} [manageHistoryState=true]
 * Whether the library should manage browser history state (`pushState`/`replaceState`) when opening
 * and closing the map. Set to `false` in SPA frameworks (e.g. React Router, Docusaurus) that intercept
 * history API calls. When `false`, listen to the {@link app:opened} and {@link app:closed} events and
 * manage navigation in your router instead.
 *
 * @property {boolean} [preserveStateOnClose=false]
 * Controls whether closing the map destroys the map instance or hides it while preserving its current
 * state. When `true`, state is retained between open and close — for example in a map/list toggle, a
 * user can interact with the map, switch to the list view, then reopen the map and pick up exactly
 * where they left off. Only applies to the `hybrid` and `buttonFirst` behaviours.
 *
 * @property {boolean} [readMapText=false]
 * Whether map text labels can be selected and read aloud by assistive technologies.
 *
 * @property {ReverseGeocodeProviderDescriptor} [reverseGeocodeProvider]
 * A function that returns a reverse geocode provider used to convert map coordinates to a place name,
 * for example when announcing the current map position to screen reader users. Like the map provider,
 * it is only called when the map is opened so the provider code is not sent to the user unless needed.
 *
 * @property {TransformRequestFn} [transformRequest]
 * Function to transform outgoing requests, for example to add authentication headers. This option is
 * specific to MapLibre and is passed directly to the underlying MapLibre instance.
 *
 * @property {number} [zoom]
 * Initial zoom level.
 *
 * @property {number} [zoomDelta=1]
 * Amount to change the zoom level for standard zoom interactions.
 */

// Makes this file a module, so other files can import its types
export {}
