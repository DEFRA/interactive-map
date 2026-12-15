import { initialiseDatasets } from './initialiseDatasets.js'
import { createDynamicSource } from '../fetch/createDynamicSource.js'
import { logger } from '../../../../src/services/logger.js'

jest.mock('../fetch/createDynamicSource.js')
jest.mock('../../../../src/services/logger.js')

const datasetRegistry = {
  attach: jest.fn(),
  attachCreateDataset: jest.fn(),
  attachMenuStateRef: jest.fn(),
  forEachDataset: jest.fn(),
  invalidateKeyItemsOnMenuStateChange: jest.fn()
}

// ─── helpers ─────────────────────────────────────────────────────────────────

const makeAdapter = (overrides = {}) => ({
  init: jest.fn().mockResolvedValue(undefined),
  attachDynamicSources: jest.fn(),
  onMapStyleChange: jest.fn(),
  onMapSizeChange: jest.fn().mockResolvedValue(undefined),
  setData: jest.fn(),
  updateData: jest.fn(),
  applyGlobalVisibility: jest.fn(),
  destroy: jest.fn(),
  createDataset: jest.fn(),
  ...overrides
})

const makeEventBus = () => {
  const handlers = {}
  return {
    on: jest.fn((event, handler) => {
      handlers[event] = handler
    }),
    requestOnce: jest.fn((event, handler) => {
      handlers[event] = handler
    }),
    emitWhenRequested: jest.fn(() => () => {}),
    off: jest.fn(),
    emit: jest.fn(),
    _handlers: handlers
  }
}

const makeArgs = (overrides = {}) => {
  const eventBus = makeEventBus()
  return {
    adapter: makeAdapter(),
    datasetRegistry,
    pluginConfig: { datasets: [{ id: 'roads', label: 'Roads' }] },
    pluginStateRef: {},
    mapStyle: { layers: [] },
    mapProvider: { map: {} },
    events: { MAP_SIZE_CHANGE: 'map:sizeChange' },
    dispatch: jest.fn(),
    eventBus,
    ...overrides
  }
}

beforeEach(() => {
  jest.clearAllMocks()
  datasetRegistry.forEachDataset.mockImplementation(() => {})
})

// ─── initialisation ──────────────────────────────────────────────────────────

describe('initialiseDatasets', () => {
  it('calls adapter.init with mapStyle', () => {
    const args = makeArgs()
    initialiseDatasets(args)
    expect(args.adapter.init).toHaveBeenCalledWith()
  })

  it('attaches mappedDatasets to datasetRegistry', () => {
    const args = makeArgs()
    initialiseDatasets(args)
    expect(datasetRegistry.attach).toHaveBeenCalled()
  })

  it('attaches adapter.createDataset to datasetRegistry when provided', () => {
    const args = makeArgs()
    initialiseDatasets(args)
    expect(datasetRegistry.attachCreateDataset).toHaveBeenCalledWith(
      args.adapter.createDataset
    )
  })

  it('does not call attachCreateDataset when adapter has no createDataset', () => {
    const args = makeArgs({
      adapter: makeAdapter({ createDataset: undefined })
    })
    initialiseDatasets(args)
    expect(datasetRegistry.attachCreateDataset).not.toHaveBeenCalled()
  })

  it('dispatches SET_GLOBAL_STATE when pluginConfig.globals is provided', () => {
    const globals = { opacity: 0.8 }
    const args = makeArgs({ pluginConfig: { datasets: [], globals } })
    initialiseDatasets(args)
    expect(args.dispatch).toHaveBeenCalledWith({
      type: 'SET_GLOBAL_STATE',
      payload: globals
    })
  })

  it('does not dispatch SET_GLOBAL_STATE when pluginConfig.globals is absent', () => {
    const args = makeArgs()
    initialiseDatasets(args)
    expect(args.dispatch).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: 'SET_GLOBAL_STATE' })
    )
  })

  it('registers MAP_SET_STYLE event listeners', () => {
    const args = makeArgs()
    initialiseDatasets(args)
    expect(args.eventBus.on).toHaveBeenCalledWith(
      'map:sizeChange',
      expect.any(Function)
    )
  })

  describe('after adapter.init resolves', () => {
    it('dispatches SET_DATASETS', async () => {
      const args = makeArgs()
      initialiseDatasets(args)
      await Promise.resolve() // flush microtask
      expect(args.dispatch).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'SET_DATASETS' })
      )
    })

    it('emits datasets:ready', async () => {
      const args = makeArgs()
      initialiseDatasets(args)
      await Promise.resolve()
      expect(args.eventBus.emit).toHaveBeenCalledWith('datasets:ready')
    })

    it('creates dynamic sources for datasets with dynamicGeoJSON', async () => {
      const mockDynamicSource = { destroy: jest.fn() }
      createDynamicSource.mockReturnValue(mockDynamicSource)

      const dynamicDataset = {
        id: 'parcels',
        hasDynamicGeoJSON: true,
        dynamicGeoJSON: { url: 'http://example.com/geojson', idProperty: 'id' }
      }
      datasetRegistry.forEachDataset.mockImplementation((cb) =>
        cb(dynamicDataset)
      )

      const args = makeArgs()
      initialiseDatasets(args)
      await Promise.resolve()

      expect(createDynamicSource).toHaveBeenCalledWith(
        expect.objectContaining({
          dynamicGeoJSON: dynamicDataset.dynamicGeoJSON,
          mapProvider: args.mapProvider
        })
      )
    })

    it('does not create dynamic sources for datasets without dynamicGeoJSON', async () => {
      const nonDynamicDataset = { id: 'roads', hasDynamicGeoJSON: false }
      datasetRegistry.forEachDataset.mockImplementation((cb) =>
        cb(nonDynamicDataset)
      )

      const args = makeArgs()
      initialiseDatasets(args)
      await Promise.resolve()

      expect(createDynamicSource).not.toHaveBeenCalled()
    })
  })
})

// ─── adapter failure ──────────────────────────────────────────────────────────

describe('adapter failure', () => {
  it('logs an error and does not emit datasets:ready when adapter.init fails', async () => {
    const error = new Error('init failed')
    const args = makeArgs({
      adapter: makeAdapter({ init: jest.fn().mockRejectedValue(error) })
    })
    initialiseDatasets(args)
    await Promise.resolve()
    await Promise.resolve()

    expect(logger.error).toHaveBeenCalledWith(
      '[datasets] failed to add the datasets to the map',
      error
    )
    expect(args.eventBus.emit).not.toHaveBeenCalledWith('datasets:ready')
  })
})

// ─── event handlers ───────────────────────────────────────────────────────────

describe('event handlers', () => {
  it('delegates MAP_SIZE_CHANGE to adapter.onMapSizeChange with current mapStyle', () => {
    const args = makeArgs()
    initialiseDatasets(args)
    args.eventBus._handlers['map:sizeChange']()
    expect(args.adapter.onMapSizeChange).toHaveBeenCalled()
  })

  it('logs an error when adapter.onMapSizeChange fails', async () => {
    const error = new Error('resize failed')
    const args = makeArgs({
      adapter: makeAdapter({
        onMapSizeChange: jest.fn().mockRejectedValue(error)
      })
    })
    initialiseDatasets(args)
    args.eventBus._handlers['map:sizeChange']()
    await Promise.resolve()

    expect(logger.error).toHaveBeenCalledWith(
      '[datasets] failed to update the datasets for the new map size',
      error
    )
  })
})

// ─── returned API ─────────────────────────────────────────────────────────────

describe('returned API', () => {
  it('remove() unregisters event listeners and destroys adapter', () => {
    const args = makeArgs()
    const instance = initialiseDatasets(args)
    instance.remove()
    expect(args.eventBus.off).toHaveBeenCalledWith(
      'map:sizeChange',
      expect.any(Function)
    )
    expect(args.adapter.destroy).toHaveBeenCalled()
  })

  it('remove() destroys all dynamic sources', async () => {
    const mockSource = { destroy: jest.fn() }
    createDynamicSource.mockReturnValue(mockSource)
    const mockDataset = {
      id: 'parcels',
      hasDynamicGeoJSON: true,
      dynamicGeoJSON: { url: 'http://x.com', idProperty: 'id' }
    }
    datasetRegistry.forEachDataset.mockImplementation((cb) => cb(mockDataset))

    const args = makeArgs()
    const instance = initialiseDatasets(args)
    await Promise.resolve()
    instance.remove()

    expect(mockSource.destroy).toHaveBeenCalled()
  })
})

// ─── onUpdate and onChange callbacks ──────────────────────────────────────────

describe('onUpdate and onChange callbacks', () => {
  it("pass a dynamic source's full data to adapter.setData, and its changes to adapter.updateData", async () => {
    const mockSource = { destroy: jest.fn() }
    let callbacks
    createDynamicSource.mockImplementation(({ onUpdate, onChange }) => {
      callbacks = { onUpdate, onChange }
      return mockSource
    })
    const mockDataset = {
      id: 'parcels',
      hasDynamicGeoJSON: true,
      dynamicGeoJSON: {}
    }
    datasetRegistry.forEachDataset.mockImplementation((cb) => cb(mockDataset))

    const args = makeArgs()
    initialiseDatasets(args)
    await Promise.resolve()

    const geojson = { type: 'FeatureCollection', features: [] }
    callbacks.onUpdate('parcels', geojson)
    expect(args.adapter.setData).toHaveBeenCalledWith('parcels', geojson)

    const changes = { add: [], remove: ['a'] }
    callbacks.onChange('parcels', changes)
    expect(args.adapter.updateData).toHaveBeenCalledWith('parcels', changes)
  })
})

// ─── menu:state request ───────────────────────────────────────────────────────

describe('menu:state request', () => {
  it('attaches the menu state ref to the registry', () => {
    const args = makeArgs()
    initialiseDatasets(args)

    const menuStateRef = { current: { menuState: { timeframe: 'present' } } }
    args.eventBus._handlers['menu:state'](menuStateRef)

    expect(datasetRegistry.attachMenuStateRef).toHaveBeenCalledWith(
      menuStateRef
    )
  })
})

// ─── menu:changed handler ─────────────────────────────────────────────────────

describe('menu:changed handler', () => {
  it('calls invalidateKeyItemsOnMenuStateChange and applyGlobalVisibility', () => {
    const args = makeArgs()
    initialiseDatasets(args)

    const menuState = { items: [{ id: 'roads', visible: true }] }
    args.eventBus._handlers['menu:changed'](menuState)

    expect(
      datasetRegistry.invalidateKeyItemsOnMenuStateChange
    ).toHaveBeenCalledWith(menuState)
    expect(args.adapter.applyGlobalVisibility).toHaveBeenCalled()
  })
})
