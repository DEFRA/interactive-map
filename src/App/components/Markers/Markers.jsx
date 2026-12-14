import { useEffect, useRef, useState } from 'react'
import { useMarkers } from '../../hooks/useMarkersAPI.js'
import { useMarkerCursor } from '../../hooks/useMarkerCursor.js'
import { useConfig } from '../../store/configContext.js'
import { useMap } from '../../store/mapContext.js'
import { useService } from '../../store/serviceContext.js'
import { isStandaloneLabel } from '../../../utils/symbolUtils.js'
import {
  DEFAULT_SYMBOL_ANCHOR,
  DEFAULT_SYMBOL_VIEWBOX
} from '../../../config/symbolConfig.js'
import { EVENTS } from '../../../config/events.js'
import LabelMarker from './LabelMarker.jsx'
import SymbolLabelMarker from './SymbolLabelMarker.jsx'
import SymbolMarker from './SymbolMarker.jsx'

/**
 * @import { MapStyleConfig, MarkerItem, SymbolDef, SymbolRegistry } from '../../../types.js'
 * @import { MergedSymbolDefaults, SymbolVariant } from '../../../services/symbolRegistry.js'
 * @import { MarkerRef } from '../../hooks/useMarkersAPI.js'
 */

/**
 * The resolved symbol a marker shows.
 *
 * @typedef {Object} SymbolProps
 * @property {string} resolvedSvg
 * @property {string} viewBox
 * @property {number[]} anchor - [x, y], as fractions of the width and height
 * @property {string} shapeId
 * @property {number} scaledWidth
 * @property {number} scaledHeight
 */

/**
 * Props shared by the marker components.
 *
 * @typedef {Object} MarkerComponentProps
 * @property {MarkerItem} marker
 * @property {string} mapId
 * @property {MarkerRef} markerRef
 */

// Marker properties handled internally — excluded from style value resolution
const INTERNAL_KEYS = new Set([
  'id',
  'coords',
  'x',
  'y',
  'isVisible',
  'symbol',
  'svgContent',
  'size',
  'viewBox',
  'anchor',
  'selectedColor',
  'label',
  'showLabel'
])

// The keyboard cursor's rings take priority over the selected ring
/**
 * @param {boolean} isSelected
 * @param {boolean} isActive
 * @returns {SymbolVariant}
 */
const markerVariant = (isSelected, isActive) => {
  if (isActive) {
    return 'active'
  }
  return isSelected ? 'selected' : 'normal'
}

// The marker's definition carries the viewBox and anchor for its size (see
// symbolRegistry.getMarkerSymbolDef)
/**
 * @param {MarkerItem} marker
 * @param {MergedSymbolDefaults} defaults
 * @param {SymbolRegistry} symbolRegistry
 * @param {MapStyleConfig} mapStyle
 * @param {number} scale
 * @param {SymbolVariant} variant
 * @returns {SymbolProps}
 */
const resolveSymbolProps = (
  marker,
  defaults,
  symbolRegistry,
  mapStyle,
  scale,
  variant
) => {
  const symbolDef = symbolRegistry.getMarkerSymbolDef(marker)
  const styleValues = Object.fromEntries(
    Object.entries(marker).filter(([k]) => !INTERNAL_KEYS.has(k))
  )
  // resolveVariant passes the definition to the resolve methods, which accept undefined
  const resolvedSvg = symbolRegistry.resolveVariant(
    /** @type {SymbolDef} */ (symbolDef),
    styleValues,
    mapStyle,
    variant
  )
  const viewBox = symbolDef?.viewBox ?? DEFAULT_SYMBOL_VIEWBOX
  const [, , svgWidth, svgHeight] = viewBox.split(' ').map(Number)
  const anchor = symbolDef?.anchor ?? DEFAULT_SYMBOL_ANCHOR
  const shapeId = marker.symbol || defaults.symbol
  return {
    resolvedSvg,
    viewBox,
    anchor,
    shapeId,
    scaledWidth: svgWidth * scale,
    scaledHeight: svgHeight * scale
  }
}

// sonarjs/disable-next-line function-name
export const Markers = () => {
  const { id } = useConfig()
  const { mapStyle, mapSizeScale } = useMap()
  const { markers, markerRef } = useMarkers()
  const { symbolRegistry, eventBus } = useService()

  const [canSelectMarker, setCanSelectMarker] = useState(false)
  const [selectedMarkers, setSelectedMarkers] = useState(
    /** @type {string[]} */ ([])
  )
  const [activeMarkerId, setActiveMarkerId] = useState(
    /** @type {string | null} */ (null)
  )
  const viewportRef = useRef(/** @type {HTMLElement | null} */ (null))

  useEffect(() => {
    /** @param {{ active: boolean, interactionModes?: string[] }} event */
    const handleActive = ({ active, interactionModes = [] }) =>
      setCanSelectMarker(active && interactionModes.includes('selectMarker'))
    /** @param {{ selectedMarkers?: string[] }} event */
    const handleSelectionChange = ({ selectedMarkers: next = [] }) =>
      setSelectedMarkers(next)
    /** @param {{ id: string | null }} event */
    const handleSetActive = ({ id: markerId }) => setActiveMarkerId(markerId)
    eventBus.on('interact:active', handleActive)
    eventBus.on('interact:selectionchange', handleSelectionChange)
    eventBus.on(EVENTS.MAP_SET_ACTIVE_ITEM, handleSetActive)
    return () => {
      eventBus.off('interact:active', handleActive)
      eventBus.off('interact:selectionchange', handleSelectionChange)
      eventBus.off(EVENTS.MAP_SET_ACTIVE_ITEM, handleSetActive)
    }
  }, [eventBus])

  // Resolve viewport element once on mount for cursor tracking
  useEffect(() => {
    viewportRef.current = /** @type {HTMLElement | null} */ (
      document.querySelector('.im-c-viewport')
    )
  }, [])

  useMarkerCursor(markers, canSelectMarker, viewportRef)

  if (!mapStyle) {
    return undefined
  }

  const defaults = symbolRegistry.getDefaults()

  return (
    <>
      {markers.items.map((marker) => {
        const isSelected = selectedMarkers.includes(marker.id)
        const isActive = marker.id === activeMarkerId

        if (isStandaloneLabel(marker)) {
          return (
            <LabelMarker
              key={marker.id}
              marker={marker}
              mapId={id}
              markerRef={markerRef}
            />
          )
        }

        const symbolProps = resolveSymbolProps(
          marker,
          defaults,
          symbolRegistry,
          mapStyle,
          mapSizeScale,
          markerVariant(isSelected, isActive)
        )

        if (marker.showLabel && marker.label) {
          return (
            <SymbolLabelMarker
              key={marker.id}
              marker={marker}
              mapId={id}
              markerRef={markerRef}
              isSelected={isSelected}
              symbolProps={symbolProps}
            />
          )
        }

        return (
          <SymbolMarker
            key={marker.id}
            marker={marker}
            mapId={id}
            markerRef={markerRef}
            isSelected={isSelected}
            symbolProps={symbolProps}
          />
        )
      })}
    </>
  )
}
