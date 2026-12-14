import { renderHook, act } from '@testing-library/react'
import { useMapStateSync } from './useMapStateSync'
import { useConfig } from '../store/configContext.js'
import { useMap } from '../store/mapContext.js'
import { useService } from '../store/serviceContext.js'
import { EVENTS } from '../../config/events.js'

jest.mock('../store/configContext.js')
jest.mock('../store/mapContext.js')
jest.mock('../store/serviceContext.js')

describe('useMapStateSync', () => {
  let mockMapProvider, mockDispatch, mockEventBus

  beforeEach(() => {
    mockMapProvider = {
      getCenter: jest.fn(() => ({ lat: 51.5, lng: -0.1 })),
      getZoom: jest.fn(() => 10)
    }
    mockDispatch = jest.fn()
    mockEventBus = {
      on: jest.fn(),
      off: jest.fn(),
      emit: jest.fn()
    }

    useConfig.mockReturnValue({ mapProvider: mockMapProvider })
    useMap.mockReturnValue({ dispatch: mockDispatch })
    useService.mockReturnValue({ eventBus: mockEventBus })
  })

  it('does nothing when no mapProvider (line 13)', () => {
    useConfig.mockReturnValue({ mapProvider: null })
    renderHook(() => useMapStateSync())

    expect(mockEventBus.on).not.toHaveBeenCalled()
  })

  it('registers event listeners on mount', () => {
    renderHook(() => useMapStateSync())

    expect(mockEventBus.on).toHaveBeenCalledWith(
      EVENTS.MAP_MOVE,
      expect.any(Function)
    )
    expect(mockEventBus.on).toHaveBeenCalledWith(
      EVENTS.MAP_MOVE_END,
      expect.any(Function)
    )
    expect(mockEventBus.on).toHaveBeenCalledWith(
      EVENTS.MAP_FIRST_IDLE,
      expect.any(Function)
    )
  })

  it('handles map:move event', () => {
    renderHook(() => useMapStateSync())

    const handleMapMove = mockEventBus.on.mock.calls.find(
      (call) => call[0] === EVENTS.MAP_MOVE
    )[1]
    const payload = { center: { lat: 51.5, lng: -0.1 }, zoom: 12 }

    act(() => handleMapMove(payload))

    expect(mockDispatch).toHaveBeenCalledWith({
      type: 'MAP_MOVE',
      payload
    })
  })

  it('handles map:moveend event and emits stateupdated', () => {
    renderHook(() => useMapStateSync())

    const handleMapMoveEnd = mockEventBus.on.mock.calls.find(
      (call) => call[0] === EVENTS.MAP_MOVE_END
    )[1]
    const payload1 = { center: { lat: 51.5, lng: -0.1 }, zoom: 12 }
    const payload2 = { center: { lat: 52.0, lng: -0.2 }, zoom: 13 }

    act(() => handleMapMoveEnd(payload1))

    expect(mockDispatch).toHaveBeenCalledWith({
      type: 'MAP_MOVE_END',
      payload: payload1
    })
    expect(mockEventBus.emit).toHaveBeenCalledWith(EVENTS.MAP_STATE_UPDATED, {
      previous: null,
      current: payload1
    })

    act(() => handleMapMoveEnd(payload2))

    expect(mockEventBus.emit).toHaveBeenCalledWith(EVENTS.MAP_STATE_UPDATED, {
      previous: payload1,
      current: payload2
    })
  })

  it('handles map:firstidle only once (line 47)', () => {
    renderHook(() => useMapStateSync())

    const handleMapFirstIdle = mockEventBus.on.mock.calls.find(
      (call) => call[0] === EVENTS.MAP_FIRST_IDLE
    )[1]
    const payload = { ready: true }

    act(() => handleMapFirstIdle(payload))

    expect(mockMapProvider.getCenter).toHaveBeenCalled()
    expect(mockMapProvider.getZoom).toHaveBeenCalled()
    expect(mockDispatch).toHaveBeenCalledWith({
      type: 'MAP_FIRST_IDLE',
      payload
    })

    mockMapProvider.getCenter.mockClear()
    mockMapProvider.getZoom.mockClear()

    act(() => handleMapFirstIdle(payload))

    expect(mockMapProvider.getCenter).not.toHaveBeenCalled() // line 47: already initialized
    expect(mockMapProvider.getZoom).not.toHaveBeenCalled()
  })

  it('cleans up event listeners on unmount', () => {
    const { unmount } = renderHook(() => useMapStateSync())

    const handleMapMove = mockEventBus.on.mock.calls.find(
      (call) => call[0] === EVENTS.MAP_MOVE
    )[1]
    const handleMapMoveEnd = mockEventBus.on.mock.calls.find(
      (call) => call[0] === EVENTS.MAP_MOVE_END
    )[1]
    const handleMapFirstIdle = mockEventBus.on.mock.calls.find(
      (call) => call[0] === EVENTS.MAP_FIRST_IDLE
    )[1]

    unmount()

    expect(mockEventBus.off).toHaveBeenCalledWith(
      EVENTS.MAP_MOVE,
      handleMapMove
    )
    expect(mockEventBus.off).toHaveBeenCalledWith(
      EVENTS.MAP_MOVE_END,
      handleMapMoveEnd
    )
    expect(mockEventBus.off).toHaveBeenCalledWith(
      EVENTS.MAP_FIRST_IDLE,
      handleMapFirstIdle
    )
  })

  it('re-registers listeners when mapProvider changes', () => {
    const { rerender } = renderHook(() => useMapStateSync())

    expect(mockEventBus.on).toHaveBeenCalledTimes(3)

    const newMapProvider = {
      getCenter: jest.fn(() => ({ lat: 40.7, lng: -74.0 })),
      getZoom: jest.fn(() => 8)
    }
    useConfig.mockReturnValue({ mapProvider: newMapProvider })

    rerender()

    expect(mockEventBus.off).toHaveBeenCalledTimes(3)
    expect(mockEventBus.on).toHaveBeenCalledTimes(6)
  })
})
