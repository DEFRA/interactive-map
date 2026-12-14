// The draw plugin: drawing, editing and managing points, lines and polygons. The stories draw with
// the keyboard, where Enter places a vertex at the crosshair in the map's centre and the arrow keys
// pan the map under it, and with the Add point button that opening the map controls shows.
import createDrawPlugin from '../../../plugins/draw/src/index.js'
import {
  getMap,
  mountMap,
  once as onceWithoutTimeout,
  nextMoveEnd
} from '../support/mountMap.js'
// Last import: eslint-plugin-storybook's await-interactions rule only checks a file whose last
// import is from storybook/test
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'

export default {
  title: 'Draw',
  // args are the draw plugin's options
  render: (args) => {
    const drawPlugin = createDrawPlugin(args)
    // mountMap's map style has no id, which the draw plugin must cope with
    const container = mountMap({ plugins: [drawPlugin] })
    container.drawPlugin = drawPlugin
    // Listened for as soon as the map exists, so it can't be missed
    container.drawReady = container.mapCreated.then((map) =>
      onceWithoutTimeout(map, 'draw:ready')
    )
    return container
  }
}

// Resolves with the payload of the next `eventName` the map emits. Rejects, naming the event, if it
// doesn't come, rather than leaving the story to time out without saying what it was waiting for.
const once = (map, eventName, timeout = 10000) =>
  Promise.race([
    onceWithoutTimeout(map, eventName),
    new Promise((resolve, reject) =>
      setTimeout(
        () => reject(new Error(`No ${eventName} event in ${timeout}ms`)),
        timeout
      )
    )
  ])

// The map, once the draw plugin is ready, and the plugin
const getDraw = async (canvasElement) => {
  const map = await getMap(canvasElement)
  await canvasElement.firstElementChild.drawReady
  return { map, draw: canvasElement.firstElementChild.drawPlugin }
}

const CENTER = [-2.464, 54.558] // The map's centre, from mountMap

// A square about 130m across, its south-west corner just off the map's centre. Space selects the
// vertex or midpoint nearest the centre, but not one exactly on it.
const SQUARE = {
  type: 'Polygon',
  coordinates: [
    [
      [-2.4641, 54.5579],
      [-2.4621, 54.5579],
      [-2.4621, 54.5589],
      [-2.4641, 54.5589],
      [-2.4641, 54.5579]
    ]
  ]
}
const SOUTH_WEST = SQUARE.coordinates[0][0]

const focusMap = async (canvas) => {
  const viewport = canvas.getByRole('application', {
    name: 'Interactive map application'
  })
  viewport.focus()
  await expect(viewport).toHaveFocus()
  return viewport
}

// Pans the map with an arrow key, so the crosshair is over a new spot
const pan = async (map, key) => {
  const moved = nextMoveEnd(map)
  await userEvent.keyboard(`{${key}}`)
  await moved
}

// The draw plugin's buttons, found again each time: they come and go with the draw mode
const button = (canvas, name) => canvas.queryByRole('button', { name })

// The ids of the features the draw plugin is showing on the map, not counting its editing
// handles. A feature crossing tiles is found once per tile.
const drawnIds = (engineMap) =>
  [
    ...new Set(
      ['mapbox-gl-draw-cold', 'mapbox-gl-draw-hot']
        .flatMap((source) => engineMap.querySourceFeatures(source))
        .filter((feature) => feature.properties.meta === 'feature')
        .map((feature) => feature.properties.id)
    )
  ].sort()

// The draw buttons are disabled with aria-disabled, so they stay focusable
const expectEnabled = (element) =>
  expect(element).not.toHaveAttribute('aria-disabled', 'true')
const expectDisabled = (element) =>
  expect(element).toHaveAttribute('aria-disabled', 'true')

const appRoot = (canvasElement) => canvasElement.querySelector('.im-o-app')

export const DrawPolygonWithKeyboard = {
  play: async ({ canvasElement, step }) => {
    const { map, draw } = await getDraw(canvasElement)
    const canvas = within(canvasElement)

    await step('newPolygon starts a draw session', async () => {
      const started = once(map, 'draw:started')
      draw.newPolygon('field-1')
      await expect(await started).toEqual({
        mode: 'draw_polygon',
        featureId: 'field-1'
      })
      await waitFor(() => expect(button(canvas, 'Done')).toBeVisible())
      await expectDisabled(button(canvas, 'Done'))
      await expect(button(canvas, 'Cancel')).toBeVisible()
      await expectDisabled(button(canvas, 'Undo'))
      await expect(appRoot(canvasElement)).toHaveClass('im-o-app--mode-draw')
    })

    await step(
      'Enter places a vertex at the crosshair, and Undo takes it away',
      async () => {
        await focusMap(canvas)
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expectEnabled(button(canvas, 'Undo')))
        await userEvent.click(button(canvas, 'Undo'))
        // Nothing left to undo
        await waitFor(() => expectDisabled(button(canvas, 'Undo')))
        await focusMap(canvas)
        // A placement straight after Undo is ignored, so its click can't also count on the map
        await pan(map, 'ArrowUp')
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expectEnabled(button(canvas, 'Undo')))
      }
    )

    await step('Undo takes away the last vertex', async () => {
      await pan(map, 'ArrowRight')
      await userEvent.keyboard('{Enter}')
      const invalid = once(map, 'draw:geometryinvalid')
      await userEvent.click(button(canvas, 'Undo'))
      // Back to one vertex, short of a polygon's three
      await expect(
        (await invalid).feature.geometry.coordinates[0]
      ).toHaveLength(1)
    })

    await step(
      'Three vertices make a polygon that can be finished',
      async () => {
        await focusMap(canvas)
        await pan(map, 'ArrowDown')
        await userEvent.keyboard('{Enter}')
        await expectDisabled(button(canvas, 'Done'))
        await pan(map, 'ArrowLeft')
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expectEnabled(button(canvas, 'Done')))
      }
    )

    await step('Done creates the polygon and ends the session', async () => {
      const created = once(map, 'draw:created')
      await userEvent.click(button(canvas, 'Done'))
      const feature = await created
      await expect(feature.id).toBe('field-1')
      await expect(feature.geometry.type).toBe('Polygon')
      // Three vertices, without the undone one, and the first again to close the ring
      await expect(feature.geometry.coordinates[0]).toHaveLength(4)
      await expect(feature.geometry.coordinates[0][0]).toEqual(
        feature.geometry.coordinates[0][3]
      )
      await waitFor(() =>
        expect(button(canvas, 'Done')).not.toBeInTheDocument()
      )
      await expect(appRoot(canvasElement)).not.toHaveClass(
        'im-o-app--mode-draw'
      )
      await waitFor(() => expect(drawnIds(map.engineMap)).toEqual(['field-1']))
    })
  }
}

export const DrawLineWithAddPointButton = {
  play: async ({ canvasElement, step }) => {
    const { map, draw } = await getDraw(canvasElement)
    const canvas = within(canvasElement)

    draw.newLine('path-1')
    await waitFor(() => expect(button(canvas, 'Cancel')).toBeVisible())

    await step(
      'Opening the map controls shows the Add point button',
      async () => {
        await expect(button(canvas, 'Add point')).not.toBeInTheDocument()
        await userEvent.click(
          canvas.getByRole('button', { name: 'Map controls' })
        )
        await waitFor(() => expect(button(canvas, 'Add point')).toBeVisible())
      }
    )

    await step('Add point places vertices, panning between them', async () => {
      await userEvent.click(button(canvas, 'Add point'))
      const moved = nextMoveEnd(map)
      await userEvent.click(canvas.getByRole('button', { name: /right$/ }))
      await moved
      await userEvent.click(button(canvas, 'Add point'))
      await waitFor(() => expectEnabled(button(canvas, 'Done')))
    })

    await step('Done creates a line through them', async () => {
      const created = once(map, 'draw:created')
      await userEvent.click(button(canvas, 'Done'))
      const feature = await created
      await expect(feature.geometry.type).toBe('LineString')
      await expect(feature.geometry.coordinates).toHaveLength(2)
      // The first vertex is west of the second
      await expect(feature.geometry.coordinates[0][0]).toBeLessThan(
        feature.geometry.coordinates[1][0]
      )
    })
  }
}

export const DrawPoint = {
  play: async ({ canvasElement }) => {
    const { map, draw } = await getDraw(canvasElement)
    const canvas = within(canvasElement)

    draw.newPoint('point-1', { properties: { name: 'Gate' } })
    await waitFor(() => expect(button(canvas, 'Cancel')).toBeVisible())
    // A point has nothing to undo or finish: it's created as soon as it's placed
    await expect(button(canvas, 'Undo')).not.toBeInTheDocument()

    await focusMap(canvas)
    const created = once(map, 'draw:created')
    await userEvent.keyboard('{Enter}')
    const feature = await created
    await expect(feature.id).toBe('point-1')
    await expect(feature.geometry.type).toBe('Point')
    await expect(feature.geometry.coordinates[0]).toBeCloseTo(CENTER[0], 3)
    await expect(feature.geometry.coordinates[1]).toBeCloseTo(CENTER[1], 3)
    await expect(feature.properties.name).toBe('Gate')
  }
}

export const Cancel = {
  play: async ({ canvasElement }) => {
    const { map, draw } = await getDraw(canvasElement)
    const canvas = within(canvasElement)
    const onCreated = fn()
    map.on('draw:created', onCreated)

    draw.newPolygon('field-1')
    await waitFor(() => expect(button(canvas, 'Cancel')).toBeVisible())
    await focusMap(canvas)
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expectEnabled(button(canvas, 'Undo')))

    const cancelled = once(map, 'draw:cancelled')
    await userEvent.click(button(canvas, 'Cancel'))
    await cancelled
    await waitFor(() =>
      expect(button(canvas, 'Cancel')).not.toBeInTheDocument()
    )
    await expect(appRoot(canvasElement)).not.toHaveClass('im-o-app--mode-draw')
    await expect(onCreated).not.toHaveBeenCalled()
    await waitFor(() => expect(drawnIds(map.engineMap)).toEqual([]))
  }
}

export const Validation = {
  args: {
    // Only shapes east of the map's centre are allowed
    onGeometryChange: ({ feature }) => ({
      valid: feature.geometry.coordinates[0].every(
        ([lng]) => lng >= CENTER[0] - 0.00001
      ),
      reason: 'Keep the shape east of the centre'
    })
  },
  play: async ({ canvasElement, step }) => {
    const { map, draw } = await getDraw(canvasElement)
    const canvas = within(canvasElement)

    draw.newPolygon('field-1')
    await waitFor(() => expect(button(canvas, 'Cancel')).toBeVisible())
    await focusMap(canvas)
    await userEvent.keyboard('{Enter}')
    await pan(map, 'ArrowRight')
    await userEvent.keyboard('{Enter}')

    await step(
      "A shape that fails the check can't be finished, and the reason is shown",
      async () => {
        const invalid = once(map, 'draw:geometryinvalid')
        await pan(map, 'ArrowLeft')
        await pan(map, 'ArrowLeft')
        await pan(map, 'ArrowDown')
        await userEvent.keyboard('{Enter}')
        const payload = await invalid
        await expect(payload).toMatchObject({
          reason: 'Keep the shape east of the centre',
          source: 'callback'
        })
        await expect(
          await canvas.findByText('Keep the shape east of the centre')
        ).toBeVisible()
        await expectDisabled(button(canvas, 'Done'))
      }
    )

    await step(
      'Undoing it and placing the vertex further east passes',
      async () => {
        await userEvent.click(button(canvas, 'Undo'))
        await focusMap(canvas)
        await pan(map, 'ArrowRight')
        await pan(map, 'ArrowRight')
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expectEnabled(button(canvas, 'Done')))
      }
    )
  }
}

export const RejectsSelfIntersection = {
  play: async ({ canvasElement, step }) => {
    const { map, draw } = await getDraw(canvasElement)
    const canvas = within(canvasElement)

    draw.newPolygon('field-1')
    await waitFor(() => expect(button(canvas, 'Cancel')).toBeVisible())
    await focusMap(canvas)
    // A triangle: centre, east, south
    await userEvent.keyboard('{Enter}')
    await pan(map, 'ArrowRight')
    await userEvent.keyboard('{Enter}')
    await pan(map, 'ArrowLeft')
    await pan(map, 'ArrowDown')
    await userEvent.keyboard('{Enter}')

    await step(
      'A vertex whose edge would cross the first edge is rejected',
      async () => {
        await pan(map, 'ArrowRight')
        await pan(map, 'ArrowUp')
        await pan(map, 'ArrowUp')
        const invalid = once(map, 'draw:geometryinvalid')
        await userEvent.keyboard('{Enter}')
        await expect(await invalid).toMatchObject({
          reason: 'Shape must not intersect itself',
          source: 'rules'
        })
        await expect(
          await canvas.findByText('Shape must not intersect itself')
        ).toBeVisible()
      }
    )

    await step("It isn't placed: finishing gives the triangle", async () => {
      await waitFor(() => expectEnabled(button(canvas, 'Done')))
      const created = once(map, 'draw:created')
      await userEvent.click(button(canvas, 'Done'))
      await expect((await created).geometry.coordinates[0]).toHaveLength(4)
    })
  }
}

export const EditPolygon = {
  play: async ({ canvasElement, step }) => {
    const { map, draw } = await getDraw(canvasElement)
    const canvas = within(canvasElement)
    draw.addFeature({ id: 'field-1', geometry: SQUARE })

    await step('editFeature opens the polygon for editing', async () => {
      const started = once(map, 'draw:editstart')
      await expect(draw.editFeature('field-1')).toBe(true)
      await expect(await started).toEqual({
        mode: 'edit_polygon',
        featureId: 'field-1'
      })
      await waitFor(() => expect(button(canvas, 'Done')).toBeVisible())
      await expect(appRoot(canvasElement)).toHaveClass('im-o-app--mode-draw')
      await expectDisabled(button(canvas, 'Delete point'))
      await expectDisabled(button(canvas, 'Undo'))
    })

    await step('Space selects the vertex nearest the centre', async () => {
      await focusMap(canvas)
      const selected = once(map, 'draw:vertexselection')
      await userEvent.keyboard(' ')
      await expect(await selected).toMatchObject({ index: 0, numVertices: 4 })
      await waitFor(() => expectEnabled(button(canvas, 'Delete point')))
    })

    await step('An arrow key moves it', async () => {
      const updated = once(map, 'draw:updated')
      await userEvent.keyboard('{ArrowUp}')
      const ring = (await updated).geometry.coordinates[0]
      await expect(ring[0][1]).toBeGreaterThan(SOUTH_WEST[1])
      await expect(ring[4]).toEqual(ring[0])
      await waitFor(() => expectEnabled(button(canvas, 'Undo')))
    })

    await step('Delete point removes it, leaving a triangle', async () => {
      const updated = once(map, 'draw:updated')
      await userEvent.click(button(canvas, 'Delete point'))
      await expect((await updated).geometry.coordinates[0]).toHaveLength(4)
      // A triangle can't lose another vertex
      await waitFor(() => expectDisabled(button(canvas, 'Delete point')))
    })

    await step('Undo puts it back where it was moved to', async () => {
      const updated = once(map, 'draw:updated')
      await userEvent.click(button(canvas, 'Undo'))
      const ring = (await updated).geometry.coordinates[0]
      await expect(ring).toHaveLength(5)
      await expect(ring[0][1]).toBeGreaterThan(SOUTH_WEST[1])
    })

    await step('Done finishes the edit', async () => {
      const edited = once(map, 'draw:edited')
      await userEvent.click(button(canvas, 'Done'))
      const feature = await edited
      await expect(feature.id).toBe('field-1')
      const ring = feature.geometry.coordinates[0]
      await expect(ring).toHaveLength(5)
      // Moved north, and the ring still closed
      await expect(ring[0][0]).toBeCloseTo(SOUTH_WEST[0], 6)
      await expect(ring[0][1]).toBeGreaterThan(SOUTH_WEST[1])
      await expect(ring[4]).toEqual(ring[0])
      await waitFor(() =>
        expect(button(canvas, 'Done')).not.toBeInTheDocument()
      )
      await expect(appRoot(canvasElement)).not.toHaveClass(
        'im-o-app--mode-draw'
      )
    })
  }
}

export const CancelEdit = {
  play: async ({ canvasElement }) => {
    const { map, draw } = await getDraw(canvasElement)
    const canvas = within(canvasElement)
    draw.addFeature({ id: 'field-1', geometry: SQUARE })

    draw.editFeature('field-1')
    await waitFor(() => expect(button(canvas, 'Done')).toBeVisible())
    await focusMap(canvas)
    const selected = once(map, 'draw:vertexselection')
    await userEvent.keyboard(' ')
    await selected
    await userEvent.keyboard('{ArrowUp}')
    await waitFor(() => expectEnabled(button(canvas, 'Undo')))

    const cancelled = once(map, 'draw:cancelled')
    await userEvent.click(button(canvas, 'Cancel'))
    await cancelled
    await waitFor(() =>
      expect(button(canvas, 'Cancel')).not.toBeInTheDocument()
    )

    // The polygon is put back as it was: finishing an edit of it, unchanged, gives the square
    draw.editFeature('field-1')
    await waitFor(() => expectEnabled(button(canvas, 'Done')))
    const edited = once(map, 'draw:edited')
    await userEvent.click(button(canvas, 'Done'))
    await expect((await edited).geometry).toEqual(SQUARE)
  }
}

export const ManageFeatures = {
  play: async ({ canvasElement, step }) => {
    const { map, draw } = await getDraw(canvasElement)
    const ids = () => drawnIds(map.engineMap)

    await step('addFeature shows features on the map', async () => {
      const added = once(map, 'draw:add')
      draw.addFeature({ id: 'field-1', geometry: SQUARE, stroke: '#d4351c' })
      await expect((await added).id).toBe('field-1')
      draw.addFeature({
        id: 'gate-1',
        geometry: { type: 'Point', coordinates: CENTER }
      })
      await waitFor(() => expect(ids()).toEqual(['field-1', 'gate-1']))
    })

    await step("setStyle changes a feature's style", async () => {
      const changed = once(map, 'draw:stylechange')
      await expect(draw.setStyle('field-1', { stroke: '#00703c' })).toBe(true)
      await expect(await changed).toMatchObject({
        featureId: 'field-1',
        properties: { stroke: '#00703c' }
      })
      await expect(
        draw.setStyle('no-such-feature', { stroke: '#00703c' })
      ).toBe(false)
    })

    await step(
      'setProperties adds properties, kept through an edit',
      async () => {
        const changed = once(map, 'draw:propertieschange')
        await expect(
          draw.setProperties('field-1', { name: 'North field' })
        ).toBe(true)
        await expect(await changed).toEqual({
          featureId: 'field-1',
          properties: { name: 'North field' }
        })

        const edited = once(map, 'draw:edited')
        draw.editFeature('field-1')
        await userEvent.click(
          await within(canvasElement).findByRole('button', { name: 'Done' })
        )
        await expect((await edited).properties).toMatchObject({
          name: 'North field'
        })
      }
    )

    await step('deleteFeature removes features', async () => {
      const deleted = once(map, 'draw:delete')
      draw.deleteFeature(['field-1', 'gate-1'])
      await expect(await deleted).toEqual({ featureId: ['field-1', 'gate-1'] })
      await waitFor(() => expect(ids()).toEqual([]))
      await expect(draw.editFeature('field-1')).toBe(false)
    })
  }
}

export const Merge = {
  play: async ({ canvasElement }) => {
    const { map, draw } = await getDraw(canvasElement)
    // Two squares side by side, sharing an edge
    const west = [
      [
        [-2.466, 54.557],
        [-2.464, 54.557],
        [-2.464, 54.559],
        [-2.466, 54.559],
        [-2.466, 54.557]
      ]
    ]
    const east = [
      [
        [-2.464, 54.557],
        [-2.462, 54.557],
        [-2.462, 54.559],
        [-2.464, 54.559],
        [-2.464, 54.557]
      ]
    ]
    draw.addFeature({
      id: 'west',
      geometry: { type: 'Polygon', coordinates: west }
    })
    draw.addFeature({
      id: 'east',
      geometry: { type: 'Polygon', coordinates: east }
    })
    await waitFor(() =>
      expect(drawnIds(map.engineMap)).toEqual(['east', 'west'])
    )

    const merged = once(map, 'draw:merge')
    const feature = draw.merge(['west', 'east'])
    await expect(feature.geometry.type).toBe('Polygon')
    await expect(await merged).toMatchObject({
      originalFeatureIds: ['west', 'east']
    })
    // Merging doesn't change the map: that's up to the caller
    await expect(drawnIds(map.engineMap)).toEqual(['east', 'west'])

    // Squares apart can't be merged
    draw.addFeature({
      id: 'far',
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-2.47, 54.55],
            [-2.469, 54.55],
            [-2.469, 54.551],
            [-2.47, 54.55]
          ]
        ]
      }
    })
    await expect(draw.merge(['west', 'far'])).toBeNull()
  }
}
