import MapboxDraw from '@mapbox/mapbox-gl-draw'
import { DisabledMode } from './modes/disabledMode.js'
import { EditVertexMode } from './modes/editVertexMode.js'
import { EditPointMode } from './modes/editPointMode.js'
import { DrawPolygonMode } from './modes/drawPolygonMode.js'
import { DrawLineMode } from './modes/drawLineMode.js'
import { DrawPointMode } from './modes/drawPointMode.js'
import { createDrawStyles, updateDrawStyles } from './styles.js'
import { initMapLibreSnap } from './mapboxSnap.js'
import { createUndoStack } from '../../utils/undoStack.js'
import { setupTouchClickWorkaround } from './utils/touchClickWorkaround.js'
import { applyTouchVertexColors } from './modes/editVertexMode/touchHandlers.js'
import { resolveColors } from '../../utils/resolveColors.js'
import { TOLERANCES, MAP_SIZE_SCALES } from './defaults.js'
import { refreshAllPointSymbols } from './pointSymbolImages.js'
import { logger } from '../../../../../src/services/logger.js'
import { CUSTOM_DRAW_EVENTS } from './drawEvents.js'

/** @import { FeatureCollection } from 'geojson' */
/** @import { LayerSpecification } from 'maplibre-gl' */
/** @import { MapStyleConfig } from '../../../../../src/types.js' */
/**
 * @import {
 *   DrawAppEvents, DrawColors, DrawMap, DrawPluginConfig, MaplibreDrawAdapterOptions, MaplibreMapProvider,
 *   MapStyle, PointSymbolContext
 * } from './types.js'
 */

// map.setStyle() discards MapLibre's entire previous Style, wiping every programmatically
// added source/layer/image — including mapbox-gl-draw's own, which it never re-adds itself.
// draw.options.styles already holds the fully processed cold+hot layer pairs, so re-adding
// needs no new computation.
const DRAW_SOURCES = { COLD: 'mapbox-gl-draw-cold', HOT: 'mapbox-gl-draw-hot' }

// Re-creates the (empty) sources/layers only — deliberately doesn't push draw.getAll() back
// in here. mapbox-gl-draw's own render() is requestAnimationFrame-debounced, so doing that
// too early would write each point's *previous* (not yet re-resolved) image ids into the
// fresh source, racing the correct write that refreshAllPointSymbols makes moments later.
// The caller pushes the final data back in exactly once, after that settles.
/**
 * @param {DrawMap} map
 * @param {MapboxDraw} draw
 * @returns {boolean} true when the sources and layers had to be re-created
 */
const ensureDrawSourcesAndLayers = (map, draw) => {
  if (map.getSource(DRAW_SOURCES.COLD)) {
    return false // survived (or already restored) — nothing to do
  }
  /** @type {FeatureCollection} */
  const empty = { type: 'FeatureCollection', features: [] }
  map.addSource(DRAW_SOURCES.COLD, { data: empty, type: 'geojson' })
  map.addSource(DRAW_SOURCES.HOT, { data: empty, type: 'geojson' })
  // mapbox-gl-draw's processed styles are complete MapLibre layers, with their source set
  draw.options.styles.forEach((style) =>
    map.addLayer(/** @type {LayerSpecification} */ (style))
  )
  return true
}

// Reacts to MAP_STYLE_CHANGE (fired off the native 'style.load' event, i.e. after setStyle()
// actually ran), not MAP_SET_STYLE (fired the instant a change is *requested*, before setStyle
// may have run) — registering map.once('idle', ...) too early can catch the map still idle
// from the *previous* style and consume itself before the real wipe happens.
/**
 * @param {Omit<PointSymbolContext, 'pixelRatioOverride'> & {
 *   pluginConfig: DrawPluginConfig,
 *   onDone: () => void
 * }} params
 */
const settleStyleChange = ({
  map,
  draw,
  mapProvider,
  symbolRegistry,
  pluginConfig,
  onDone
}) => {
  const mapStyle = map._drawCurrentMapStyle
  map.once('idle', () => {
    const sourcesWereMissing = ensureDrawSourcesAndLayers(map, draw)
    updateDrawStyles(map, mapStyle, pluginConfig)
    // The touch target is an SVG element (see utils/touchTarget.js)
    const svg = /** @type {SVGElement | null | undefined} */ (
      map._drawEditContainer?.querySelector('[data-im-draw-touch-target]')
    )
    applyTouchVertexColors(svg, mapStyle, pluginConfig)
    // Rasterised point symbol images are style-scoped (colours resolve per map style) —
    // re-resolve every drawn point's icon now the new style has settled.
    refreshAllPointSymbols({ draw, mapProvider, map, symbolRegistry })
      .then(() => {
        if (sourcesWereMissing) {
          // draw's own feature store still holds everything; push it back now the new style's
          // image ids are resolved — exactly one write, with final data.
          draw.set(draw.getAll())
        }
        // The highlight ring is a standalone layer maintained outside mapbox-gl-draw's own
        // render cycle, so nothing guarantees MapLibre repaints it (or refreshes the hover
        // cursor's queryRenderedFeatures results) right after a style reload — force it.
        map.triggerRepaint()
        onDone()
      })
      .catch((error) =>
        logger.error(
          '[draw] failed to refresh point symbols after a style change',
          error
        )
      )
  })
}

// Wires MAP_SET_STYLE (stashes the incoming style) and MAP_STYLE_CHANGE (settles it) onto the
// event bus. Returns both handlers so createMapboxDraw's remove() can unsubscribe them.
/**
 * @param {Omit<PointSymbolContext, 'pixelRatioOverride'> & {
 *   pluginConfig: DrawPluginConfig,
 *   eventBus: MaplibreDrawAdapterOptions['eventBus'],
 *   events: DrawAppEvents,
 *   notifyPointSymbolsRefreshed: () => void
 * }} params
 */
const wireStyleChangeHandling = ({
  map,
  draw,
  mapProvider,
  symbolRegistry,
  pluginConfig,
  eventBus,
  events,
  notifyPointSymbolsRefreshed
}) => {
  /** @param {MapStyleConfig} e - the new map style */
  const handleSetMapStyle = (e) => {
    map._drawCurrentMapStyle = e
  }
  eventBus.on(events.MAP_SET_STYLE, handleSetMapStyle)

  // Another MAP_STYLE_CHANGE can arrive while one is still settling (a second style chosen
  // quickly) — this guard stops settleStyleChange's expensive work running twice at once.
  let settlePending = false
  const handleStyleChanged = () => {
    if (settlePending) {
      return
    }
    settlePending = true
    settleStyleChange({
      map,
      draw,
      mapProvider,
      symbolRegistry,
      pluginConfig,
      onDone: () => {
        settlePending = false
        notifyPointSymbolsRefreshed()
      }
    })
  }
  eventBus.on(events.MAP_STYLE_CHANGE, handleStyleChanged)

  return { handleSetMapStyle, handleStyleChanged }
}

// The provider's Draw control, with the custom modes registered: created and added to the map
// the first time, and reused when the adapter is recreated.
/**
 * @param {Object} options
 * @param {MaplibreMapProvider} options.mapProvider
 * @param {MapStyle} options.mapStyle
 * @param {DrawPluginConfig} options.pluginConfig
 * @returns {MapboxDraw}
 */
const getDrawControl = ({ mapProvider, mapStyle, pluginConfig }) => {
  // --- Configure MapLibre GL Draw CSS classes ---
  MapboxDraw.constants.classes.CONTROL_BASE = 'maplibregl-ctrl'
  MapboxDraw.constants.classes.CONTROL_PREFIX = 'maplibregl-ctrl-'
  MapboxDraw.constants.classes.CONTROL_GROUP = 'maplibregl-ctrl-group'

  // --- Register custom modes ---
  const modes = {
    ...MapboxDraw.modes,
    disabled: DisabledMode,
    edit_vertex: EditVertexMode,
    edit_point: EditPointMode,
    draw_polygon: DrawPolygonMode,
    draw_line: DrawLineMode,
    draw_point: DrawPointMode
  }

  // --- Create or reuse MapLibre Draw instance ---
  const existing = mapProvider._mapboxDrawInstance
  if (existing) {
    // Update modes on existing draw instance when adapter is recreated
    Object.assign(existing.modes, modes)
    return existing
  }
  const draw = new MapboxDraw({
    modes,
    styles: createDrawStyles(mapStyle, pluginConfig),
    displayControlsDefault: false,
    userProperties: true,
    defaultMode: 'disabled'
  })
  mapProvider.map.addControl(draw)
  mapProvider._mapboxDrawInstance = draw
  return draw
}

/**
 * Creates and manages a MapLibre/Mapbox Draw control instance configured for polygon editing.
 * Returns an object with a `.remove()` cleanup function that removes all listeners
 * and safely disposes of the Draw control.
 *
 * Features:
 * - Custom modes for editing and drawing vertices
 * - Dynamic runtime style updates on `events.MAP_SET_STYLE` event
 * - Safe reapplication of styles if map.setStyle is called
 *
 * @param {Object} options
 * @param {MapStyle} options.mapStyle - Map style object
 * @param {MaplibreMapProvider} options.mapProvider - Object containing the map instance
 * @param {MaplibreDrawAdapterOptions['symbolRegistry']} options.symbolRegistry - the app's symbol registry
 * @param {DrawAppEvents} options.events - the app's event names
 * @param {MaplibreDrawAdapterOptions['eventBus']} options.eventBus - Event bus for app-level events
 * @param {string[]} [options.snapLayers] - style layer ids to snap to
 * @param {DrawPluginConfig} [options.pluginConfig] - Plugin-level colour/size overrides — see resolveColors()
 * @returns {{ draw: MapboxDraw, remove: () => void }} draw instance and cleanup function
 */
export const createMapboxDraw = ({
  mapStyle,
  mapProvider,
  symbolRegistry,
  events,
  eventBus,
  snapLayers,
  pluginConfig = {}
}) => {
  const { map } = mapProvider
  const draw = getDrawControl({ mapProvider, mapStyle, pluginConfig })

  // mapbox-gl-draw swallows tap clicks in disabled mode — synthesize them
  const touchClickWorkaround = setupTouchClickWorkaround(map, draw)

  // We need a reference to this
  mapProvider.draw = draw
  map._drawCurrentMapStyle = mapStyle
  // Stashed on the map so mode code with only `this.map` can resolve colour overrides.
  map._drawPluginConfig = pluginConfig
  // Initialize snap as disabled (matches initialState.snap = false)
  mapProvider.snapEnabled = false
  // Initialize undo stack (reuse if already exists)
  let undoStack = mapProvider.undoStack
  if (!undoStack) {
    undoStack = createUndoStack((length) =>
      map.fire(CUSTOM_DRAW_EVENTS.UNDO_CHANGE, { length })
    )
    mapProvider.undoStack = undoStack
  }
  map._undoStack = undoStack

  // --- Initialize MapboxSnap using external module ---
  // Start with status: false to match initial snap disabled state
  // resolveColors returns every DrawColors field; its own JSDoc declares only `object`
  const snapColors = /** @type {DrawColors} */ (
    resolveColors(mapStyle, pluginConfig)
  )
  initMapLibreSnap(map, draw, {
    layers: snapLayers,
    radius: pluginConfig.snapRadius ?? TOLERANCES.snapRadius,
    rules: ['vertex', 'edge'],
    colors: { vertex: snapColors.snapVertex, edge: snapColors.snapEdge }
  })

  // Nudges plugins/interact's useHighlightSync to re-apply highlights once point symbols
  // have actually finished re-resolving, rather than relying on a side-effect event.
  const notifyPointSymbolsRefreshed = () =>
    eventBus.emit(events.MAP_DATA_CHANGE)

  // --- Update colour scheme ---
  const { handleSetMapStyle, handleStyleChanged } = wireStyleChangeHandling({
    map,
    draw,
    mapProvider,
    symbolRegistry,
    pluginConfig,
    eventBus,
    events,
    notifyPointSymbolsRefreshed
  })

  // --- Update map scale ---
  /** @param {keyof typeof MAP_SIZE_SCALES} e - the new map size */
  const handleSetMapSize = (e) => {
    map.fire(CUSTOM_DRAW_EVENTS.SCALE_CHANGE, { scale: MAP_SIZE_SCALES[e] })
  }
  eventBus.on(events.MAP_SET_SIZE, handleSetMapSize)

  // --- Update point symbol resolution for the new pixel ratio ---
  // MAP_SET_PIXEL_RATIO carries the freshly computed pixel ratio itself, fired right after
  // MAP_SET_SIZE — using it directly doesn't depend on the provider's own listener having already
  // applied it to the map.
  /** @param {number} pixelRatio */
  const handleSetPixelRatio = (pixelRatio) => {
    refreshAllPointSymbols({
      draw,
      mapProvider,
      map,
      symbolRegistry,
      pixelRatioOverride: pixelRatio
    })
      .then(() => {
        map.triggerRepaint()
        notifyPointSymbolsRefreshed()
      })
      .catch((error) =>
        logger.error('[draw] failed to refresh point symbols', error)
      )
  }
  eventBus.on(events.MAP_SET_PIXEL_RATIO, handleSetPixelRatio)

  // --- Return instance and cleanup function ---
  return {
    draw,
    remove() {
      touchClickWorkaround.remove()
      // Remove event listeners
      eventBus.off(events.MAP_SET_STYLE, handleSetMapStyle)
      eventBus.off(events.MAP_STYLE_CHANGE, handleStyleChanged)
      eventBus.off(events.MAP_SET_SIZE, handleSetMapSize)
      eventBus.off(events.MAP_SET_PIXEL_RATIO, handleSetPixelRatio)
      // Disable draw mode but keep control on map for reuse. Not when the map has been removed
      // (the map is destroyed before the plugin unmounts): removing the map removed the control,
      // whose changeMode then throws.
      if (map.hasControl(draw)) {
        draw.changeMode('disabled')
      }
      // Clear adapter reference (but not _mapboxDrawInstance so it persists)
      mapProvider.draw = null
    }
  }
}
