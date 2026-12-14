// src/App/store/MapProvider.jsx
import { createContext, useEffect, useReducer, useMemo, useRef } from 'react'
import { initialState, reducer } from './mapReducer.js'
import { EVENTS as events } from '../../config/events.js'
import { getMapSizeScale } from '../../config/mapSizeScales.js'

/**
 * @import { ReactNode } from 'react'
 * @import { AppConfig, MapState, MapStateValues, MapStyleConfig } from '../../types.js'
 */

export const MapContext = createContext(/** @type {MapState | null} */ (null))

/**
 * @typedef {Object} MapProviderProps
 * @property {AppConfig} options
 * @property {ReactNode} [children]
 */

/** @param {MapProviderProps} props */
export const MapProvider = ({ options, children }) => {
  const [state, dispatch] = useReducer(reducer, initialState(options))

  const { eventBus } = options
  const isMapSizeInitialisedRef = useRef(false)

  const handleMapReady = () => {
    dispatch({ type: 'SET_MAP_READY' })
  }

  /** @param {MapStyleConfig[]} mapStyles */
  const handleInitMapStyles = (mapStyles) => {
    const savedMapStyleId = localStorage.getItem(`${options.id}:mapStyleId`)
    const mapStyle =
      mapStyles.find((s) => s.id === savedMapStyleId) || mapStyles[0] // NOSONAR: not always false; the types are string | undefined and string | null, so both sides can be the same string
    const savedMapSize = localStorage.getItem(`${options.id}:mapSize`)
    const mapSize = savedMapSize || options.mapSize
    dispatch({ type: 'SET_MAP_STYLES', payload: mapStyles })
    dispatch({ type: 'SET_MAP_STYLE', payload: mapStyle })
    dispatch({ type: 'SET_MAP_SIZE', payload: mapSize })
  }

  /** @param {MapStyleConfig} mapStyle */
  const handleSetMapStyle = (mapStyle) => {
    dispatch({ type: 'SET_MAP_STYLE', payload: mapStyle })
  }

  /** @param {MapStateValues['mapSize']} mapSize */
  const handleSetMapSize = (mapSize) => {
    dispatch({ type: 'SET_MAP_SIZE', payload: mapSize })
  }

  // Listen to eventBus and update state
  useEffect(() => {
    eventBus.on(events.MAP_READY, handleMapReady)
    eventBus.on(events.MAP_INIT_MAP_STYLES, handleInitMapStyles)
    eventBus.on(events.MAP_SET_STYLE, handleSetMapStyle)
    eventBus.on(events.MAP_SET_SIZE, handleSetMapSize)

    return () => {
      eventBus.off(events.MAP_READY, handleMapReady)
      eventBus.off(events.MAP_INIT_MAP_STYLES, handleInitMapStyles)
      eventBus.off(events.MAP_SET_STYLE, handleSetMapStyle)
      eventBus.off(events.MAP_SET_SIZE, handleSetMapSize)
    }
  }, [])

  // Emit map:sizechange when mapSize changes, skipping the initial value.
  useEffect(() => {
    if (!state.mapSize) {
      return
    }
    if (!isMapSizeInitialisedRef.current) {
      isMapSizeInitialisedRef.current = true
      return
    }
    eventBus.emit(events.MAP_SIZE_CHANGE, { mapSize: state.mapSize })
  }, [state.mapSize])

  // Persist mapStyle and mapSize in localStorage
  useEffect(() => {
    if (!state.mapStyle || !state.mapSize) {
      return
    }
    // A map style without an id is stored as the string "undefined", as before
    localStorage.setItem(`${options.id}:mapStyleId`, String(state.mapStyle.id))
    localStorage.setItem(`${options.id}:mapSize`, state.mapSize)
  }, [state.mapStyle, state.mapSize])

  // mapSizeScale is worked out from mapSize here rather than stored, so the two can't drift apart
  const mapStore = useMemo(
    () => ({
      ...state,
      mapSizeScale: getMapSizeScale(state.mapSize),
      dispatch
    }),
    [state]
  )

  return <MapContext.Provider value={mapStore}>{children}</MapContext.Provider>
}
