// src/types.js
// This file contains shared JSDoc type definitions used across the core codebase.
// These are used by TypeScript to generate .d.ts files.

/** @import { MouseEvent as ReactMouseEvent, ReactElement, ReactNode, RefObject } from 'react' */
/** @import { Feature, FeatureCollection, Geometry } from 'geojson' */
/** @import { Breakpoint, BreakpointDetector } from './utils/detectBreakpoint.js' */
/** @import { InterfaceType } from './utils/detectInterfaceType.js' */

/**
 * A functional component type. Uses React types for better IDE support (compatible with Preact via aliasing).
 *
 * It is written as a method type so that a component can declare a narrower props type, such as its
 * own plugin context, and still be accepted: TypeScript compares method parameters bivariantly.
 *
 * @typedef {{ bivarianceHack(props: PluginComponentProps): ReactNode }['bivarianceHack']} ComponentType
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
 * @property {AppConfig} appConfig
 * Application configuration passed to the InteractiveMap constructor.
 *
 * @property {AppState} appState
 * Current application state, such as the `breakpoint` and `interfaceType`.
 *
 * @property {Record<string, string>} [iconRegistry]
 * Registry of icons available for use in buttons and controls.
 *
 * @property {MapProvider} mapProvider
 * The map provider instance. Provides methods to interact with the underlying map engine.
 *
 * @property {MapState} mapState
 * Current map state, such as the `zoom`, `center` and `bounds`.
 *
 * @property {PluginConfig} [pluginConfig]
 * Plugin-specific configuration. Contains all properties from the {@link PluginDescriptor} except `id`
 * and `load`.
 *
 * @property {PluginState} [pluginState]
 * Plugin-specific state managed by the plugin's reducer, plus utilities for updating state.
 *
 * @property {PluginServices} services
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
 * @typedef {Record<string, ApplicationModeOptions | false>} ApplicationModesConfig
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
 * @property {ContextCallback<boolean>} [pressedWhen]
 * Reactive callback to determine if the item should appear checked. When set, the item renders as
 * `menuitemcheckbox`. Plugin buttons only.
 */

/**
 * Defines a button that can be rendered in the UI at various breakpoints.
 *
 * @typedef {Object} ButtonDefinition
 *
 * @property {string | ContextCallback<string>} [ariaControls]
 * Id of a custom control this button toggles, applied as `aria-controls`. Use when the button opens or
 * expands a custom control rendered elsewhere by the plugin. Can be a string or a function that
 * receives the [Context](./context.md) and returns the id.
 *
 * @property {string | ContextCallback<string | undefined>} [description]
 * Extra information shown in the button's tooltip, after the label when the label isn't shown, and
 * read by screen readers after the label. Can be a string or a function that receives the
 * [Context](./context.md) and returns the text. When the function returns nothing, the button has no
 * description.
 *
 * @property {ButtonBreakpointConfig} [desktop]
 * Desktop breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
 *
 * @property {ContextCallback<boolean>} [enableWhen]
 * Callback to determine if the button should be enabled. Returns `true` or `false`. Sets
 * `aria-disabled` accordingly. Only evaluated for plugin-defined buttons; use {@link
 * src/InteractiveMap/InteractiveMap.js#toggleButtonState toggleButtonState} for host buttons.
 *
 * @property {ContextCallback<boolean>} [excludeWhen]
 * Callback to determine if the button should be excluded from rendering entirely.
 *
 * @property {{ label: string, slotOrder?: number }} [group]
 * Groups this button with other buttons that share the same `label` (kebab-cased) — two or more
 * buttons sharing a group are rendered inside a semantic `<div role="group">` wrapper, collapsing
 * their visual borders into a single grouped unit.
 *
 * @property {ContextCallback<boolean>} [hiddenWhen]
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
 * @property {string | ContextCallback<string>} label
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
 * @property {ButtonClickHandler | null} [onClick]
 * Click handler for the button. Receives the event and [Context](./context.md).
 *
 * @property {boolean} [keepFocus=false]
 * When `true`, focus remains on the button after activation rather than moving elsewhere.
 *
 * @property {string} [panelId]
 * Associated panel identifier. When set, clicking the button toggles the panel open/closed.
 *
 * @property {ContextCallback<boolean>} [pressedWhen]
 * Callback to determine if the button should appear pressed. Sets `aria-pressed` accordingly. Only
 * evaluated for plugin-defined buttons; use {@link
 * src/InteractiveMap/InteractiveMap.js#toggleButtonState toggleButtonState} for host buttons.
 *
 * @property {ContextCallback<boolean>} [busyWhen]
 * Callback to determine if the action behind the button is in progress, for example while a check it
 * depends on is running. Sets `aria-busy` accordingly. Evaluated on every render, like a function
 * label.
 *
 * @property {ButtonBreakpointConfig} tablet
 * Tablet breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
 *
 * @property {'primary' | 'tertiary'} [variant]
 * Visual style of the button. `'primary'` fills the button with the primary button colour and
 * `'tertiary'` gives it a border. Without a variant the button has the default map button style.
 */

/**
 * Defines a custom control component that can be rendered in the UI at various breakpoints.
 *
 * @typedef {Object} ControlDefinition
 *
 * @property {string} [html]
 * HTML content to render in the control.
 *
 * @property {string} id
 * Unique control identifier.
 *
 * @property {string} label
 * Accessible label for the control.
 *
 * @property {ComponentType} [render]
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
 * @property {unknown} map
 * Underlying map instance. A plugin that uses it intersects `MapProvider` with the map library's
 * type, for example `MapProvider & { map: import('ol/Map.js').default }`.
 *
 * @property {{ supportedShortcuts: string[], supportsMapSizes: boolean }} capabilities
 * Map provider capabilities.
 *
 * @property {(config: MapInitConfig) => Promise<void>} initMap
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
 * @property {(bounds: [number, number, number, number] | Feature | FeatureCollection | Geometry,
 *   options?: { padding?: { top: number, right: number, bottom: number, left: number } }) => void} fitToBounds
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
 * @property {(point: ScreenPoint, options?: { radius?: number }) => MapFeature[]} getFeaturesAtPoint
 * Query rendered features at a screen pixel position (x from left edge, y from top edge of viewport).
 * `radius` is the search distance in pixels around the point.
 *
 * @property {(layerIds: string[]) => MapFeature[]} getVisibleFeatures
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
 * @property {(selectedFeatures: HighlightFeature[], activeFeatures: HighlightFeature[],
 *   stylesMap: Record<string, HighlightStyle> | null) => [number, number, number, number] | null | undefined}
 *   [updateHighlightedFeatures]
 * Experimental. Update highlighted features on the map. Returns the bounds of the highlighted features,
 * where the provider can work them out.
 *
 * @property {(direction: string) => string | null} [highlightNextLabel]
 * Experimental. Highlight the next label in the specified direction for keyboard navigation.
 *
 * @property {() => string | null} [highlightLabelAtCenter]
 * Experimental. Highlight the label nearest to the map center.
 *
 * @property {() => void} [clearHighlightedLabel]
 * Experimental. Clear any highlighted label.
 *
 * @property {string} [name]
 * Name of the provider class, for example `'MapLibreProvider'`. Plugins use it to choose an adapter.
 *
 * @property {'EPSG:4326' | 'EPSG:27700'} [crs]
 * Coordinate reference system, copied from the provider configuration.
 *
 * @property {{ move: (dx: number, dy: number, isLargeStep: boolean) => void, label?: string } | null}
 *   [activeMoveTarget]
 * Set by a plugin to take over the map controls' move buttons, for example to move a selected vertex.
 *
 * @property {() => boolean} [isBaseMapReady]
 * Whether the basemap has loaded.
 *
 * @property {(layerIds: string[]) => void} [setHoverCursor]
 * Show a pointer cursor over features on the given layers.
 *
 * @property {(symbolConfigs: SymbolStyle[], mapStyle: MapStyleConfig, symbolRegistry: SymbolRegistry,
 *   pixelRatio?: number) => Promise<void>} [addSymbolsToMap]
 * Rasterise and add each symbol's normal, active and selected images to the map.
 *
 * @property {(patternConfigs: PatternStyle[], mapStyleId: string, patternRegistry: PatternRegistry,
 *   pixelRatio?: number) => Promise<void>} [addPatternsToMap]
 * Rasterise and add each pattern's image to the map.
 *
 * @property {(normalImageId: string) => string | null} [getActiveSymbolImageId]
 * The image id of a registered symbol's active (keyboard cursor) variant.
 *
 * @property {(normalImageId: string) => string | null} [getSelectedSymbolImageId]
 * The image id of a registered symbol's selected variant.
 *
 * @property {(symbolDef: SizedSymbolDef) => { 'icon-anchor': string, 'icon-offset': number[] }}
 *   [getSymbolIconLayout]
 * The layout properties that place a symbol image on its point (MapLibre only).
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
 * URL of the MapLibre worker file. This is set for you with webpack, Vite and the UMD scripts.
 *
 * @property {'EPSG:4326' | 'EPSG:27700'} [crs='EPSG:4326']
 * The coordinate system the map uses. Coordinates you give the map, and coordinates it gives
 * back, are in this system.
 *
 * @property {string} [crsWorkerUrl]
 * URL of the projection file an `'EPSG:27700'` map needs. This is set for you with webpack, Vite
 * and the UMD scripts.
 *
 * @property {'uk' | 'world'} [zoomAlignment='uk']
 * Which zoom levels an `'EPSG:27700'` map uses. The values match the OpenLayers package's, so a
 * zoom level shows the same scale with either package. Has no effect on an `'EPSG:4326'` map.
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
 * @property {MapProviderConstructor} MapProvider
 * Map provider constructor.
 *
 * @property {MapProviderConfig} mapProviderConfig
 * Map provider configuration.
 *
 * @property {unknown} [mapFramework]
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
 * @property {Record<string, string>} [params]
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
 *
 * @example
 * import { graphics } from './config/symbolConfig.js'
 * markers.add('id', coords, { symbol: 'pin', graphic: graphics.cross })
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
 * @property {GeoJsonShape | ContextCallback<GeoJsonShape | null | undefined>} [visibleGeometry]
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
 * @property {Record<string, PluginApiMethod>} [api]
 * Public methods exposed by the plugin for external use. These methods can be called via the plugin
 * instance:
 *
 * @property {Record<string, ApplicationModeOptions>} [applicationModes]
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
 * @property {{ initialState: Record<string, unknown>, actions: Record<string, PluginReducerAction> }} [reducer]
 * Reducer configuration for plugin state management.
 */

/**
 * Function that performs reverse geocoding to get an address from coordinates.
 *
 * The provider uses its own default URL when `url` is undefined.
 *
 * @typedef {(url: string | undefined, transformRequest: TransformRequestFn | undefined, crs: string, zoom: number,
 *   coord: [number, number]) => Promise<string | null>} ReverseGeocodeFn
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
 * Function the map calls for each URL it requests, to change the URL or add headers (e.g., for
 * authentication). Receives the URL and the kind of resource (for example `'Style'`, `'Source'`,
 * `'SpriteJSON'` or `'Tile'`), the same as MapLibre's option.
 *
 * @typedef {(url: string, resourceType: string) => {
 *   url?: string,
 *   headers?: Record<string, string>,
 *   credentials?: RequestCredentials
 * } | null | undefined} MapTransformRequestFn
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
 * @property {{ backLabel?: string, continueLabel?: string, continueEnabledWhen?: ContinueEnabledCallback } | null} [backAndContinue=null]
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
 * Internal. Set by each engine package's `InteractiveMap`, which replaces any value passed in.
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
 * @property {MapTransformRequestFn} [transformRequest]
 * Function to transform outgoing requests, for example to add authentication headers. This option is
 * specific to MapLibre and is passed directly to the underlying MapLibre instance.
 *
 * @property {number} [zoom]
 * Initial zoom level.
 *
 * @property {number} [zoomDelta=1]
 * Amount to change the zoom level for standard zoom interactions.
 */

// -----------------------------------------------------------------------------
// Core runtime types
//
// These describe the objects the core passes around at runtime: the resolved configuration, the
// app and map state, the services, the registries and the plugin state. They are not part of the
// documented API pages, but plugins and components use them through the context hooks.
//
// A plugin adds its own state and configuration by intersection. For example, a plugin with a
// `mode` in its reducer state and a `layerId` option would declare:
//
//   DrawState = PluginState & { mode: string }
//   DrawContext = PluginContext & { pluginState: DrawState, pluginConfig: PluginConfig & { layerId: string } }
//
// and use `DrawContext` as the props type of its components and the context type of its callbacks.
// A plugin that uses the underlying map instance intersects the provider in the same way, for
// example `MapProvider & { map: import('ol/Map.js').default }`.
// -----------------------------------------------------------------------------

/**
 * GeoJSON input accepted wherever the core takes a shape to fit or keep in view.
 *
 * @typedef {Feature | FeatureCollection | Geometry} GeoJsonShape
 */

/**
 * Insets in pixels from each edge.
 *
 * @typedef {{ top: number, right: number, bottom: number, left: number }} Sides
 */

/**
 * Screen pixel position: x from the left edge and y from the top edge of the viewport.
 *
 * @typedef {{ x: number, y: number }} ScreenPoint
 */

/**
 * Props passed to a plugin component (render, InitComponent). The plugin context, plus the
 * plugin's buttons for InitComponent, plus the props a panel was opened with.
 *
 * @typedef {PluginContext & { buttonConfig?: Record<string, RegisteredButton | RegisteredMenuItem> }
 *   & Partial<PanelOpenProps>} PluginComponentProps
 */

/**
 * The context passed to button, menu item and panel callbacks such as `enableWhen` and `label`: the
 * {@link PluginContext}, except that callbacks of a plugin that has a reducer get `pluginState`, and
 * other callbacks get `pluginStates`, the state of every plugin keyed by plugin id.
 *
 * @typedef {Omit<PluginContext, 'pluginState'> & {
 *   pluginState?: PluginStateValues & { dispatch: (action: PluginAction) => void },
 *   pluginStates?: Record<string, PluginStateValues>
 * }} CallbackContext
 */

/**
 * A callback that receives the {@link CallbackContext} and returns a value. Written as a method type
 * so that a plugin can declare its own, narrower context type for the parameter.
 *
 * @template R
 * @typedef {{ bivarianceHack(context: CallbackContext): R }['bivarianceHack']} ContextCallback
 */

/**
 * Evaluates a config property that can be a value or a {@link ContextCallback}: a callback is called with
 * the context for the given plugin, and any other value is returned as it is. Returned by
 * `useEvaluateProp()`.
 *
 * @typedef {<T>(prop: T | ContextCallback<T>, pluginId?: string) => T} EvaluateProp
 */

/**
 * Says whether the current application mode hides an item: a button, panel or control, by its ids and
 * the plugin that owns it. Modal items are never hidden.
 *
 * @typedef {(item: { ids: string[], pluginId?: string, isModal?: boolean }) => boolean} ApplicationModeFilter
 */

/**
 * An item the renderers build for a layout slot or a panel body.
 *
 * @typedef {Object} SlotItem
 * @property {string} id
 * @property {'button' | 'group' | 'control' | 'panel'} [type]
 * @property {string} [slot]
 * @property {number} [order]
 * @property {string} [tab]
 * @property {ReactElement} element
 */

/**
 * A button click handler. Receives React's mouse event for the click and the {@link CallbackContext}.
 *
 * @typedef {{
 *   bivarianceHack(event: ReactMouseEvent<HTMLElement>, context: CallbackContext): void
 * }['bivarianceHack']} ButtonClickHandler
 */

/**
 * Decides whether the Continue button of `backAndContinue` is enabled.
 *
 * @typedef {(context: { pluginStates: Record<string, PluginStateValues>, mapState: MapState }) => boolean}
 *   ContinueEnabledCallback
 */

/**
 * The values held in a plugin's reducer state.
 *
 * @typedef {Record<string, unknown>} PluginStateValues
 */

/**
 * An action dispatched to a plugin's reducer.
 *
 * @typedef {{ type: string, payload?: unknown }} PluginAction
 */

/**
 * The members every plugin state has: a dispatch scoped to the plugin and a registry of refs. A
 * plugin intersects this with its own state values, for example `PluginState & { mode: string }`.
 *
 * @typedef {Object} PluginState
 * @property {(action: PluginAction) => void} dispatch - dispatches an action to the plugin's reducer
 * @property {Record<string, RefObject<HTMLElement | null>>} refs - the plugin's refs, by key
 * @property {(key: string) => RefObject<HTMLElement | null>} useRef - returns the plugin's ref for a key,
 *   creating it the first time
 */

/**
 * A plugin's configuration: the properties of its {@link PluginDescriptor} other than `id`, `load` and
 * `manifest`, plus its `pluginId`. A plugin intersects this with its own options.
 *
 * @typedef {{ pluginId?: string } & Record<string, unknown>} PluginConfig
 */

/**
 * The context passed as the first argument to a plugin API method.
 *
 * @typedef {PluginContext & { pluginId: string }} PluginApiContext
 */

/**
 * A plugin API method. Receives the {@link PluginApiContext} followed by the caller's arguments.
 *
 * @typedef {{ bivarianceHack(context: PluginApiContext, ...args: unknown[]): unknown }['bivarianceHack']}
 *   PluginApiMethod
 */

/**
 * A plugin reducer action handler. Returns the next state.
 *
 * @typedef {{ bivarianceHack(state: PluginStateValues, payload: unknown): PluginStateValues }['bivarianceHack']}
 *   PluginReducerAction
 */

/**
 * A plugin instance as returned by `services.getPlugin()`: the descriptor the host passed in, with the
 * plugin's API methods added once it has loaded.
 *
 * @typedef {PluginDescriptor & Record<string, unknown>} PluginInstance
 */

/**
 * A plugin as held in the plugin registry. The core's own buttons, panels and controls are
 * registered as a plugin with the id `'appConfig'` and only a manifest.
 *
 * @typedef {Object} RegisteredPlugin
 * @property {string} id
 * @property {CoreManifest} manifest
 * @property {ComponentType} [InitComponent]
 * @property {Record<string, PluginApiMethod>} [api]
 * @property {PluginManifest['reducer']} [reducer]
 * @property {PluginConfig} [config]
 * @property {PluginInstance} [_originalPlugin]
 */

/**
 * A manifest as registered: a plugin manifest, or the core's own buttons, panels, controls and
 * icons.
 *
 * @typedef {Omit<PluginManifest, 'buttons' | 'controls'> & {
 *   buttons?: Array<ButtonDefinition | CoreButtonDefinition>,
 *   controls?: CoreControlDefinition[]
 * }} CoreManifest
 */

/**
 * A core button definition. Core buttons can also have a function `iconId` and a `label` function
 * that returns nothing. The button renderer also reads `href`, `exclusiveSlot` and
 * `expandedWhen`, which the ButtonDefinition docs do not list.
 *
 * @typedef {Omit<ButtonDefinition, 'iconId' | 'label'> & {
 *   iconId?: string | ContextCallback<string>,
 *   label: string | ContextCallback<string | undefined>,
 *   isExpanded?: boolean,
 *   expandedWhen?: ContextCallback<boolean>,
 *   href?: string | ContextCallback<string>,
 *   exclusiveSlot?: boolean
 * }} CoreButtonDefinition
 */

/**
 * A button as held in the button registry. CoreButtonDefinition is used because every
 * ButtonDefinition is also a CoreButtonDefinition. Buttons added with `addButton()` have no `id`.
 *
 * @typedef {Omit<CoreButtonDefinition, 'id'> & { id?: string, pluginId?: string, isMenuItem?: false }}
 *   RegisteredButton
 */

/**
 * A menu item as held in the button registry, next to the buttons.
 *
 * @typedef {MenuItemDefinition & { pluginId?: string, isMenuItem: true }} RegisteredMenuItem
 */

/**
 * A panel's breakpoint config as the renderers read it. The renderers also read `order`, as for
 * buttons and controls, which the PanelBreakpointConfig docs do not list.
 *
 * @typedef {PanelBreakpointConfig & { order?: number }} RegisteredPanelBreakpointConfig
 */

/**
 * A panel as held in the panel registry. Panels added with `addPanel()` can have `html` and a
 * `render` of `null`, and have no `id`. The renderers also read `inline`, as for buttons, which the PanelDefinition docs
 * do not list.
 *
 * @typedef {Omit<PanelDefinition, 'id' | 'render' | 'html' | 'mobile' | 'tablet' | 'desktop'> & {
 *   id?: string,
 *   pluginId?: string,
 *   render?: ComponentType | null,
 *   html?: string | null,
 *   inline?: boolean,
 *   mobile: RegisteredPanelBreakpointConfig,
 *   tablet: RegisteredPanelBreakpointConfig,
 *   desktop: RegisteredPanelBreakpointConfig
 * }} RegisteredPanel
 */

/**
 * A button added with `addButton()`. Host buttons can also set their initial disabled, hidden and
 * expanded states. `isDisabled` and `isHidden` are described in the ButtonDefinition docs page.
 *
 * @typedef {Omit<ButtonDefinition, 'id'> & { isDisabled?: boolean, isHidden?: boolean, isExpanded?: boolean }}
 *   HostButtonDefinition
 */

/**
 * A core control definition. Core controls can also have an `excludeWhen` callback. The renderers also
 * read `inline`, as for buttons and panels, which the ControlDefinition docs do not list.
 *
 * @typedef {ControlDefinition & { excludeWhen?: ContextCallback<boolean>, inline?: boolean }}
 *   CoreControlDefinition
 */

/**
 * A control as held in the control registry. Controls added with `addControl()` can have `html`
 * instead of `render`.
 *
 * @typedef {Omit<CoreControlDefinition, 'render'> & {
 *   pluginId?: string,
 *   render?: ComponentType,
 *   html?: string | ContextCallback<string>
 * }} RegisteredControl
 */

/**
 * @typedef {ReturnType<typeof import('./services/eventBus.js').createEventBus>} EventBus
 * @typedef {ReturnType<typeof import('./App/registry/buttonRegistry.js').createButtonRegistry>} ButtonRegistry
 * @typedef {ReturnType<typeof import('./App/registry/panelRegistry.js').createPanelRegistry>} PanelRegistry
 * @typedef {ReturnType<typeof import('./App/registry/controlRegistry.js').createControlRegistry>} ControlRegistry
 * @typedef {ReturnType<typeof import('./App/registry/pluginRegistry.js').createPluginRegistry>} PluginRegistry
 * @typedef {ReturnType<typeof import('./App/registry/keyboardShortcutRegistry.js').createKeyboardShortcutRegistry>}
 *   KeyboardShortcutRegistry
 * @typedef {ReturnType<typeof import('./App/registry/spatialListRegistry.js').createSpatialListRegistry>}
 *   SpatialListRegistry
 * @typedef {ReturnType<typeof import('./services/symbolRegistry.js').createSymbolRegistry>} SymbolRegistry
 * @typedef {ReturnType<typeof import('./services/patternRegistry.js').createPatternRegistry>} PatternRegistry
 * @typedef {ReturnType<typeof import('./InteractiveMap/mapLoadingOverlay.js').createLoadingOverlay>} MapLoadingOverlay
 * @typedef {ReturnType<typeof import('./services/mapFocus.js').createMapFocus>} MapFocus
 * @typedef {ReturnType<typeof import('./services/announcer.js').createAnnouncer>} Announce
 * @typedef {ReturnType<typeof import('./services/hints.js').createHints>} Hints
 */

/**
 * The {@link InteractiveMapConfig} properties that always have a value after the defaults are applied.
 *
 * @typedef {'appColorScheme' | 'autoColorScheme' | 'backgroundColor' | 'behaviour' | 'buttonClass'
 *   | 'buttonText' | 'containerHeight' | 'deviceNotSupportedText' | 'enableFullscreen' | 'enableMapControls'
 *   | 'enableMapLoading' | 'enableResetView' | 'enableZoomControls' | 'genericErrorText' | 'hasExitButton'
 *   | 'keyboardHintText' | 'mapHintText' | 'mapLabel' | 'mapLoadedText' | 'mapLoadingText'
 *   | 'mapLoadingTimeout' | 'mapLoadingTimeoutText' | 'mapSize' | 'manageHistoryState' | 'mapViewQueryParam'
 *   | 'urlPosition' | 'maxMobileWidth' | 'minDesktopWidth' | 'mapControlsHintText' | 'nudgePanDelta'
 *   | 'nudgeZoomDelta' | 'panDelta' | 'pageTitle' | 'preserveStateOnClose' | 'readMapText' | 'zoomDelta'}
 *   ConfigDefaultKeys
 */

/**
 * The default configuration (src/config/defaults.js).
 *
 * @typedef {Required<Pick<InteractiveMapConfig, ConfigDefaultKeys>> & {
 *   backAndContinue: null,
 *   hybridWidth: null,
 *   mapProvider: null,
 *   reverseGeocodeProvider: null
 * }} ConfigDefaults
 */

/**
 * The configuration after the defaults are applied (`mergeConfig`). The `id` is the one passed in, which
 * InteractiveMap always does, so the app options have it.
 *
 * @typedef {Omit<InteractiveMapConfig, ConfigDefaultKeys | 'mapProvider' | 'reverseGeocodeProvider'>
 *   & Required<Pick<InteractiveMapConfig, ConfigDefaultKeys>>
 *   & {
 *     id?: string,
 *     title?: string,
 *     mapProvider?: MapProviderDescriptor | null,
 *     reverseGeocodeProvider?: ReverseGeocodeProviderDescriptor | null
 *   }} ResolvedConfig
 */

/**
 * The options InteractiveMap passes to the app when it loads, on top of the resolved configuration.
 *
 * @typedef {ResolvedConfig & {
 *   id: string,
 *   initialBreakpoint: Breakpoint,
 *   initialInterfaceType: InterfaceType,
 *   focusOnMount?: boolean,
 *   eventBus: EventBus,
 *   mapLoading?: MapLoadingOverlay | null,
 *   breakpointDetector: BreakpointDetector,
 *   handleExitClick: () => void
 * }} AppOptions
 */

/**
 * The options of `initialiseApp()`: the app options plus the loaded map provider.
 *
 * @typedef {AppOptions & {
 *   MapProvider: MapProviderConstructor,
 *   mapProviderConfig: MapProviderConfig,
 *   mapFramework?: unknown
 * }} InitialiseAppOptions
 */

/**
 * The app options that the app configuration replaces or leaves out.
 *
 * @typedef {'mapProvider' | 'plugins'} AppConfigOmittedKeys
 */

/**
 * The app configuration, as returned by `useConfig()` and passed to plugins as `appConfig`: the app
 * options with the map provider instance and the registries.
 *
 * @typedef {Omit<AppOptions, AppConfigOmittedKeys> & {
 *   mapProvider: MapProvider,
 *   buttonRegistry: ButtonRegistry,
 *   panelRegistry: PanelRegistry,
 *   controlRegistry: ControlRegistry,
 *   pluginRegistry: PluginRegistry,
 *   keyboardShortcutRegistry: KeyboardShortcutRegistry,
 *   spatialListRegistry: SpatialListRegistry
 * }} AppConfig
 */

/**
 * The props a panel was opened with.
 *
 * @typedef {Object} PanelOpenProps
 * @property {EventTarget | null} [triggeringElement] - the element that opened the panel, which gets focus
 *   back when it closes
 * @property {string} [context] - extra information for the panel's content
 */

/**
 * An open panel in the app state.
 *
 * @typedef {{ props: PanelOpenProps, focusOnOpen?: boolean }} OpenPanel
 */

/**
 * An entry in the application mode stack.
 *
 * @typedef {{ id: string, include: string[] | null, exclude: string[] | null }} ApplicationModeEntry
 */

/**
 * The app reducer state.
 *
 * @typedef {Object} AppStateValues
 * @property {boolean | null} appVisible
 * @property {boolean} isLayoutReady
 * @property {boolean} arePluginsEvaluated
 * @property {Breakpoint} breakpoint
 * @property {InterfaceType} interfaceType
 * @property {'light' | 'dark'} preferredColorScheme
 * @property {boolean} prefersReducedMotion
 * @property {boolean} isFullscreen
 * @property {Sides | null} safeZoneInset
 * @property {Set<string>} disabledButtons
 * @property {Set<string>} hiddenButtons
 * @property {Set<string>} pressedButtons
 * @property {Set<string>} expandedButtons
 * @property {ApplicationModeEntry[]} applicationModeEntries
 * @property {'small' | 'large'} nudgeStepSize
 * @property {Record<string, OpenPanel>} openPanels
 * @property {Record<string, OpenPanel>} previousOpenPanels
 * @property {boolean} listboxIsActive
 * @property {boolean} syncMapPadding
 * @property {PluginRegistry} pluginRegistry
 * @property {ButtonRegistry} buttonRegistry
 * @property {PanelRegistry} panelRegistry
 * @property {ControlRegistry} controlRegistry
 * @property {Record<string, RegisteredButton | RegisteredMenuItem>} buttonConfig
 * @property {Record<string, RegisteredPanel>} panelConfig
 * @property {Record<string, RegisteredControl>} controlConfig
 */

/**
 * An action dispatched to the app or map reducer.
 *
 * @typedef {{ type: string, payload?: unknown }} AppAction
 */

/**
 * An app reducer action handler. Returns the next state.
 *
 * @typedef {{ bivarianceHack(state: AppStateValues, payload: unknown): AppStateValues }['bivarianceHack']}
 *   AppActionHandler
 */

/**
 * Refs to the layout's regions.
 *
 * @typedef {Object} LayoutRefs
 * @property {RefObject<HTMLDivElement | null>} appContainerRef
 * @property {RefObject<HTMLDivElement | null>} sideRef
 * @property {RefObject<HTMLDivElement | null>} mainRef
 * @property {RefObject<HTMLDivElement | null>} headerRef
 * @property {RefObject<HTMLDivElement | null>} topRef
 * @property {RefObject<HTMLDivElement | null>} topLeftColRef
 * @property {RefObject<HTMLDivElement | null>} topMiddleColRef
 * @property {RefObject<HTMLDivElement | null>} topRightColRef
 * @property {RefObject<HTMLDivElement | null>} leftRef
 * @property {RefObject<HTMLDivElement | null>} leftTopRef
 * @property {RefObject<HTMLDivElement | null>} leftBottomRef
 * @property {RefObject<HTMLDivElement | null>} middleRef
 * @property {RefObject<HTMLDivElement | null>} rightRef
 * @property {RefObject<HTMLDivElement | null>} rightTopRef
 * @property {RefObject<HTMLDivElement | null>} rightBottomRef
 * @property {RefObject<HTMLDivElement | null>} drawerRef
 * @property {RefObject<HTMLDivElement | null>} bottomRef
 * @property {RefObject<HTMLDivElement | null>} bottomLeftColRef
 * @property {RefObject<HTMLDivElement | null>} bottomRightColRef
 * @property {RefObject<HTMLDivElement | null>} bottomRightRef
 * @property {RefObject<HTMLDivElement | null>} attributionsRef
 * @property {RefObject<HTMLDivElement | null>} actionsRef
 * @property {RefObject<HTMLDivElement | null>} bannerRef
 * @property {RefObject<HTMLDivElement | null>} modalRef
 * @property {RefObject<HTMLDivElement | null>} viewportRef
 */

/**
 * The rendered buttons' elements, by button id.
 *
 * @typedef {RefObject<Record<string, HTMLElement | null>>} ButtonRefs
 */

/**
 * The app state, as returned by `useApp()` and passed to plugins as `appState`.
 *
 * @typedef {AppStateValues & {
 *   dispatch: (action: AppAction) => void,
 *   layoutRefs: LayoutRefs,
 *   buttonRefs: ButtonRefs,
 *   keyboardShortcutRegistry: KeyboardShortcutRegistry,
 *   spatialListRegistry: SpatialListRegistry
 * }} AppState
 */

/**
 * What `crossHair.getDetail()` returns.
 *
 * @typedef {{ state: string, point: ScreenPoint, zoom: number, coords: [number, number] }} CrossHairDetail
 */

/**
 * The cross hair (target point) state. The methods are attached once the map is ready.
 *
 * @typedef {Object} CrossHairState
 * @property {boolean} isVisible
 * @property {boolean} isPinnedToMap
 * @property {string} state
 * @property {[number, number]} [coords]
 * @property {(coords: [number, number], state?: string) => void} [pinToMap]
 * @property {() => void} [fixAtCenter]
 * @property {() => void} [remove]
 * @property {() => void} [show]
 * @property {() => void} [hide]
 * @property {(state: string) => void} [setStyle]
 * @property {() => CrossHairDetail} [getDetail]
 * @property {(() => void) | null} [activate] - set by a plugin to act when the cross hair button is clicked
 */

/**
 * A marker in the map state.
 *
 * @typedef {MarkerOptions & {
 *   id: string,
 *   coords: [number, number],
 *   x?: number,
 *   y?: number,
 *   isVisible?: boolean
 * }} MarkerItem
 */

/**
 * The markers state. The methods are attached once the map is ready.
 *
 * @typedef {Object} MarkersState
 * @property {MarkerItem[]} items
 * @property {(id: string, coords: [number, number], options?: MarkerOptions) => void} [add]
 * @property {(id: string, options?: MarkerOptions & { coords?: [number, number] }) => void} [update]
 * @property {(id: string) => void} [remove]
 * @property {(id: string) => MarkerItem | undefined} [getMarker]
 * @property {Map<string, HTMLElement>} [markerRefs]
 */

/**
 * The map reducer state.
 *
 * @typedef {Object} MapStateValues
 * @property {boolean} isMapReady
 * @property {MapProvider | null} mapProvider
 * @property {MapStyleConfig | null | undefined} mapStyle
 * @property {MapStyleConfig[]} mapStyles
 * @property {'small' | 'medium' | 'large'} mapSize
 * @property {[number, number]} [center]
 * @property {number} [zoom]
 * @property {[number, number, number, number]} [bounds]
 * @property {number | null} resolution
 * @property {boolean | null} isAtMaxZoom
 * @property {boolean | null} isAtMinZoom
 * @property {boolean} isUserMove
 * @property {{ center: [number, number], zoom: number } | null} resetViewTarget
 * @property {boolean} isResetViewTargetKnown
 * @property {CrossHairState} crossHair
 * @property {MarkersState} markers
 */

/**
 * A map reducer action handler. Returns the next state.
 *
 * @typedef {{ bivarianceHack(state: MapStateValues, payload: unknown): MapStateValues }['bivarianceHack']}
 *   MapActionHandler
 */

/**
 * The map state, as returned by `useMap()` and passed to plugins as `mapState`.
 *
 * @typedef {MapStateValues & { mapSizeScale: number, dispatch: (action: AppAction) => void }} MapState
 */

/**
 * The core services, as returned by `useService()` and passed to plugins as `services`.
 *
 * @typedef {Object} PluginServices
 * @property {Announce} announce
 * @property {Hints} hints
 * @property {(zoom: number, center: [number, number]) => Promise<string | null | undefined>} reverseGeocode
 * @property {EventBus} eventBus
 * @property {RefObject<HTMLDivElement | null>} mapStatusRef
 * @property {MapFocus['focus']} focusMap
 * @property {MapFocus} mapFocus
 * @property {() => void} closeApp
 * @property {SymbolRegistry} symbolRegistry
 * @property {PatternRegistry} patternRegistry
 * @property {(pluginId: string) => PluginInstance | undefined} getPlugin
 */

/**
 * The options `initMap()` receives: the app configuration with the starting view and the map style.
 *
 * @typedef {AppConfig & {
 *   pixelRatio: number,
 *   container: HTMLElement | null,
 *   padding: Sides | null,
 *   center?: [number, number],
 *   zoom?: number,
 *   bounds?: [number, number, number, number],
 *   mapStyle: MapStyleConfig,
 *   mapSize: 'small' | 'medium' | 'large'
 * }} MapInitConfig
 */

/**
 * A rendered feature returned by `getFeaturesAtPoint()` and `getVisibleFeatures()`.
 *
 * @typedef {Object} MapFeature
 * @property {string | number} [id]
 * @property {{ id: string }} layer
 * @property {Geometry} geometry
 * @property {Record<string, unknown> | null} properties
 */

/**
 * A feature to highlight with `updateHighlightedFeatures()`.
 *
 * @typedef {Object} HighlightFeature
 * @property {string | number} featureId
 * @property {string} layerId
 * @property {string} [idProperty]
 * @property {Geometry} [geometry]
 */

/**
 * The highlight style for a layer.
 *
 * @typedef {Object} HighlightStyle
 * @property {string} stroke
 * @property {string} selectionStroke
 * @property {string} fill
 * @property {number} strokeWidth
 * @property {number} activeStrokeWidth
 */

/**
 * The options a map provider is constructed with.
 *
 * @typedef {Object} MapProviderOptions
 * @property {unknown} [mapFramework]
 * @property {MapProviderConfig} mapProviderConfig
 * @property {Record<string, string>} events
 * @property {EventBus} eventBus
 */

/**
 * A map provider class.
 *
 * @typedef {new (options: MapProviderOptions) => MapProvider} MapProviderConstructor
 */

/**
 * A built-in path symbol. The halo and rings are drawn around `path` at a fixed width. Other keys are
 * default token values.
 *
 * @typedef {{
 *   id: string,
 *   path: string,
 *   bounds: [number, number, number, number],
 *   anchorPoint: [number, number],
 *   graphicCentre: [number, number],
 *   graphic?: string,
 *   svg?: undefined,
 *   viewBox?: string,
 *   anchor?: number[]
 * } & Record<string, unknown>} PathSymbolDef
 */

/**
 * An SVG template symbol, registered with `symbolRegistry.register()` or given inline as `svgContent`.
 * Other keys are default token values for the template.
 *
 * @typedef {{
 *   id?: string,
 *   svg: string,
 *   viewBox?: string,
 *   anchor?: number[],
 *   path?: undefined
 * } & Record<string, unknown>} SvgSymbolDef
 */

/**
 * A symbol definition: a built-in path symbol or an SVG template symbol.
 *
 * @typedef {PathSymbolDef | SvgSymbolDef} SymbolDef
 */

/**
 * A built-in path symbol sized for a symbol size.
 *
 * @typedef {PathSymbolDef & {
 *   scale: number,
 *   viewBox: string,
 *   anchor: number[],
 *   bodyBox: [number, number, number, number],
 *   transform: string
 * }} SizedPathSymbolDef
 */

/**
 * An SVG template symbol sized for a symbol size.
 *
 * @typedef {SvgSymbolDef & { viewBox: string, anchor: number[], bodyBox?: undefined }} SizedSvgSymbolDef
 */

/**
 * A symbol definition sized for a symbol size, with the `viewBox` and `anchor` for that size.
 *
 * @typedef {SizedPathSymbolDef | SizedSvgSymbolDef} SizedSymbolDef
 */

/**
 * The symbol properties of a layer or dataset style that a map provider turns into a map image.
 *
 * @typedef {{
 *   symbol?: string,
 *   symbolSvgContent?: string,
 *   symbolSize?: 'small' | 'medium' | 'large',
 *   symbolViewBox?: string,
 *   symbolAnchor?: [number, number]
 * } & Record<string, unknown>} SymbolStyle
 */

/**
 * The pattern properties of a layer or dataset style that a map provider turns into a map image.
 *
 * @typedef {{
 *   fillPattern?: string,
 *   fillPatternSvgContent?: string,
 *   fillPatternForegroundColor?: string | Record<string, string>,
 *   fillPatternBackgroundColor?: string | Record<string, string>,
 *   stroke?: string | Record<string, string> | null
 * } & Record<string, unknown>} PatternStyle
 */

// Makes this file a module, so other files can import its types
export {}
