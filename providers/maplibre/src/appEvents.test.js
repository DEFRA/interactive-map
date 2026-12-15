import { attachAppEvents } from './appEvents.js'
import { EVENTS } from '../../../src/config/events.js'

describe('attachAppEvents', () => {
  let map, mapProvider, eventBus, events

  beforeEach(() => {
    map = {
      setStyle: jest.fn(),
      setPixelRatio: jest.fn(),
      once: jest.fn(),
      off: jest.fn()
    }
    mapProvider = { mapSize: null }
    eventBus = {
      on: jest.fn(),
      off: jest.fn(),
      emit: jest.fn()
    }
    events = {
      MAP_SET_STYLE: 'map:set-style',
      MAP_SET_PIXEL_RATIO: 'map:set-pixel-ratio',
      MAP_STYLE_CHANGE: EVENTS.MAP_STYLE_CHANGE,
      MAP_SIZE_CHANGE: 'map:size-change'
    }
  })

  it('attaches handlers and triggers correct map methods', () => {
    const controller = attachAppEvents({ mapProvider, map, events, eventBus })

    // Verify eventBus.on was called with correct handlers
    expect(eventBus.on).toHaveBeenCalledWith(
      events.MAP_SET_STYLE,
      expect.any(Function)
    )
    expect(eventBus.on).toHaveBeenCalledWith(
      events.MAP_SET_PIXEL_RATIO,
      expect.any(Function)
    )
    expect(eventBus.on).toHaveBeenCalledWith(
      events.MAP_SIZE_CHANGE,
      expect.any(Function)
    )

    // Extract the attached handlers
    const styleHandler = eventBus.on.mock.calls.find(
      (c) => c[0] === events.MAP_SET_STYLE
    )[1]
    const pixelHandler = eventBus.on.mock.calls.find(
      (c) => c[0] === events.MAP_SET_PIXEL_RATIO
    )[1]

    // Call handlers to verify map methods
    styleHandler({ id: 'outdoor', url: 'style.json' })
    pixelHandler(2)

    expect(map.setStyle).toHaveBeenCalledWith('style.json', { diff: false })
    expect(map.once).toHaveBeenCalledWith('style.load', expect.any(Function))
    expect(map.setPixelRatio).toHaveBeenCalledWith(2)

    // Simulate style.load firing — should emit MAP_STYLE_CHANGE
    const styleLoadCallback = map.once.mock.calls.find(
      (c) => c[0] === 'style.load'
    )[1]
    styleLoadCallback()
    expect(eventBus.emit).toHaveBeenCalledWith(events.MAP_STYLE_CHANGE, {
      mapStyleId: 'outdoor'
    })

    // Verify remove detaches all handlers
    controller.remove()
    expect(eventBus.off).toHaveBeenCalledWith(
      events.MAP_SET_STYLE,
      styleHandler
    )
    expect(eventBus.off).toHaveBeenCalledWith(
      events.MAP_SET_PIXEL_RATIO,
      pixelHandler
    )
    const sizeHandler = eventBus.on.mock.calls.find(
      (c) => c[0] === events.MAP_SIZE_CHANGE
    )[1]
    expect(eventBus.off).toHaveBeenCalledWith(
      events.MAP_SIZE_CHANGE,
      sizeHandler
    )
  })

  it('updates mapProvider.mapSize when MAP_SIZE_CHANGE fires', () => {
    attachAppEvents({ mapProvider, map, events, eventBus })

    const sizeHandler = eventBus.on.mock.calls.find(
      (c) => c[0] === events.MAP_SIZE_CHANGE
    )[1]
    sizeHandler({ mapSize: 'large' })

    expect(mapProvider.mapSize).toBe('large')
  })

  describe('MAP_STYLE_CHANGE', () => {
    let setStyle
    const styleLoadListeners = () =>
      map.once.mock.calls.filter((c) => c[0] === 'style.load').map((c) => c[1])

    beforeEach(() => {
      attachAppEvents({ mapProvider, map, events, eventBus })
      setStyle = eventBus.on.mock.calls.find(
        (c) => c[0] === events.MAP_SET_STYLE
      )[1]
    })

    it('is emitted once, with the id, when the style loads', () => {
      setStyle({ id: 'outdoor', url: 'outdoor.json' })
      styleLoadListeners()[0]()

      expect(eventBus.emit).toHaveBeenCalledTimes(1)
      expect(eventBus.emit).toHaveBeenCalledWith(events.MAP_STYLE_CHANGE, {
        mapStyleId: 'outdoor'
      })
    })

    it('is only emitted for the last style set when one is set before the previous one loads', () => {
      setStyle({ id: 'outdoor', url: 'outdoor.json' })
      setStyle({ id: 'dark', url: 'dark.json' })

      const listeners = styleLoadListeners()
      expect(map.off).toHaveBeenCalledWith('style.load', listeners[0])
      listeners[1]()
      expect(eventBus.emit).toHaveBeenCalledTimes(1)
      expect(eventBus.emit).toHaveBeenCalledWith(events.MAP_STYLE_CHANGE, {
        mapStyleId: 'dark'
      })
    })

    it('does not remove a listener that has already fired', () => {
      setStyle({ id: 'outdoor', url: 'outdoor.json' })
      styleLoadListeners()[0]()
      setStyle({ id: 'dark', url: 'dark.json' })

      expect(map.off).not.toHaveBeenCalled()
    })

    it('remove() stops a style still loading from being announced', () => {
      const controller = attachAppEvents({ mapProvider, map, events, eventBus })
      const ownSetStyle = eventBus.on.mock.calls.filter(
        (c) => c[0] === events.MAP_SET_STYLE
      )[1][1]
      ownSetStyle({ id: 'outdoor', url: 'outdoor.json' })
      const pending = map.once.mock.calls.at(-1)[1]

      controller.remove()

      expect(map.off).toHaveBeenCalledWith('style.load', pending)
    })
  })
})
