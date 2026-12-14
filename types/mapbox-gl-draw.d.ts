// Declarations for the parts of @mapbox/mapbox-gl-draw 1.5 that this project uses. The package ships
// no types. The draw plugin's MapLibre adapter also deep-imports three files from the package's
// `src/` folder through relative `node_modules` paths (the package's `exports` field does not expose
// them); those are matched by the wildcard module declarations at the end of this file.

declare module '@mapbox/mapbox-gl-draw' {
  import type {
    Feature,
    FeatureCollection,
    Geometry,
    LineString,
    MultiLineString,
    MultiPoint,
    MultiPolygon,
    Point,
    Polygon
  } from 'geojson'
  import type { Map as MaplibreMap, Point as ScreenPoint } from 'maplibre-gl'

  /** The geometry types a draw feature can hold */
  export type DrawGeometry =
    Point | LineString | Polygon | MultiPoint | MultiLineString | MultiPolygon

  /** A position held by a draw feature: always a `[lng, lat]` pair */
  export type DrawPosition = [number, number]

  /** Coordinates held by a draw feature: a Point, LineString or Polygon */
  export type DrawCoordinates = DrawPosition | DrawPosition[] | DrawPosition[][]

  /** A GeoJSON feature as returned by `draw.get()` and `DrawFeature.toGeoJSON()` */
  export type DrawGeoJSONFeature = Feature<
    DrawGeometry,
    Record<string, unknown>
  > & { id: string }

  /** All of draw's features, as returned by `draw.getAll()` */
  export interface DrawFeatureCollection extends FeatureCollection<
    DrawGeometry,
    Record<string, unknown>
  > {
    features: DrawGeoJSONFeature[]
  }

  /** Properties of a feature passed to a mode's `toDisplayFeatures` */
  export interface DrawDisplayProperties {
    id?: string
    active?: string
    meta?: string
    parent?: string
    coord_path?: string
    [key: string]: unknown
  }

  /** A feature passed to (and pushed from) a mode's `toDisplayFeatures` */
  export type DrawDisplayFeature = Feature<DrawGeometry, DrawDisplayProperties>

  /** One selected coordinate, as passed to `setSelectedCoordinates` */
  export interface DrawSelectedCoordinate {
    coord_path: string
    feature_id: string
  }

  /**
   * A feature in draw's internal store (mapbox-gl-draw's `Feature` class and its Point,
   * LineString and Polygon subclasses). `C` is the shape of the coordinates.
   */
  export interface DrawFeature<C extends DrawCoordinates = DrawCoordinates> {
    id: string
    type: string
    properties: Record<string, unknown>
    coordinates: C
    changed(): void
    isValid(): boolean
    incomingCoords(coords: C): void
    setCoordinates(coords: C): void
    getCoordinates(): C
    getCoordinate(path: string): DrawPosition
    updateCoordinate(path: string, lng: number, lat: number): void
    removeCoordinate(path: string): void
    addCoordinate(path: string, lng: number, lat: number): void
    setProperty(property: string, value: unknown): void
    toGeoJSON(): DrawGeoJSONFeature
  }

  /** Draw's internal feature store (`ctx.store`) */
  export interface DrawStore {
    render(): void
    add(feature: DrawFeature, options?: { silent?: boolean }): DrawStore
    delete(
      featureIds: string | string[],
      options?: { silent?: boolean }
    ): DrawStore
    get(id: string): DrawFeature | undefined
    getAll(): DrawFeature[]
    featureChanged(featureId: string, options?: { silent?: boolean }): DrawStore
  }

  /** Draw's shared context (`this._ctx` inside a mode) */
  export interface DrawContext {
    api: MapboxDraw
    store: DrawStore
    map: MaplibreMap
    container: HTMLElement
  }

  /** The point and coordinate data on a map event, as mapbox-gl-draw passes it to a mode */
  export interface DrawMapEventBase {
    lngLat: { lng: number; lat: number }
    /** The screen position, as MapLibre's map event gives it */
    point: ScreenPoint
    /** Set by mapbox-gl-draw on events over one of its own features */
    featureTarget?: {
      properties: DrawDisplayProperties
      geometry?: Geometry
    }
    type?: string
  }

  /** A mouse event passed to a mode's mouse handlers */
  export interface DrawMouseEvent extends DrawMapEventBase {
    originalEvent: MouseEvent
  }

  /** A touch event passed to a mode's touch handlers */
  export interface DrawTouchEvent extends DrawMapEventBase {
    originalEvent: TouchEvent
  }

  /** Options passed to `changeMode` and on to the new mode's `onSetup` */
  export type DrawModeOptions = Record<string, unknown>

  /**
   * The `this` of every mode function: mapbox-gl-draw's `ModeInterface` and its accessors
   * (src/modes/mode_interface.js and mode_interface_accessors.js).
   */
  export interface DrawModeInterface {
    map: MaplibreMap
    _ctx: DrawContext
    setSelected(features: string | string[]): DrawStore
    setSelectedCoordinates(coords: DrawSelectedCoordinate[]): void
    getSelected(): DrawFeature[]
    getSelectedIds(): string[]
    isSelected(id: string): boolean
    /** Returns undefined when the store holds no feature with this id */
    getFeature(id: string): DrawFeature | undefined
    deleteFeature(id: string | string[], opts?: { silent?: boolean }): DrawStore
    addFeature(feature: DrawFeature, opts?: { silent?: boolean }): DrawStore
    clearSelectedFeatures(): DrawStore
    clearSelectedCoordinates(): void
    setActionableState(actions?: {
      trash?: boolean
      combineFeatures?: boolean
      uncombineFeatures?: boolean
    }): void
    changeMode(
      mode: string,
      opts?: DrawModeOptions,
      eventOpts?: { silent?: boolean }
    ): void
    fire(eventName: string, eventData: unknown): void
    updateUIClasses(opts: { mouse?: string }): void
    newFeature(
      geojson: Feature<DrawGeometry, Record<string, unknown>>
    ): DrawFeature
    doRender(id: string): void
  }

  /**
   * A mode object: the lifecycle and event functions mapbox-gl-draw calls with a mode context
   * as `this`. `S` is the state object the mode's `onSetup` returns.
   */
  export interface DrawModeObject<S> {
    onSetup(this: DrawModeInterface, options: DrawModeOptions): S
    onStop(this: DrawModeInterface, state: S): void
    onClick(this: DrawModeInterface, state: S, e: DrawMouseEvent): void
    onTap(this: DrawModeInterface, state: S, e: DrawTouchEvent): void
    onMouseMove(this: DrawModeInterface, state: S, e: DrawMouseEvent): void
    onKeyUp(this: DrawModeInterface, state: S, e: KeyboardEvent): void
    onTrash(this: DrawModeInterface, state: S): void
    toDisplayFeatures(
      this: DrawModeInterface,
      state: S,
      geojson: DrawDisplayFeature,
      display: (geojson: DrawDisplayFeature) => void
    ): void
  }

  /** State of the built-in draw_polygon mode */
  export interface DrawPolygonState {
    polygon: DrawFeature<DrawPosition[][]>
    currentVertexPosition: number
  }

  /** State of the built-in draw_line_string mode */
  export interface DrawLineStringState {
    line: DrawFeature<DrawPosition[]>
    currentVertexPosition: number
    direction: string
  }

  /** State of the built-in draw_point mode */
  export interface DrawPointState {
    point: DrawFeature<DrawPosition>
  }

  /** State of the built-in direct_select mode */
  export interface DirectSelectState {
    featureId: string
    feature: DrawFeature
    dragMoveLocation: { lng: number; lat: number } | null
    dragMoving: boolean
    canDragMove: boolean
    selectedCoordPaths: string[]
    /** Whether drag-pan was enabled when a drag started; set by startDragging */
    initialDragPanState?: boolean | null
  }

  /** The built-in direct_select mode, including the internal functions the adapter calls */
  export interface DirectSelectMode extends DrawModeObject<DirectSelectState> {
    onMouseDown(
      this: DrawModeInterface,
      state: DirectSelectState,
      e: DrawMouseEvent
    ): void
    onTouchStart(
      this: DrawModeInterface,
      state: DirectSelectState,
      e: DrawTouchEvent
    ): void
    onMouseUp(
      this: DrawModeInterface,
      state: DirectSelectState,
      e?: DrawMouseEvent
    ): void
    onMouseOut(this: DrawModeInterface, state: DirectSelectState): boolean
    startDragging(
      this: DrawModeInterface,
      state: DirectSelectState,
      e: DrawMapEventBase
    ): void
    stopDragging(this: DrawModeInterface, state: DirectSelectState): void
    fireUpdate(this: DrawModeInterface): void
    pathsToCoordinates(
      featureId: string,
      paths: string[]
    ): DrawSelectedCoordinate[]
    onDrag(
      this: DrawModeInterface,
      state: DirectSelectState,
      e: DrawMouseEvent | DrawTouchEvent
    ): void
    onFeature(
      this: DrawModeInterface,
      state: DirectSelectState,
      e: DrawMouseEvent | DrawTouchEvent
    ): void
    clickActiveFeature(this: DrawModeInterface, state: DirectSelectState): void
  }

  /** The built-in modes (`MapboxDraw.modes`) */
  export interface DrawModes {
    simple_select: DrawModeObject<Record<string, unknown>>
    direct_select: DirectSelectMode
    draw_point: DrawModeObject<DrawPointState>
    draw_line_string: DrawModeObject<DrawLineStringState>
    draw_polygon: DrawModeObject<DrawPolygonState>
    static: DrawModeObject<Record<string, unknown>>
  }

  /** A MapLibre style layer as given to the `styles` option */
  export interface DrawStyleLayer {
    id: string
    type: string
    source?: string
    filter?: unknown[]
    layout?: Record<string, unknown>
    paint?: Record<string, unknown>
  }

  /** Options for `new MapboxDraw()` */
  export interface DrawOptions {
    modes?: Record<string, object>
    styles?: DrawStyleLayer[]
    displayControlsDefault?: boolean
    userProperties?: boolean
    defaultMode?: string
  }

  /** The draw control and its public API */
  export default class MapboxDraw {
    constructor(options?: DrawOptions)

    static modes: DrawModes
    static constants: {
      classes: Record<string, string>
    }

    /** The options after defaults are applied; `styles` holds the processed cold and hot layers */
    options: DrawOptions & { styles: DrawStyleLayer[] }
    /** Mode name constants (mapbox-gl-draw's `Constants.modes`), not the mode objects */
    modes: Record<string, string>

    onAdd(map: MaplibreMap): HTMLElement
    onRemove(map: MaplibreMap): void

    /**
     * Adds features. mapbox-gl-draw 1.5 reads only the first argument; the second is declared
     * because the adapter passes `{ userProperties: true }`, which has no effect.
     */
    add(
      geojson: Feature | FeatureCollection | Geometry,
      options?: { userProperties?: boolean }
    ): string[]
    get(featureId: string): DrawGeoJSONFeature | undefined
    getAll(): DrawFeatureCollection
    set(featureCollection: FeatureCollection): string[]
    delete(featureIds: string | string[]): this
    deleteAll(): this
    trash(): this
    getMode(): string
    changeMode(mode: string, modeOptions?: DrawModeOptions): this
    setFeatureProperty(
      featureId: string,
      property: string,
      value: unknown
    ): this
  }
}

declare module '*/@mapbox/mapbox-gl-draw/src/modes/direct_select.js' {
  import type { DirectSelectMode } from '@mapbox/mapbox-gl-draw'

  const DirectSelect: DirectSelectMode
  export default DirectSelect
}

declare module '*/@mapbox/mapbox-gl-draw/src/lib/double_click_zoom.js' {
  import type { DrawModeInterface } from '@mapbox/mapbox-gl-draw'

  /** Enables or disables the map's double-click zoom on behalf of a mode (deferred a tick) */
  const doubleClickZoom: {
    enable(ctx: DrawModeInterface): void
    disable(ctx: DrawModeInterface): void
  }
  export default doubleClickZoom
}

declare module '*/@mapbox/mapbox-gl-draw/src/lib/common_selectors.js' {
  import type { DrawMapEventBase } from '@mapbox/mapbox-gl-draw'

  /** True when the event is over the active (selected) feature itself */
  export function isActiveFeature(e: DrawMapEventBase): boolean
}
