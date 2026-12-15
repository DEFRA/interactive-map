// The frame plugin: a regular shaped frame over the map, for the user to position an area by moving
// the map under it, and the methods a service calls to show one. Done and Cancel end the framing.
import createFramePlugin from '../../../plugins/frame/src/index.js'
import { getMap, mountMap, once, nextMoveEnd } from '../support/mountMap.js'
// Last import: eslint-plugin-storybook's await-interactions rule only checks a file whose last
// import is from storybook/test
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'

export default {
  title: 'Plugins/Frame',
  // args are the frame plugin's options
  render: (args) => {
    const framePlugin = createFramePlugin(args)
    const container = mountMap({ plugins: [framePlugin] })
    container.framePlugin = framePlugin
    return container
  },
  args: {}
}

/**
 * The map, and the frame plugin once its methods have been added to it
 *
 * @param {HTMLElement} canvasElement
 */
const getFrame = async (canvasElement) => {
  const map = await getMap(canvasElement)
  const frame = canvasElement.firstElementChild.framePlugin
  await waitFor(() => expect(frame.addFrame).toBeTypeOf('function'))
  return { map, frame }
}

/**
 * Calls a spy with every `eventName` the map emits
 *
 * @param {Object} map - the InteractiveMap
 * @param {string} eventName
 */
const listen = (map, eventName) => {
  const handler = fn()
  map.on(eventName, handler)
  return handler
}

/** @param {HTMLElement} canvasElement */
const frameDisplay = (canvasElement) =>
  canvasElement.querySelector('.im-c-frame-display')

// The frame plugin's buttons, found again each time: they're only shown while there's a frame
const button = (canvas, name) => canvas.queryByRole('button', { name })

/**
 * Waits for the frame to be shown, once its size has been worked out
 *
 * @param {HTMLElement} canvasElement
 * @returns {Promise<HTMLElement>}
 */
const findFrame = async (canvasElement) => {
  await waitFor(() => expect(frameDisplay(canvasElement)).toBeVisible())
  await waitFor(() =>
    expect(
      frameDisplay(canvasElement).getBoundingClientRect().width
    ).toBeGreaterThan(0)
  )
  return frameDisplay(canvasElement)
}

/**
 * The frame's width divided by its height, on screen
 *
 * @param {HTMLElement} element
 */
const aspectRatioOf = (element) => {
  const rect = element.getBoundingClientRect()
  return rect.width / rect.height
}

/**
 * A polygon's corners on screen, as [left, top, right, bottom] in page pixels
 *
 * @param {Object} engineMap - the MapLibre map
 * @param {number[][]} ring - the polygon's outer ring, in [lng, lat]
 */
const screenBoundsOf = (engineMap, ring) => {
  const container = engineMap.getContainer().getBoundingClientRect()
  const points = ring.map((position) => engineMap.project(position))
  const xs = points.map((point) => point.x + container.left)
  const ys = points.map((point) => point.y + container.top)
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
}

/**
 * Expects a polygon to cover the frame on screen, to within a pixel or two
 *
 * @param {Object} engineMap - the MapLibre map
 * @param {number[][]} ring - the polygon's outer ring, in [lng, lat]
 * @param {DOMRect} rect - the frame's position, from getBoundingClientRect
 */
const expectToMatchFrame = async (engineMap, ring, rect) => {
  const bounds = screenBoundsOf(engineMap, ring)
  const expected = [rect.left, rect.top, rect.right, rect.bottom]
  for (let i = 0; i < 4; i++) {
    await expect(bounds[i]).toBeCloseTo(expected[i], -0.5)
  }
}

/**
 * Whether a [lng, lat] position is inside a rectangular polygon
 *
 * @param {number[][]} ring - the polygon's outer ring
 * @param {number[]} position
 */
const contains = (ring, position) => {
  const lngs = ring.map((corner) => corner[0])
  const lats = ring.map((corner) => corner[1])
  return (
    position[0] > Math.min(...lngs) &&
    position[0] < Math.max(...lngs) &&
    position[1] > Math.min(...lats) &&
    position[1] < Math.max(...lats)
  )
}

export const AddFrame = {
  play: async ({ canvasElement, step }) => {
    const { map, frame } = await getFrame(canvasElement)
    const canvas = within(canvasElement)

    await step(
      "Before a frame is added there's no frame, and no Done or Cancel",
      async () => {
        await expect(frameDisplay(canvasElement)).toBeNull()
        await expect(button(canvas, 'Done')).toBeNull()
        await expect(button(canvas, 'Cancel')).toBeNull()
      }
    )

    let element
    await step(
      'addFrame shows a square frame over the centre of the map',
      async () => {
        const added = once(map, 'frame:add')
        const updated = once(map, 'frame:updated')
        frame.addFrame('area-1')
        await added
        element = await findFrame(canvasElement)
        await expect(aspectRatioOf(element)).toBeCloseTo(1, 2)
        // The default maximum width on desktop
        await expect(element.getBoundingClientRect().width).toBeLessThanOrEqual(
          400
        )

        // frame:updated gives the framed area, around the map's centre
        const feature = await updated
        await expect(feature.id).toBe('area-1')
        await expect(feature.geometry.type).toBe('Polygon')
        const center = map.engineMap.getCenter()
        await expect(
          contains(feature.geometry.coordinates[0], [center.lng, center.lat])
        ).toBe(true)
      }
    )

    await step("Done and Cancel are shown while there's a frame", async () => {
      await waitFor(() => expect(button(canvas, 'Done')).toBeVisible())
      await expect(button(canvas, 'Cancel')).toBeVisible()
    })

    await step('Done gives the framed area and removes the frame', async () => {
      // The frame is gone once Done is clicked, so note where it was
      const rect = element.getBoundingClientRect()
      const done = once(map, 'frame:done')
      await userEvent.click(button(canvas, 'Done'))
      const feature = await done
      await expect(feature.id).toBe('area-1')
      await expect(feature.geometry.type).toBe('Polygon')
      // Four corners, and the first again to close the ring
      const ring = feature.geometry.coordinates[0]
      await expect(ring).toHaveLength(5)
      await expect(ring[4]).toEqual(ring[0])
      await expectToMatchFrame(map.engineMap, ring, rect)

      await waitFor(() => expect(frameDisplay(canvasElement)).toBeNull())
      await waitFor(() => expect(button(canvas, 'Done')).toBeNull())
      await expect(button(canvas, 'Cancel')).toBeNull()
    })
  }
}

export const Cancel = {
  play: async ({ canvasElement }) => {
    const { map, frame } = await getFrame(canvasElement)
    const canvas = within(canvasElement)
    const done = listen(map, 'frame:done')

    frame.addFrame('area-1')
    await findFrame(canvasElement)
    await waitFor(() => expect(button(canvas, 'Cancel')).toBeVisible())

    // Cancel removes the frame without giving an area
    const cancelled = once(map, 'frame:cancel')
    await userEvent.click(button(canvas, 'Cancel'))
    await cancelled
    await waitFor(() => expect(frameDisplay(canvasElement)).toBeNull())
    await waitFor(() => expect(button(canvas, 'Done')).toBeNull())
    await expect(button(canvas, 'Cancel')).toBeNull()
    await expect(done).not.toHaveBeenCalled()
  }
}

export const MovingTheMap = {
  play: async ({ canvasElement, step }) => {
    const { map, frame } = await getFrame(canvasElement)
    const canvas = within(canvasElement)

    const first = once(map, 'frame:updated')
    frame.addFrame('area-1')
    const element = await findFrame(canvasElement)
    const before = (await first).geometry.coordinates[0]

    let after
    await step(
      'Panning the map moves the framed area, and emits frame:updated',
      async () => {
        const updated = once(map, 'frame:updated')
        const moved = nextMoveEnd(map)
        map.engineMap.panBy([200, 0], { animate: false })
        await moved
        after = (await updated).geometry.coordinates[0]
        // Panned right, so the area is further east, at the same latitude
        await expect(after[0][0]).toBeGreaterThan(before[0][0])
        await expect(after[0][1]).toBeCloseTo(before[0][1], 6)
      }
    )

    await step(
      'The frame stays where it is on screen, and Done gives the new area',
      async () => {
        const rect = element.getBoundingClientRect()
        const done = once(map, 'frame:done')
        await userEvent.click(button(canvas, 'Done'))
        const ring = (await done).geometry.coordinates[0]
        await expect(ring).toEqual(after)
        await expectToMatchFrame(map.engineMap, ring, rect)
      }
    )
  }
}

export const AspectRatio = {
  // The plugin's options set the frame's shape for every frame
  args: { aspectRatio: 2 },
  play: async ({ canvasElement, step }) => {
    const { map, frame } = await getFrame(canvasElement)
    const canvas = within(canvasElement)

    await step("The plugin's aspectRatio sets the frame's shape", async () => {
      frame.addFrame('wide')
      const element = await findFrame(canvasElement)
      await waitFor(() => expect(aspectRatioOf(element)).toBeCloseTo(2, 2))
    })

    await step('The config passed to addFrame overrides it', async () => {
      const cancelled = once(map, 'frame:cancel')
      await waitFor(() => expect(button(canvas, 'Cancel')).toBeVisible())
      await userEvent.click(button(canvas, 'Cancel'))
      await cancelled
      await waitFor(() => expect(frameDisplay(canvasElement)).toBeNull())

      frame.addFrame('tall', { aspectRatio: 0.5 })
      const element = await findFrame(canvasElement)
      await waitFor(() => expect(aspectRatioOf(element)).toBeCloseTo(0.5, 2))
    })
  }
}

export const MaximumWidth = {
  args: { desktopWidth: '200px' },
  play: async ({ canvasElement }) => {
    const { frame } = await getFrame(canvasElement)

    // The tests run at desktop size, where desktopWidth limits the frame
    frame.addFrame('small')
    const element = await findFrame(canvasElement)
    await waitFor(() =>
      expect(element.getBoundingClientRect().width).toBeCloseTo(200, 0)
    )
    await expect(aspectRatioOf(element)).toBeCloseTo(1, 2)
  }
}

// A field near the map's centre, about twice as wide as it is tall on screen
const FIELD = {
  type: 'Feature',
  id: 'field-1',
  properties: {},
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [-2.47, 54.556],
        [-2.458, 54.556],
        [-2.458, 54.5595],
        [-2.47, 54.5595],
        [-2.47, 54.556]
      ]
    ]
  }
}

export const EditFeature = {
  play: async ({ canvasElement, step }) => {
    const { map, frame } = await getFrame(canvasElement)
    const canvas = within(canvasElement)
    const ring = FIELD.geometry.coordinates[0]

    let element
    await step(
      "editFeature shows a frame with the feature's shape, and fits the map to it",
      async () => {
        const bounds = screenBoundsOf(map.engineMap, ring)
        const featureAspectRatio =
          (bounds[2] - bounds[0]) / (bounds[3] - bounds[1])

        const edited = once(map, 'frame:edit')
        frame.editFeature(FIELD)
        await edited
        element = await findFrame(canvasElement)
        await expect(aspectRatioOf(element)).toBeCloseTo(featureAspectRatio, 1)
        await waitFor(() =>
          expectToMatchFrame(
            map.engineMap,
            ring,
            element.getBoundingClientRect()
          )
        )
      }
    )

    await step(
      'Done without moving the map gives the feature back, with its ID',
      async () => {
        const done = once(map, 'frame:done')
        await waitFor(() => expect(button(canvas, 'Done')).toBeVisible())
        await userEvent.click(button(canvas, 'Done'))
        const feature = await done
        await expect(feature.id).toBe('field-1')
        const result = feature.geometry.coordinates[0]
        // Corners in the order top left, top right, bottom right, bottom left
        const west = -2.47
        const south = 54.556
        const east = -2.458
        const north = 54.5595
        const expected = [
          [west, north],
          [east, north],
          [east, south],
          [west, south],
          [west, north]
        ]
        for (let i = 0; i < expected.length; i++) {
          await expect(result[i][0]).toBeCloseTo(expected[i][0], 4)
          await expect(result[i][1]).toBeCloseTo(expected[i][1], 4)
        }
        await waitFor(() => expect(frameDisplay(canvasElement)).toBeNull())
      }
    )
  }
}

export const EditFeatureWithIdInProperties = {
  play: async ({ canvasElement }) => {
    const { map, frame } = await getFrame(canvasElement)
    const canvas = within(canvasElement)

    // A feature without an id is identified by its properties' id
    frame.editFeature({
      ...FIELD,
      id: undefined,
      properties: { id: 'field-2' }
    })
    await findFrame(canvasElement)
    const done = once(map, 'frame:done')
    await waitFor(() => expect(button(canvas, 'Done')).toBeVisible())
    await userEvent.click(button(canvas, 'Done'))
    await expect((await done).id).toBe('field-2')
  }
}
