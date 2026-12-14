import {
  addFillLayer,
  addStrokeLayer,
  addSymbolLayer,
  addDatasetLayers,
  cancelPendingFetch
} from './layerBuilders.js'
import { logger } from '../../../../../src/services/logger.js'

// ─── helpers ──────────────────────────────────────────────────────────────────

const makeMap = () => {
  const layers = new Map()
  return {
    getLayer: jest.fn((id) => layers.get(id) ?? null),
    getSource: jest.fn(() => null),
    addLayer: jest.fn((spec) => layers.set(spec.id, spec)),
    addSource: jest.fn()
  }
}

const makeDataset = (overrides = {}) => ({
  id: 'test-ds',
  hasFill: false,
  fillLayerId: null,
  hasStroke: false,
  strokeLayerId: null,
  hasSymbol: false,
  symbolLayerId: null,
  style: {},
  opacity: 1,
  getFillSource: jest.fn((paint) => ({ id: 'test-ds', type: 'fill', paint })),
  getStrokeSource: jest.fn((paint) => ({
    id: 'test-ds-stroke',
    type: 'line',
    paint
  })),
  getSymbolSource: jest.fn((imageId, iconLayout) => ({
    id: 'test-ds',
    type: 'symbol',
    layout: { 'icon-image': imageId, ...iconLayout }
  })),
  ...overrides
})

const ICON_LAYOUT = { 'icon-anchor': 'bottom', 'icon-offset': [0, 4.7] }

const makeMapProvider = (map) => ({
  map,
  getSymbolIconLayout: jest.fn(() => ICON_LAYOUT)
})

// ─── addFillLayer ─────────────────────────────────────────────────────────────

describe('addFillLayer', () => {
  it('uses pixelRatio = 1 when the argument is omitted', () => {
    const map = makeMap()
    const patternRegistry = { getPatternImageId: jest.fn(() => null) }
    const ds = makeDataset({
      hasFill: true,
      fillLayerId: 'test-ds',
      style: { fill: '#ff0000' }
    })
    addFillLayer(map, ds, 'outdoor', patternRegistry) // no pixelRatio argument
    expect(patternRegistry.getPatternImageId).toHaveBeenCalledWith(
      ds.style,
      'outdoor',
      1
    )
  })
})

// ─── addStrokeLayer ───────────────────────────────────────────────────────────

describe('addStrokeLayer', () => {
  it("uses the style's strokeWidth for line-width", () => {
    const map = makeMap()
    const ds = makeDataset({
      hasStroke: true,
      strokeLayerId: 'test-ds-stroke',
      style: { stroke: '#000000', strokeWidth: 3 }
    })
    addStrokeLayer(map, ds, 'outdoor')
    expect(ds.getStrokeSource).toHaveBeenCalledWith(
      expect.objectContaining({ 'line-width': 3 })
    )
  })

  it('includes line-dasharray in the paint when strokeDashArray is set', () => {
    const map = makeMap()
    const ds = makeDataset({
      hasStroke: true,
      strokeLayerId: 'test-ds-stroke',
      style: { stroke: '#000000', strokeWidth: 2, strokeDashArray: [4, 2] }
    })
    addStrokeLayer(map, ds, 'outdoor')
    expect(ds.getStrokeSource).toHaveBeenCalledWith(
      expect.objectContaining({ 'line-dasharray': [4, 2] })
    )
  })
})

// ─── addSymbolLayer ───────────────────────────────────────────────────────────

describe('addSymbolLayer', () => {
  it('returns early without adding a layer when symbolDef is null', () => {
    const map = makeMap()
    const symbolRegistry = {
      getSymbolDef: jest.fn(() => null),
      getSymbolImageId: jest.fn()
    }
    const ds = makeDataset({
      hasSymbol: true,
      symbolLayerId: 'test-ds',
      style: {}
    })
    addSymbolLayer(
      makeMapProvider(map),
      ds,
      { id: 'outdoor' },
      symbolRegistry,
      1
    )
    expect(map.addLayer).not.toHaveBeenCalled()
  })

  it('returns early without adding a layer when imageId is null', () => {
    const map = makeMap()
    const symbolRegistry = {
      getSymbolDef: jest.fn(() => ({})),
      getSymbolImageId: jest.fn(() => null)
    }
    const ds = makeDataset({
      hasSymbol: true,
      symbolLayerId: 'test-ds',
      style: {}
    })
    addSymbolLayer(
      makeMapProvider(map),
      ds,
      { id: 'outdoor' },
      symbolRegistry,
      1
    )
    expect(map.addLayer).not.toHaveBeenCalled()
  })

  it("places the icon with the provider's icon layout for the sized symbol", () => {
    const map = makeMap()
    const mapProvider = makeMapProvider(map)
    const symbolDef = { viewBox: '0 0 44 47', anchor: [0.5, 0.9] }
    const symbolRegistry = {
      getSymbolDef: jest.fn(() => symbolDef),
      getSymbolImageId: jest.fn(() => 'img')
    }
    const ds = makeDataset({
      hasSymbol: true,
      symbolLayerId: 'test-ds',
      style: { symbol: 'pin' }
    })
    addSymbolLayer(mapProvider, ds, { id: 'outdoor' }, symbolRegistry, 1)
    expect(mapProvider.getSymbolIconLayout).toHaveBeenCalledWith(symbolDef)
    expect(ds.getSymbolSource).toHaveBeenCalledWith('img', ICON_LAYOUT)
    expect(map.addLayer).toHaveBeenCalledWith(
      expect.objectContaining({
        layout: { 'icon-image': 'img', ...ICON_LAYOUT }
      })
    )
  })
})

// ─── addDatasetLayers zoom ranges ─────────────────────────────────────────────

describe('addDatasetLayers zoom ranges', () => {
  const zoomRangeDataset = (minzoom, maxzoom) =>
    makeDataset({
      hasFill: true,
      fillLayerId: 'test-ds',
      hasStroke: true,
      strokeLayerId: 'test-ds-stroke',
      style: { fill: '#ff0000', stroke: '#000000' },
      sourceId: 'tiles-test',
      source: {
        type: 'vector',
        tiles: ['https://example.com/{z}/{x}/{y}'],
        minzoom,
        maxzoom
      },
      getFillSource: jest.fn((paint) => ({
        id: 'test-ds',
        type: 'fill',
        paint,
        minzoom,
        maxzoom
      })),
      getStrokeSource: jest.fn((paint) => ({
        id: 'test-ds-stroke',
        type: 'line',
        paint,
        minzoom,
        maxzoom
      }))
    })
  const patternRegistry = { getPatternImageId: jest.fn(() => null) }
  const addedLayers = (map) => map.addLayer.mock.calls.map(([spec]) => spec)

  it("leaves off a layer maxzoom at MapLibre's highest zoom, so the layer still shows there", () => {
    const map = makeMap()
    addDatasetLayers(
      makeMapProvider(map),
      zoomRangeDataset(6, 24),
      { id: 'outdoor' },
      null,
      patternRegistry,
      1
    )
    addedLayers(map).forEach((layer) => {
      expect(layer.minzoom).toBe(6)
      expect(layer).not.toHaveProperty('maxzoom')
    })
  })

  it('keeps a lower layer maxzoom', () => {
    const map = makeMap()
    addDatasetLayers(
      makeMapProvider(map),
      zoomRangeDataset(6, 19),
      { id: 'outdoor' },
      null,
      patternRegistry,
      1
    )
    addedLayers(map).forEach((layer) => expect(layer.maxzoom).toBe(19))
  })

  it("converts layer and tile source zooms to MapLibre's own on a map with a zoom offset", () => {
    const map = makeMap()
    const mapProvider = {
      ...makeMapProvider(map),
      zoomOffset: 2,
      toMapLibreZoom: (zoom) => zoom + 2
    }
    addDatasetLayers(
      mapProvider,
      zoomRangeDataset(5, 19),
      { id: 'outdoor' },
      null,
      patternRegistry,
      1
    )
    addedLayers(map).forEach((layer) => {
      expect(layer.minzoom).toBe(7)
      expect(layer.maxzoom).toBe(21)
    })
    expect(map.addSource).toHaveBeenCalledWith(
      'tiles-test',
      expect.objectContaining({ minzoom: 7, maxzoom: 21 })
    )
  })
})

// ─── addDatasetLayers GeoJSON on a projected map ──────────────────────────────

describe('addDatasetLayers GeoJSON on a projected map', () => {
  const emptyCollection = { type: 'FeatureCollection', features: [] }
  const addGeoJSONDataset = (data, providerOptions = {}) => {
    const map = makeMap()
    const source = { setData: jest.fn() }
    // The source exists once it's been added
    map.getSource.mockImplementation(() =>
      map.addSource.mock.calls.length ? source : null
    )
    const mapProvider = {
      ...makeMapProvider(map),
      crs: 'EPSG:27700',
      geojsonToLngLat: () => 'converted',
      ...providerOptions
    }
    addDatasetLayers(
      mapProvider,
      makeDataset({ sourceId: 'geo', source: { type: 'geojson', data } }),
      { id: 'outdoor' },
      null,
      null,
      1
    )
    return { map, source }
  }
  const waitForFetch = () => new Promise((resolve) => setTimeout(resolve, 0))

  it('converts inline GeoJSON to lng/lat', () => {
    const { map } = addGeoJSONDataset(emptyCollection)
    expect(map.addSource).toHaveBeenCalledWith('geo', {
      type: 'geojson',
      data: 'converted'
    })
  })

  it('fetches a GeoJSON URL itself, then sets the converted data', async () => {
    global.fetch = jest.fn(() =>
      Promise.resolve({ ok: true, json: () => emptyCollection })
    )
    const { map, source } = addGeoJSONDataset('/data.json')
    expect(map.addSource).toHaveBeenCalledWith('geo', {
      type: 'geojson',
      data: emptyCollection
    })
    await waitForFetch()
    expect(source.setData).toHaveBeenCalledWith('converted')
  })

  it('transforms the request as MapLibre does, such as to add headers', async () => {
    global.fetch = jest.fn(() =>
      Promise.resolve({ ok: true, json: () => emptyCollection })
    )
    const transformRequest = jest.fn(() => ({
      url: '/proxy/data.json',
      headers: { Authorization: 'Bearer token' },
      credentials: 'include'
    }))
    addGeoJSONDataset('/data.json', { transformRequest })
    expect(transformRequest).toHaveBeenCalledWith('/data.json', 'Source')
    expect(global.fetch).toHaveBeenCalledWith('/proxy/data.json', {
      headers: { Authorization: 'Bearer token' },
      credentials: 'include'
    })
  })

  it('leaves newer data alone when the fetch finishes later', async () => {
    global.fetch = jest.fn(() =>
      Promise.resolve({ ok: true, json: () => emptyCollection })
    )
    const { source } = addGeoJSONDataset('/data.json')
    cancelPendingFetch(source)
    await waitForFetch()
    expect(source.setData).not.toHaveBeenCalled()
  })

  it('leaves a source added again with the same id alone', async () => {
    global.fetch = jest.fn(() =>
      Promise.resolve({ ok: true, json: () => emptyCollection })
    )
    const { map, source } = addGeoJSONDataset('/data.json')
    map.getSource.mockReturnValue({ setData: jest.fn() })
    await waitForFetch()
    expect(source.setData).not.toHaveBeenCalled()
  })

  it('logs a failed fetch', async () => {
    const warn = jest.spyOn(logger, 'warn').mockImplementation(() => {})
    global.fetch = jest.fn(() =>
      Promise.resolve({ ok: false, status: 404, statusText: 'Not Found' })
    )
    addGeoJSONDataset('/missing.json')
    await waitForFetch()
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('404 Not Found'))
  })
})
