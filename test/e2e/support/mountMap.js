// Mounts an InteractiveMap for a story, on the MapLibre engine with an offline style, and keeps
// track of it so preview.js can destroy it before the next story.
import InteractiveMap from '../../../src/index.js'
import { EVENTS } from '../../../src/config/events.js'
import maplibreProvider from '../../../providers/maplibre/src/index.js'
// Vite's dev server can't rewrite the bare path getWorkerUrl() builds, so point MapLibre at its worker
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'

const activeMaps = new Set()
let nextId = 0

// Served by Storybook from test/engine-packages/fixture (see staticDirs in .storybook/main.js)

export const OPEN_MAP_STYLE = {
  mapStyle: {
    url: 'https://tiles.openfreemap.org/styles/liberty',
    attribution: 'OpenFreeMap © OpenMapTiles Data from OpenStreetMap',
    backgroundColor: '#f5f5f0'
  },
  center: [-2.464, 54.558],
  zoom: 14
}

const DEFAULT_CONFIG = {
  behaviour: 'inline',
  ...OPEN_MAP_STYLE,
  containerHeight: '600px',
  // Stories run inside Storybook's iframe, whose URL the map mustn't rewrite
  manageHistoryState: false,
  urlPosition: 'none'
}

/** Resolves with the payload of the next `eventName` the map emits. */
export const once = (map, eventName) => new Promise(resolve => {
  const handler = (payload) => {
    map.off(eventName, handler)
    resolve(payload)
  }
  map.on(eventName, handler)
})

/** Waits for the map a story rendered, see mountMap. */
export const getMap = (canvasElement) => canvasElement.firstElementChild.mapReady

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
  container.mapCreated = new Promise(resolve => { resolveCreated = resolve })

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
        once(map, EVENTS.MAP_READY).then(({ map: engineMap }) => { map.engineMap = engineMap })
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
  activeMaps.forEach(map => map.destroy())
  activeMaps.clear()
}
