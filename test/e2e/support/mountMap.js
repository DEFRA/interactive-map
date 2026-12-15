// Mounts an InteractiveMap for a story, on the MapLibre engine (offline style in tests), and keeps
// track of it so preview.js can destroy it before the next story.
import InteractiveMap from '../../../src/index.js'
import { EVENTS } from '../../../src/config/events.js'
import maplibreProvider from '../../../providers/maplibre/src/index.js'
// Vite's dev server can't rewrite the bare path getWorkerUrl() builds, so point MapLibre at its worker
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'

const activeMaps = new Set()
let nextId = 0

// Vitest (`npm run test:e2e`) runs the stories in test mode, `npm run storybook` in development mode
const IS_TEST = import.meta.env.MODE === 'test'

/** OpenFreeMap's street map, which loads its tiles over the network */
const OPEN_MAP_STYLE = {
  url: 'https://tiles.openfreemap.org/styles/liberty',
  attribution: 'OpenFreeMap © OpenMapTiles Data from OpenStreetMap',
  backgroundColor: '#f5f5f0'
}

// A background layer and nothing else, served by Storybook from test/e2e/fixtures (see staticDirs
// in .storybook/main.js). Drawing a full street map is slow in headless Chromium and needs the
// network, so the tests use this.
const OFFLINE_STYLE = {
  url: new URL('/e2e-fixtures/style.json', globalThis.location.href).href,
  attribution: 'E2E base map',
  backgroundColor: '#f5f5f0'
}

/** The base map every story starts on: the street map in Storybook, the offline style in tests */
export const BASE_MAP_STYLE = IS_TEST ? OFFLINE_STYLE : OPEN_MAP_STYLE

const DEFAULT_CONFIG = {
  behaviour: 'inline',
  mapStyle: BASE_MAP_STYLE,
  center: [-2.464, 54.558],
  zoom: 14,
  containerHeight: '600px',
  // Stories run inside Storybook's iframe, whose URL the map mustn't rewrite
  manageHistoryState: false,
  urlPosition: 'none'
}

/** Resolves with the payload of the next `eventName` the map emits. */
export const once = (map, eventName) =>
  new Promise((resolve) => {
    const handler = (payload) => {
      map.off(eventName, handler)
      resolve(payload)
    }
    map.on(eventName, handler)
  })

/**
 * Resolves with the payload of the `map:moveend` for the map's next movement. Call it before
 * starting the movement.
 *
 * `map:moveend` comes 500ms after the map stops, so one for an earlier movement can still be on its
 * way, such as the jump the map makes when the app first sets its padding. Waiting for that one
 * would end the wait while the map is still moving. So this listens for `map:moveend` only after
 * MapLibre says the map has stopped: that stop restarts the 500ms, so the event that follows is
 * this movement's.
 *
 * @param {InteractiveMap} map - The InteractiveMap, once ready, so that it has its `engineMap`.
 * @returns {Promise<any>}
 */
export const nextMoveEnd = (map) =>
  new Promise((resolve) => {
    map.engineMap.once('moveend', () => resolve(once(map, EVENTS.MAP_MOVE_END)))
  })

/** Waits for the map a story rendered, see mountMap. */
export const getMap = (canvasElement) =>
  canvasElement.firstElementChild.mapReady

/**
 * Renders a map element for a story. The map is created once the element is on the page, because
 * InteractiveMap finds its container by id.
 *
 * @param {Object} [config] - InteractiveMap options, merged over the defaults above.
 * @returns {HTMLElement} The container. Its `mapCreated` promise resolves with the map instance as
 *   soon as it's constructed, before it loads: in time to listen for any of its events. Its
 *   `mapReady` promise resolves with the instance once it has loaded and first gone idle. The
 *   instance's `engineMap` is the MapLibre map.
 */
export const mountMap = (config = {}) => {
  const container = document.createElement('div')
  container.id = `story-map-${nextId++}`

  let resolveCreated
  container.mapCreated = new Promise((resolve) => {
    resolveCreated = resolve
  })

  container.mapReady = new Promise((resolve, reject) => {
    const start = () => {
      if (!container.isConnected) {
        requestAnimationFrame(start)
        return
      }
      try {
        const map = new InteractiveMap(container.id, {
          mapProvider: maplibreProvider({ workerUrl }),
          ...DEFAULT_CONFIG,
          ...config
        })
        activeMaps.add(map)
        resolveCreated(map)
        // The engine's own map, for checking what the component did to it
        once(map, EVENTS.MAP_READY).then(({ map: engineMap }) => {
          map.engineMap = engineMap
        })
        once(map, EVENTS.MAP_FIRST_IDLE).then(() => resolve(map))
      } catch (error) {
        reject(error)
      }
    }
    start()
  })

  return container
}

/** Destroys every map the stories created. */
export const destroyMaps = () => {
  activeMaps.forEach((map) => map.destroy())
  activeMaps.clear()
}
