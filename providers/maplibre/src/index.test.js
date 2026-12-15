import createMapLibreProvider from './index.js'
import { getWebGL } from './utils/detectWebgl.js'
import { supportsModuleWorkers } from './utils/detectModuleWorker.js'
import * as maplibreGl from 'maplibre-gl'
import { isUnbundledWorkerUrl } from './utils/workerUrl.js'
import { logger } from '../../../src/services/logger.js'
import { registerBngProjection } from './utils/bngProjection.js'

jest.mock('./utils/detectWebgl.js', () => ({ getWebGL: jest.fn() }))
jest.mock('./utils/detectModuleWorker.js', () => ({
  supportsModuleWorkers: jest.fn()
}))
jest.mock('./utils/workerUrl.js', () => ({
  getWorkerUrl: (version) =>
    `http://localhost/maplibre-gl-worker.mjs?v=${version}`,
  isUnbundledWorkerUrl: jest.fn(() => false)
}))
jest.mock('../../../src/services/logger.js', () => ({
  logger: { error: jest.fn(), warn: jest.fn() }
}))
jest.mock('maplibre-gl', () => ({
  getVersion: () => '6.0.0',
  setWorkerUrl: jest.fn()
}))
jest.mock('./maplibreProvider.js', () => ({ default: class MockProvider {} }))
jest.mock('./utils/bngProjection.js', () => ({
  registerBngProjection: jest.fn(() => Promise.resolve('bng projection'))
}))

describe('createMapLibreProvider', () => {
  beforeEach(() => {
    getWebGL.mockReturnValue({ isEnabled: true, error: null })
    supportsModuleWorkers.mockReturnValue(true)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  test('checkDeviceCapabilities: WebGL2, modern browser, module workers, no IE → isSupported true', () => {
    const result = createMapLibreProvider().checkDeviceCapabilities()

    expect(result.isSupported).toBe(true)
    expect(result.error).toBeFalsy()
    expect(getWebGL).toHaveBeenCalledWith(['webgl2'])
  })

  test('checkDeviceCapabilities: WebGL disabled → isSupported false, returns webGL error', () => {
    getWebGL.mockReturnValue({ isEnabled: false, error: 'WebGL not supported' })

    const result = createMapLibreProvider().checkDeviceCapabilities()

    expect(result.isSupported).toBe(false)
    expect(result.error).toBe('WebGL not supported')
  })

  test('checkDeviceCapabilities: IE detected → error is IE message', () => {
    Object.defineProperty(document, 'documentMode', {
      get: () => 11,
      configurable: true
    })

    try {
      const result = createMapLibreProvider().checkDeviceCapabilities()
      expect(result.isSupported).toBe(false)
      expect(result.error).toBe('Internet Explorer is not supported')
    } finally {
      Object.defineProperty(document, 'documentMode', {
        get: () => undefined,
        configurable: true
      })
    }
  })

  // Not Object.hasOwn: polyfills.js adds it before this check runs
  test('checkDeviceCapabilities: no Intl.supportedValuesOf → isSupported false', () => {
    const restoreSupportedValuesOf = Intl.supportedValuesOf
    delete Intl.supportedValuesOf

    try {
      const result = createMapLibreProvider().checkDeviceCapabilities()
      expect(result.isSupported).toBe(false)
      expect(result.error).toBe(
        'Browser does not support the JavaScript features MapLibre requires'
      )
    } finally {
      Intl.supportedValuesOf = restoreSupportedValuesOf
    }
  })

  test('checkDeviceCapabilities: no RegExp lookbehind → isSupported false', () => {
    const NativeRegExp = globalThis.RegExp
    globalThis.RegExp = function () {
      throw new SyntaxError('Invalid regular expression')
    }

    try {
      const result = createMapLibreProvider().checkDeviceCapabilities()
      expect(result.isSupported).toBe(false)
      expect(result.error).toBe(
        'Browser does not support the JavaScript features MapLibre requires'
      )
    } finally {
      globalThis.RegExp = NativeRegExp
    }
  })

  test('checkDeviceCapabilities: no module workers → isSupported false', () => {
    supportsModuleWorkers.mockReturnValue(false)

    const result = createMapLibreProvider().checkDeviceCapabilities()

    expect(result.isSupported).toBe(false)
    expect(result.error).toBe('Browser does not support module workers')
  })

  test('load returns MapProvider, mapFramework, and merged mapProviderConfig', async () => {
    const result = await createMapLibreProvider({ tileSize: 512 }).load()

    expect(result.MapProvider).toBeDefined()
    expect(result.mapFramework).toBeDefined()
    expect(result.mapProviderConfig).toEqual({
      tileSize: 512,
      crs: 'EPSG:4326',
      crsProjection: null
    })
  })

  test('load uses empty default config', async () => {
    const { mapProviderConfig } = await createMapLibreProvider().load()

    expect(mapProviderConfig).toEqual({ crs: 'EPSG:4326', crsProjection: null })
  })

  test('load registers the British National Grid projection for an EPSG:27700 map', async () => {
    const { mapProviderConfig } = await createMapLibreProvider({
      crs: 'EPSG:27700'
    }).load()

    expect(mapProviderConfig).toEqual({
      crs: 'EPSG:27700',
      crsProjection: 'bng projection'
    })
  })

  test("load warns about a crs MapLibre doesn't support, and uses EPSG:4326", async () => {
    const { mapProviderConfig } = await createMapLibreProvider({
      crs: 'EPSG:3857'
    }).load()

    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining("doesn't support the crs 'EPSG:3857'")
    )
    expect(mapProviderConfig).toEqual({ crs: 'EPSG:4326', crsProjection: null })
  })

  test('load passes crsWorkerUrl to the British National Grid registration', async () => {
    await createMapLibreProvider({
      crs: 'EPSG:27700',
      crsWorkerUrl: '/assets/bngTransform.mjs'
    }).load()

    expect(registerBngProjection).toHaveBeenCalledWith(
      expect.anything(),
      '/assets/bngTransform.mjs'
    )
  })

  test('load sets the configured workerUrl when provided', async () => {
    await createMapLibreProvider({
      workerUrl: '/assets/maplibre-gl-worker.mjs'
    }).load()

    expect(maplibreGl.setWorkerUrl).toHaveBeenCalledWith(
      '/assets/maplibre-gl-worker.mjs'
    )
  })

  test('load sets the bundled worker URL when workerUrl is not provided', async () => {
    await createMapLibreProvider().load()

    expect(maplibreGl.setWorkerUrl).toHaveBeenCalledWith(
      'http://localhost/maplibre-gl-worker.mjs?v=6.0.0'
    )
  })

  test("load explains how to set workerUrl when the build didn't include the worker", async () => {
    isUnbundledWorkerUrl.mockReturnValueOnce(true)

    await createMapLibreProvider().load()

    expect(logger.error).toHaveBeenCalledWith(
      expect.stringContaining('workerUrl')
    )
    expect(maplibreGl.setWorkerUrl).toHaveBeenCalled()
  })

  test('load does not check the worker URL when workerUrl is provided', async () => {
    await createMapLibreProvider({
      workerUrl: '/assets/maplibre-gl-worker.mjs'
    }).load()

    expect(isUnbundledWorkerUrl).not.toHaveBeenCalled()
    expect(logger.error).not.toHaveBeenCalled()
  })
})
