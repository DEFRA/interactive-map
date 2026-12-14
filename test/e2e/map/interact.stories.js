// The interact plugin: selecting features and markers, and placing a location marker, with the
// keyboard, the pointer, the Select button and the plugin's methods. The features are three field
// parcels drawn by the datasets plugin around the map's centre.
import createDatasetsPlugin from '../../../plugins/datasets/src/index.js'
import createInteractPlugin from '../../../plugins/interact/src/index.js'
import {
  getMap,
  mountMap,
  once as onceWithoutTimeout,
  nextMoveEnd
} from '../support/mountMap.js'
// Last import: eslint-plugin-storybook's await-interactions rule only checks a file whose last
// import is from storybook/test
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'

const CENTER = [-2.464, 54.558] // The map's centre, from mountMap

const square = (west, south, east, north) => ({
  type: 'Polygon',
  coordinates: [
    [
      [west, south],
      [east, south],
      [east, north],
      [west, north],
      [west, south]
    ]
  ]
})

// North field is centred on the map's centre, East field shares its eastern edge, and Far field is
// further east, touching neither. Each is about 140px by 120px on the map, so a keyboard pan of
// 100px from the centre of one lands in the next.
const FIELDS = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { id: 'north', name: 'North field' },
      geometry: square(-2.467, 54.5565, -2.461, 54.5595)
    },
    {
      type: 'Feature',
      properties: { id: 'east', name: 'East field' },
      geometry: square(-2.461, 54.5565, -2.455, 54.5595)
    },
    {
      type: 'Feature',
      properties: { id: 'far', name: 'Far field' },
      geometry: square(-2.451, 54.5565, -2.445, 54.5595)
    }
  ]
}
// A point inside each field, and one in none of them
const IN_NORTH = CENTER
const IN_EAST = [-2.458, 54.558]
const IN_FAR = [-2.448, 54.558]
const OUTSIDE = [-2.464, 54.562]

const FIELDS_LAYER = {
  layerId: 'fields',
  idProperty: 'id',
  labelProperty: 'name'
}

export default {
  title: 'Plugins/Interact',
  // args are the interact plugin's options
  render: (args) => {
    const interactPlugin = createInteractPlugin(args)
    const datasetsPlugin = createDatasetsPlugin({
      datasets: [
        {
          id: 'fields',
          geojson: FIELDS,
          style: {
            fill: 'rgba(29, 112, 184, 0.1)',
            stroke: '#1d70b8',
            strokeWidth: 2
          }
        }
      ]
    })
    const container = mountMap({ plugins: [datasetsPlugin, interactPlugin] })
    container.interactPlugin = interactPlugin
    return container
  },
  args: {
    interactionModes: ['selectFeature'],
    layers: [FIELDS_LAYER]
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

// The interact plugin. Its methods exist once the map is ready.
const interactPlugin = (canvasElement) =>
  canvasElement.firstElementChild.interactPlugin

// Enables the interact plugin and waits until it handles clicks: they're handled from the task
// after it's enabled, so that a click that enabled it isn't one
const enable = async (map, interact) => {
  const active = once(map, 'interact:active')
  interact.enable()
  await active
  await new Promise((resolve) => setTimeout(resolve, 0))
}

// The map, once the fields are drawn and the interact plugin is enabled and handling clicks
const getEnabledMap = async (canvasElement) => {
  const map = await getMap(canvasElement)
  // A field crossing tiles is found once per tile
  const drawnIds = () =>
    new Set(
      map.engineMap
        .queryRenderedFeatures(undefined, { layers: ['fields'] })
        .map((feature) => feature.properties.id)
    )
  await waitFor(() =>
    expect(drawnIds()).toEqual(new Set(['north', 'east', 'far']))
  )
  await enable(map, interactPlugin(canvasElement))
  return map
}

// Pans the map with an arrow key
const pan = async (map, key) => {
  const moved = nextMoveEnd(map)
  await userEvent.keyboard(`{${key}}`)
  await moved
}

const focusMap = async (canvas) => {
  const viewport = canvas.getByRole('application', {
    name: 'Interactive map application'
  })
  viewport.focus()
  await expect(viewport).toHaveFocus()
  return viewport
}

// Clicks the map at a longitude and latitude, as a mouse would. The click goes to MapLibre's
// canvas, as the layers on top of it let clicks through.
const clickMapAt = async (map, lngLat) => {
  const mapCanvas = map.engineMap.getCanvas()
  const rect = mapCanvas.getBoundingClientRect()
  const point = map.engineMap.project(lngLat)
  await userEvent.pointer({
    keys: '[MouseLeft]',
    target: mapCanvas,
    coords: { clientX: rect.left + point.x, clientY: rect.top + point.y }
  })
}

// Whether a marker is drawn over a longitude and latitude. A new marker is visible before it's
// positioned, in the top left corner of the map, so a click straight away would miss it.
const isMarkerOver = (map, marker, lngLat) => {
  const canvasRect = map.engineMap.getCanvas().getBoundingClientRect()
  const point = map.engineMap.project(lngLat)
  const x = canvasRect.left + point.x
  const { left, right } = marker.getBoundingClientRect()
  return left <= x && x <= right
}

// Clicks the map where a marker is drawn
const clickMarker = async (map, marker) => {
  const rect = marker.getBoundingClientRect()
  await userEvent.pointer({
    keys: '[MouseLeft]',
    target: map.engineMap.getCanvas(),
    coords: {
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2
    }
  })
}

// Clicks the map and resolves with the selection it changes to
const selectByClicking = async (map, lngLat) => {
  const changed = once(map, 'interact:selectionchange')
  await clickMapAt(map, lngLat)
  return changed
}

const selectedIds = (selection) =>
  selection.selectedFeatures.map((feature) => feature.featureId)

// The keyboard-accessible list of what can be selected on the map
const featureList = (canvas) =>
  canvas.getByRole('listbox', { name: 'Map features' })
const option = (canvas, name) =>
  within(featureList(canvas)).getByRole('option', { name })

// Markers are drawn in a layer hidden from assistive technology, so they're found by id
const findMarker = (canvasElement, id) =>
  canvasElement.querySelector(`[id$="-marker-${id}"]`)

const selectButton = (canvas) =>
  canvas.queryByRole('button', { name: 'Select' })

export const SelectFeatureWithPointer = {
  play: async ({ canvasElement, step }) => {
    const map = await getEnabledMap(canvasElement)
    const canvas = within(canvasElement)

    await step('Clicking a field selects it, with its properties', async () => {
      const selection = await selectByClicking(map, IN_NORTH)
      await expect(selection.selectedFeatures).toEqual([
        expect.objectContaining({
          featureId: 'north',
          layerId: 'fields',
          idProperty: 'id',
          properties: expect.objectContaining({ name: 'North field' }),
          geometryType: 'Polygon'
        })
      ])
      await expect(selection.selectedMarkers).toEqual([])
      await waitFor(() =>
        expect(option(canvas, 'North field')).toHaveAttribute(
          'aria-selected',
          'true'
        )
      )
    })

    await step('Clicking another field replaces the selection', async () => {
      const selection = await selectByClicking(map, IN_EAST)
      await expect(selectedIds(selection)).toEqual(['east'])
      await waitFor(() =>
        expect(option(canvas, 'North field')).toHaveAttribute(
          'aria-selected',
          'false'
        )
      )
      await expect(option(canvas, 'East field')).toHaveAttribute(
        'aria-selected',
        'true'
      )
    })

    await step('Clicking the selected field again unselects it', async () => {
      const selection = await selectByClicking(map, IN_EAST)
      await expect(selection.selectedFeatures).toEqual([])
    })
  }
}

export const SelectFeatureWithKeyboard = {
  play: async ({ canvasElement, step }) => {
    const map = await getEnabledMap(canvasElement)
    const canvas = within(canvasElement)

    await step(
      'Enter on the map selects the field under the crosshair',
      async () => {
        await focusMap(canvas)
        const changed = once(map, 'interact:selectionchange')
        await userEvent.keyboard('{Enter}')
        await expect(selectedIds(await changed)).toEqual(['north'])
      }
    )

    await step(
      'Arrow keys pan the map, so Enter selects the field the crosshair is now over',
      async () => {
        await pan(map, 'ArrowRight')
        await expect(map.engineMap.getCenter().lng).toBeGreaterThan(-2.461) // East field's western edge
        const changed = once(map, 'interact:selectionchange')
        await userEvent.keyboard('{Enter}')
        await expect(selectedIds(await changed)).toEqual(['east'])
      }
    )
  }
}

export const SelectFromFeatureList = {
  play: async ({ canvasElement, step }) => {
    const map = await getEnabledMap(canvasElement)
    const canvas = within(canvasElement)

    await step(
      'Tab from the map moves to the field nearest the centre',
      async () => {
        await focusMap(canvas)
        await waitFor(() =>
          expect(
            within(featureList(canvas)).getAllByRole('option')
          ).toHaveLength(3)
        )
        await userEvent.tab()
        await waitFor(() => expect(option(canvas, 'North field')).toHaveFocus())
        // While the list has focus the crosshair isn't used, so there's no Select button
        await expect(selectButton(canvas)).toBeNull()
      }
    )

    await step('Enter selects the focused field', async () => {
      const changed = once(map, 'interact:selectionchange')
      await userEvent.keyboard('{Enter}')
      await expect(selectedIds(await changed)).toEqual(['north'])
      await waitFor(() =>
        expect(option(canvas, 'North field')).toHaveAttribute(
          'aria-selected',
          'true'
        )
      )
    })

    await step(
      'Alt + right arrow moves to the field to the east, and Space selects it',
      async () => {
        await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
        await waitFor(() => expect(option(canvas, 'East field')).toHaveFocus())
        const changed = once(map, 'interact:selectionchange')
        await userEvent.keyboard(' ')
        await expect(selectedIds(await changed)).toEqual(['east'])
      }
    )

    await step(
      'Escape dismisses the keyboard hint, then returns focus to the map',
      async () => {
        await userEvent.keyboard('{Escape}')
        await expect(option(canvas, 'East field')).toHaveFocus()
        await userEvent.keyboard('{Escape}')
        await waitFor(() =>
          expect(
            canvas.getByRole('application', {
              name: /^Interactive map application/
            })
          ).toHaveFocus()
        )
      }
    )
  }
}

export const SelectButton = {
  play: async ({ canvasElement, step }) => {
    const map = await getEnabledMap(canvasElement)
    const canvas = within(canvasElement)

    await step("With a mouse there's no Select button", async () => {
      await expect(selectButton(canvas)).toBeNull()
    })

    await step('Opening the map controls shows it', async () => {
      await userEvent.click(
        canvas.getByRole('button', { name: 'Map controls' })
      )
      await waitFor(() => expect(selectButton(canvas)).toBeVisible())
    })

    await step('Select selects the field under the crosshair', async () => {
      const changed = once(map, 'interact:selectionchange')
      await userEvent.click(selectButton(canvas))
      await expect(selectedIds(await changed)).toEqual(['north'])
    })
  }
}

export const MultiSelect = {
  args: { multiSelect: true },
  play: async ({ canvasElement, step }) => {
    const map = await getEnabledMap(canvasElement)
    const canvas = within(canvasElement)

    await step('Each field clicked is added to the selection', async () => {
      await selectByClicking(map, IN_NORTH)
      const selection = await selectByClicking(map, IN_EAST)
      await expect(selectedIds(selection)).toEqual(['north', 'east'])
      await expect(selection.contiguous).toBe(true)
      await expect(featureList(canvas)).toHaveAttribute(
        'aria-multiselectable',
        'true'
      )
    })

    await step(
      'Adding a field that touches neither makes the selection not contiguous',
      async () => {
        const selection = await selectByClicking(map, IN_FAR)
        await expect(selectedIds(selection)).toEqual(['north', 'east', 'far'])
        await expect(selection.contiguous).toBe(false)
      }
    )

    await step('Clicking a selected field takes it out', async () => {
      const selection = await selectByClicking(map, IN_NORTH)
      await expect(selectedIds(selection)).toEqual(['east', 'far'])
    })
  }
}

export const ContiguousSelection = {
  args: { multiSelect: true, contiguous: true },
  play: async ({ canvasElement, step }) => {
    const map = await getEnabledMap(canvasElement)

    await step('Fields that touch are added to the selection', async () => {
      await selectByClicking(map, IN_NORTH)
      const selection = await selectByClicking(map, IN_EAST)
      await expect(selectedIds(selection)).toEqual(['north', 'east'])
      await expect(selection.contiguous).toBe(true)
    })

    await step(
      'A field that touches none of them starts a new selection',
      async () => {
        const selection = await selectByClicking(map, IN_FAR)
        await expect(selectedIds(selection)).toEqual(['far'])
      }
    )
  }
}

export const DeselectOnClickOutside = {
  args: { deselectOnClickOutside: true },
  play: async ({ canvasElement }) => {
    const map = await getEnabledMap(canvasElement)

    await selectByClicking(map, IN_NORTH)
    const selection = await selectByClicking(map, OUTSIDE)
    await expect(selection.selectedFeatures).toEqual([])
  }
}

export const ClickOutsideKeepsSelection = {
  play: async ({ canvasElement }) => {
    const map = await getEnabledMap(canvasElement)
    const onChange = fn()

    await selectByClicking(map, IN_NORTH)
    map.on('interact:selectionchange', onChange)
    await clickMapAt(map, OUTSIDE)
    // A click on a field afterwards is the next change: the click outside made none
    await selectByClicking(map, IN_EAST)
    await expect(onChange).toHaveBeenCalledOnce()
    await expect(selectedIds(onChange.mock.calls[0][0])).toEqual(['east'])
    map.off('interact:selectionchange', onChange)
  }
}

export const PlaceMarker = {
  args: { interactionModes: ['selectFeature', 'placeMarker'] },
  play: async ({ canvasElement, step }) => {
    const map = await getEnabledMap(canvasElement)
    const interact = interactPlugin(canvasElement)
    const canvas = within(canvasElement)

    await step(
      'Enter outside any field places the location marker at the crosshair',
      async () => {
        await focusMap(canvas)
        await pan(map, 'ArrowUp')
        await expect(map.engineMap.getCenter().lat).toBeGreaterThan(54.5595) // The fields' northern edge
        const placed = once(map, 'interact:markerchange')
        await userEvent.keyboard('{Enter}')
        const coords = (await placed).coords
        await expect(coords[0]).toBeCloseTo(map.engineMap.getCenter().lng, 4)
        await expect(coords[1]).toBeCloseTo(map.engineMap.getCenter().lat, 4)
        await waitFor(() =>
          expect(findMarker(canvasElement, 'location')).toBeVisible()
        )
      }
    )

    await step('Clicking somewhere else moves it there', async () => {
      const placed = once(map, 'interact:markerchange')
      await clickMapAt(map, OUTSIDE)
      const coords = (await placed).coords
      await expect(coords[0]).toBeCloseTo(OUTSIDE[0], 3)
      await expect(coords[1]).toBeCloseTo(OUTSIDE[1], 3)
    })

    await step('Selecting a field removes the marker', async () => {
      await selectByClicking(map, IN_NORTH)
      await waitFor(() =>
        expect(findMarker(canvasElement, 'location')).toBeNull()
      )
    })

    await step('clear() removes the selection and the marker', async () => {
      await clickMapAt(map, OUTSIDE)
      await waitFor(() =>
        expect(findMarker(canvasElement, 'location')).toBeVisible()
      )
      interact.clear()
      await waitFor(() =>
        expect(findMarker(canvasElement, 'location')).toBeNull()
      )
    })
  }
}

export const SelectMarker = {
  args: { interactionModes: ['selectMarker'] },
  play: async ({ canvasElement, step }) => {
    const map = await getEnabledMap(canvasElement)
    const interact = interactPlugin(canvasElement)
    const canvas = within(canvasElement)
    map.addMarker('farmhouse', IN_EAST, { label: 'Farmhouse' })
    await waitFor(() =>
      expect(findMarker(canvasElement, 'farmhouse')).toBeVisible()
    )
    const marker = () => findMarker(canvasElement, 'farmhouse')
    await waitFor(() => expect(isMarkerOver(map, marker(), IN_EAST)).toBe(true))

    await step('Clicking a marker selects it', async () => {
      const changed = once(map, 'interact:selectionchange')
      await clickMarker(map, marker())
      await expect(await changed).toMatchObject({
        selectedMarkers: ['farmhouse'],
        selectedFeatures: []
      })
      await waitFor(() => expect(marker()).toHaveClass('im-c-marker--selected'))
      await expect(option(canvas, 'Farmhouse')).toHaveAttribute(
        'aria-selected',
        'true'
      )
    })

    await step('Clicking it again unselects it', async () => {
      const changed = once(map, 'interact:selectionchange')
      await clickMarker(map, marker())
      await expect((await changed).selectedMarkers).toEqual([])
      await waitFor(() =>
        expect(marker()).not.toHaveClass('im-c-marker--selected')
      )
    })

    await step(
      "With only markers to select, fields aren't selected",
      async () => {
        const onChange = fn()
        map.on('interact:selectionchange', onChange)
        await clickMapAt(map, IN_NORTH)
        // selectMarker() makes the next change, so a change from the click would come first
        const changed = once(map, 'interact:selectionchange')
        interact.selectMarker('farmhouse')
        await changed
        await expect(onChange).toHaveBeenCalledOnce()
        await expect(onChange.mock.calls[0][0].selectedMarkers).toEqual([
          'farmhouse'
        ])
        map.off('interact:selectionchange', onChange)
      }
    )

    await step('unselectMarker() unselects it', async () => {
      const changed = once(map, 'interact:selectionchange')
      interact.unselectMarker('farmhouse')
      await expect((await changed).selectedMarkers).toEqual([])
      await waitFor(() =>
        expect(marker()).not.toHaveClass('im-c-marker--selected')
      )
    })
  }
}

export const SelectFeatureMethods = {
  play: async ({ canvasElement, step }) => {
    const map = await getEnabledMap(canvasElement)
    const interact = interactPlugin(canvasElement)
    const canvas = within(canvasElement)

    await step('selectFeature() selects a field', async () => {
      const changed = once(map, 'interact:selectionchange')
      interact.selectFeature({
        featureId: 'east',
        layerId: 'fields',
        idProperty: 'id'
      })
      await expect(await changed).toMatchObject({
        selectedFeatures: [{ featureId: 'east', layerId: 'fields' }]
      })
      await waitFor(() =>
        expect(option(canvas, 'East field')).toHaveAttribute(
          'aria-selected',
          'true'
        )
      )
    })

    await step(
      'Without multiSelect, selecting another replaces it',
      async () => {
        const changed = once(map, 'interact:selectionchange')
        interact.selectFeature({
          featureId: 'far',
          layerId: 'fields',
          idProperty: 'id'
        })
        await expect(selectedIds(await changed)).toEqual(['far'])
      }
    )

    await step('unselectFeature() unselects it', async () => {
      const changed = once(map, 'interact:selectionchange')
      interact.unselectFeature({
        featureId: 'far',
        layerId: 'fields',
        idProperty: 'id'
      })
      await expect((await changed).selectedFeatures).toEqual([])
      await waitFor(() =>
        expect(option(canvas, 'Far field')).toHaveAttribute(
          'aria-selected',
          'false'
        )
      )
    })
  }
}

export const EnableWithOptions = {
  play: async ({ canvasElement }) => {
    const map = await getEnabledMap(canvasElement)
    const interact = interactPlugin(canvasElement)

    // Options given to enable() override the plugin's own
    interact.enable({ multiSelect: true })
    await selectByClicking(map, IN_NORTH)
    const selection = await selectByClicking(map, IN_FAR)
    await expect(selectedIds(selection)).toEqual(['north', 'far'])
  }
}

export const Disable = {
  play: async ({ canvasElement, step }) => {
    const map = await getEnabledMap(canvasElement)
    const interact = interactPlugin(canvasElement)
    const canvas = within(canvasElement)
    await selectByClicking(map, IN_NORTH)

    await step('disable() clears the selection', async () => {
      const changed = once(map, 'interact:selectionchange')
      interact.disable()
      await expect((await changed).selectedFeatures).toEqual([])
    })

    await step('Clicks and Enter no longer select anything', async () => {
      const onChange = fn()
      map.on('interact:selectionchange', onChange)
      await clickMapAt(map, IN_EAST)
      await focusMap(canvas)
      await userEvent.keyboard('{Enter}')
      // Long enough for a change to have been made
      await new Promise((resolve) => setTimeout(resolve, 500))
      await expect(onChange).not.toHaveBeenCalled()
      map.off('interact:selectionchange', onChange)
    })

    await step('enable() turns selection back on', async () => {
      await enable(map, interact)
      const selection = await selectByClicking(map, IN_EAST)
      await expect(selectedIds(selection)).toEqual(['east'])
    })
  }
}
