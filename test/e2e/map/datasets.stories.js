// The datasets plugin: GeoJSON datasets drawn on the map, the Layers panel for turning them on and
// off, and the methods a service calls on the plugin to change them. The fields are canned GeoJSON in
// test/e2e/fixtures/fields.json, a few hundred metres around the map's centre.
import createDatasetsPlugin from '../../../plugins/datasets/src/index.js'
import { getMap, mountMap, once } from '../support/mountMap.js'
// Last import: eslint-plugin-storybook's await-interactions rule only checks a file whose last
// import is from storybook/test
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'

const FIELDS_URL = `${globalThis.location.origin}/e2e-fixtures/fields.json`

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

const field = (fieldId, use, geometry) => ({
  type: 'Feature',
  properties: { fieldId, use },
  geometry
})

// The same fields as the fixture, for datasets given their GeoJSON inline
const FIELDS = {
  type: 'FeatureCollection',
  features: [
    field('F1', 'arable', square(-2.47, 54.556, -2.466, 54.558)),
    field('F2', 'grassland', square(-2.462, 54.558, -2.458, 54.56)),
    field('F3', 'grassland', square(-2.466, 54.56, -2.462, 54.562))
  ]
}

const fieldsDataset = {
  id: 'fields',
  label: 'Fields',
  geojson: FIELDS,
  idProperty: 'fieldId',
  showInMenu: true,
  style: { stroke: '#d4351c', strokeWidth: 2, fill: 'rgba(212, 53, 28, 0.1)' }
}

export default {
  title: 'Plugins/Datasets',
  // args are the datasets plugin's options
  render: (args) => {
    const datasetsPlugin = createDatasetsPlugin(args)
    const container = mountMap({ plugins: [datasetsPlugin] })
    container.datasetsPlugin = datasetsPlugin
    // Listened for as soon as the map exists, so it can't be missed
    container.datasetsReady = container.mapCreated.then((map) =>
      once(map, 'datasets:ready')
    )
    return container
  },
  args: { datasets: [fieldsDataset] }
}

// The map, once the datasets plugin has added its datasets and its methods can be called
const getReadyMap = async (canvasElement) => {
  const map = await getMap(canvasElement)
  await canvasElement.firstElementChild.datasetsReady
  return map
}

const pluginOf = (canvasElement) =>
  canvasElement.firstElementChild.datasetsPlugin

// The MapLibre layers the plugin added for a dataset or sublayer: its own, and its stroke layer
const layersOf = (engineMap, id) =>
  engineMap
    .getStyle()
    .layers.filter((layer) => layer.id === id || layer.id.startsWith(`${id}-`))

const layerVisibility = (engineMap, id) =>
  layersOf(engineMap, id).map((layer) => layer.layout?.visibility ?? 'visible')

// The fields drawn on screen in a dataset's layers. A field crossing tiles is found once per tile.
const renderedFields = (engineMap, id) => {
  const layers = layersOf(engineMap, id).map((layer) => layer.id)
  if (!layers.length) {
    return []
  }
  return [
    ...new Set(
      engineMap
        .queryRenderedFeatures({ layers })
        .map((feature) => feature.properties.fieldId)
    )
  ].sort()
}

const layersButton = (canvas) =>
  canvas.queryByRole('button', { name: 'Layers' })
const layersPanel = (canvas) => canvas.queryByRole('dialog', { name: 'Layers' })

const openLayersPanel = async (canvas) => {
  await userEvent.click(layersButton(canvas))
  await waitFor(() =>
    expect(layersButton(canvas)).toHaveAttribute('aria-expanded', 'true')
  )
  return canvas.findByRole('dialog', { name: 'Layers' })
}

export const LayersPanel = {
  play: async ({ canvasElement, step }) => {
    const map = await getReadyMap(canvasElement)
    const canvas = within(canvasElement)

    await step('The dataset is drawn on the map', async () => {
      await waitFor(() =>
        expect(renderedFields(map.engineMap, 'fields')).toEqual([
          'F1',
          'F2',
          'F3'
        ])
      )
    })

    await step('Layers opens the Layers panel', async () => {
      await expect(layersButton(canvas)).toHaveAttribute(
        'aria-expanded',
        'false'
      )
      await expect(await openLayersPanel(canvas)).toBeVisible()
    })
    const checkbox = () =>
      within(layersPanel(canvas)).getByRole('checkbox', { name: 'Fields' })

    await step('Unticking the dataset hides it', async () => {
      await expect(checkbox()).toBeChecked()
      await userEvent.click(checkbox())
      await waitFor(() => expect(checkbox()).not.toBeChecked())
      await waitFor(() =>
        expect(layerVisibility(map.engineMap, 'fields')).not.toContain(
          'visible'
        )
      )
      await waitFor(() =>
        expect(renderedFields(map.engineMap, 'fields')).toEqual([])
      )
    })

    await step('Ticking it shows it again', async () => {
      await userEvent.click(checkbox())
      await waitFor(() => expect(checkbox()).toBeChecked())
      await waitFor(() =>
        expect(layerVisibility(map.engineMap, 'fields')).not.toContain('none')
      )
      await waitFor(() =>
        expect(renderedFields(map.engineMap, 'fields')).toEqual([
          'F1',
          'F2',
          'F3'
        ])
      )
    })

    await step(
      'Closing the panel returns focus to the Layers button',
      async () => {
        await userEvent.click(
          within(layersPanel(canvas)).getByRole('button', {
            name: 'Close Layers'
          })
        )
        await waitFor(() => expect(layersPanel(canvas)).toBeNull())
        await expect(layersButton(canvas)).toHaveAttribute(
          'aria-expanded',
          'false'
        )
        await waitFor(() => expect(layersButton(canvas)).toHaveFocus())
      }
    )
  }
}

export const Sublayers = {
  args: {
    datasets: [
      {
        ...fieldsDataset,
        sublayers: [
          {
            id: 'arable',
            label: 'Arable',
            filter: ['==', ['get', 'use'], 'arable'],
            style: { stroke: '#00703c' }
          },
          {
            id: 'grassland',
            label: 'Grassland',
            filter: ['==', ['get', 'use'], 'grassland'],
            style: { stroke: '#1d70b8' }
          }
        ]
      }
    ]
  },
  play: async ({ canvasElement, step }) => {
    const map = await getReadyMap(canvasElement)
    const canvas = within(canvasElement)

    await step(
      'Each sublayer draws the fields its filter matches',
      async () => {
        await waitFor(() =>
          expect(renderedFields(map.engineMap, 'fields-arable')).toEqual(['F1'])
        )
        await waitFor(() =>
          expect(renderedFields(map.engineMap, 'fields-grassland')).toEqual([
            'F2',
            'F3'
          ])
        )
      }
    )

    await step(
      "The Layers panel groups the sublayers under the dataset's label",
      async () => {
        const group = within(await openLayersPanel(canvas)).getByRole('group', {
          name: 'Fields'
        })
        await expect(
          within(group)
            .getAllByRole('checkbox')
            .map((checkbox) => checkbox.labels[0].textContent)
        ).toEqual(['Arable', 'Grassland'])
      }
    )

    await step('Unticking a sublayer hides only its fields', async () => {
      const grassland = within(layersPanel(canvas)).getByRole('checkbox', {
        name: 'Grassland'
      })
      await userEvent.click(grassland)
      await waitFor(() => expect(grassland).not.toBeChecked())
      await waitFor(() =>
        expect(renderedFields(map.engineMap, 'fields-grassland')).toEqual([])
      )
      await expect(renderedFields(map.engineMap, 'fields-arable')).toEqual([
        'F1'
      ])
      await expect(
        within(layersPanel(canvas)).getByRole('checkbox', { name: 'Arable' })
      ).toBeChecked()
    })
  }
}

export const GroupedDatasets = {
  args: {
    datasets: [
      { ...fieldsDataset, groupLabel: 'Land' },
      {
        id: 'hedges',
        label: 'Hedges',
        geojson: FIELDS,
        showInMenu: true,
        groupLabel: 'Land',
        style: { stroke: '#00703c' }
      },
      {
        id: 'boundary',
        label: 'Farm boundary',
        geojson: FIELDS,
        showInMenu: true,
        style: { stroke: '#0b0c0c' }
      }
    ]
  },
  play: async ({ canvasElement }) => {
    await getReadyMap(canvasElement)
    const canvas = within(canvasElement)
    const panel = within(await openLayersPanel(canvas))

    // Datasets with the same groupLabel share a group, and the others stand on their own
    const group = panel.getByRole('group', { name: 'Land' })
    await expect(
      within(group).getByRole('checkbox', { name: 'Fields' })
    ).toBeChecked()
    await expect(
      within(group).getByRole('checkbox', { name: 'Hedges' })
    ).toBeChecked()
    await expect(group).not.toContainElement(
      panel.getByRole('checkbox', { name: 'Farm boundary' })
    )
  }
}

export const NotInTheMenu = {
  args: { datasets: [{ ...fieldsDataset, showInMenu: false }] },
  play: async ({ canvasElement }) => {
    const map = await getReadyMap(canvasElement)
    const canvas = within(canvasElement)

    // The dataset is drawn, but with nothing to list there's no Layers button
    await waitFor(() =>
      expect(renderedFields(map.engineMap, 'fields')).toEqual([
        'F1',
        'F2',
        'F3'
      ])
    )
    await expect(layersButton(canvas)).toBeNull()
  }
}

export const WithoutAMenu = {
  args: { datasets: [fieldsDataset], hasMenu: false },
  play: async ({ canvasElement }) => {
    const map = await getReadyMap(canvasElement)
    const canvas = within(canvasElement)

    // hasMenu: false leaves the Layers button out, for a service with its own controls
    await waitFor(() =>
      expect(renderedFields(map.engineMap, 'fields')).toEqual([
        'F1',
        'F2',
        'F3'
      ])
    )
    await expect(layersButton(canvas)).toBeNull()
  }
}

export const HiddenAtFirst = {
  args: { datasets: [{ ...fieldsDataset, visible: false }] },
  play: async ({ canvasElement }) => {
    const map = await getReadyMap(canvasElement)
    const canvas = within(canvasElement)

    await expect(layerVisibility(map.engineMap, 'fields')).not.toContain(
      'visible'
    )
    await expect(renderedFields(map.engineMap, 'fields')).toEqual([])

    const checkbox = within(await openLayersPanel(canvas)).getByRole(
      'checkbox',
      { name: 'Fields' }
    )
    await expect(checkbox).not.toBeChecked()
    await userEvent.click(checkbox)
    await waitFor(() =>
      expect(renderedFields(map.engineMap, 'fields')).toEqual([
        'F1',
        'F2',
        'F3'
      ])
    )
  }
}

export const MinimumZoom = {
  args: { datasets: [{ ...fieldsDataset, minZoom: 15 }] },
  play: async ({ canvasElement }) => {
    const map = await getReadyMap(canvasElement)

    // The map starts at zoom 14, below the dataset's minimum
    await expect(renderedFields(map.engineMap, 'fields')).toEqual([])

    map.engineMap.jumpTo({ zoom: 15.5 })
    await waitFor(() =>
      expect(renderedFields(map.engineMap, 'fields')).toEqual([
        'F1',
        'F2',
        'F3'
      ])
    )
  }
}

export const GeoJSONFromAUrl = {
  args: { datasets: [{ ...fieldsDataset, geojson: FIELDS_URL }] },
  play: async ({ canvasElement }) => {
    const map = await getReadyMap(canvasElement)
    await waitFor(() =>
      expect(renderedFields(map.engineMap, 'fields')).toEqual([
        'F1',
        'F2',
        'F3'
      ])
    )
  }
}

export const DynamicGeoJSON = {
  args: {
    datasets: [
      {
        id: 'fields',
        label: 'Fields',
        dynamicGeoJSON: {
          url: FIELDS_URL,
          idProperty: 'fieldId',
          // A real API would filter by the bbox. The fixture ignores it.
          transformRequest: fn(
            (url, { bbox }) => `${url}?bbox=${bbox.join(',')}`
          )
        },
        style: { stroke: '#d4351c', fill: 'transparent' }
      }
    ]
  },
  play: async ({ args, canvasElement, step }) => {
    const map = await getReadyMap(canvasElement)
    const transformRequest = args.datasets[0].dynamicGeoJSON.transformRequest

    await step(
      'The fields in view are fetched, with the viewport passed to transformRequest',
      async () => {
        await waitFor(() =>
          expect(renderedFields(map.engineMap, 'fields')).toEqual([
            'F1',
            'F2',
            'F3'
          ])
        )
        await expect(transformRequest).toHaveBeenCalledWith(
          FIELDS_URL,
          expect.objectContaining({ zoom: 14 })
        )
        const bbox = transformRequest.mock.calls[0][1].bbox
        const center = map.engineMap.getCenter()
        // [west, south, east, north] around the map's centre
        await expect(bbox[0]).toBeLessThan(center.lng)
        await expect(bbox[1]).toBeLessThan(center.lat)
        await expect(bbox[2]).toBeGreaterThan(center.lng)
        await expect(bbox[3]).toBeGreaterThan(center.lat)
      }
    )

    await step('refreshDataset fetches them again', async () => {
      const calls = transformRequest.mock.calls.length
      pluginOf(canvasElement).refreshDataset('fields')
      await waitFor(() =>
        expect(transformRequest).toHaveBeenCalledTimes(calls + 1)
      )
      await waitFor(() =>
        expect(renderedFields(map.engineMap, 'fields')).toEqual([
          'F1',
          'F2',
          'F3'
        ])
      )
    })
  }
}

export const AddAndRemoveDatasets = {
  // Starts with a dataset, as datasets:ready isn't reliably emitted when there are none: the
  // MapLibre adapter adds no layers, then waits for an idle event the already idle map may not fire
  args: {
    datasets: [
      {
        ...fieldsDataset,
        id: 'boundary',
        label: 'Farm boundary',
        showInMenu: false
      }
    ]
  },
  play: async ({ canvasElement, step }) => {
    const map = await getReadyMap(canvasElement)
    const canvas = within(canvasElement)
    const datasets = pluginOf(canvasElement)

    await step(
      "With no dataset in the menu there's no Layers button",
      async () => {
        await expect(layersButton(canvas)).toBeNull()
      }
    )

    await step(
      'addDataset draws the dataset and lists it in the Layers panel',
      async () => {
        datasets.addDataset(fieldsDataset)
        await waitFor(() =>
          expect(renderedFields(map.engineMap, 'fields')).toEqual([
            'F1',
            'F2',
            'F3'
          ])
        )
        await waitFor(() => expect(layersButton(canvas)).toBeVisible())
        const panel = await openLayersPanel(canvas)
        await expect(
          within(panel).getByRole('checkbox', { name: 'Fields' })
        ).toBeChecked()
      }
    )

    await step(
      'removeDataset takes it off the map, and the emptied panel closes',
      async () => {
        datasets.removeDataset('fields')
        await waitFor(() =>
          expect(layersOf(map.engineMap, 'fields')).toEqual([])
        )
        await expect(map.engineMap.getSource('geojson-fields')).toBeUndefined()
        await expect(renderedFields(map.engineMap, 'boundary')).toEqual([
          'F1',
          'F2',
          'F3'
        ])
        await waitFor(() => expect(layersPanel(canvas)).toBeNull())
        await waitFor(() => expect(layersButton(canvas)).toBeNull())
      }
    )
  }
}

export const DatasetVisibility = {
  args: {
    datasets: [
      fieldsDataset,
      {
        id: 'hedges',
        label: 'Hedges',
        geojson: FIELDS,
        showInMenu: true,
        style: { stroke: '#00703c' }
      }
    ]
  },
  play: async ({ canvasElement, step }) => {
    const map = await getReadyMap(canvasElement)
    const canvas = within(canvasElement)
    const datasets = pluginOf(canvasElement)
    const panel = within(await openLayersPanel(canvas))
    const fieldsCheckbox = panel.getByRole('checkbox', { name: 'Fields' })
    const hedgesCheckbox = panel.getByRole('checkbox', { name: 'Hedges' })

    await step(
      'Hiding one dataset unticks it in the Layers panel',
      async () => {
        datasets.setDatasetVisibility(false, { datasetId: 'fields' })
        await waitFor(() => expect(fieldsCheckbox).not.toBeChecked())
        await waitFor(() =>
          expect(renderedFields(map.engineMap, 'fields')).toEqual([])
        )
        await expect(hedgesCheckbox).toBeChecked()
        await expect(renderedFields(map.engineMap, 'hedges')).toEqual([
          'F1',
          'F2',
          'F3'
        ])
      }
    )

    await step('Without a scope it hides every dataset', async () => {
      datasets.setDatasetVisibility(false)
      await waitFor(() =>
        expect(renderedFields(map.engineMap, 'hedges')).toEqual([])
      )
      await expect(renderedFields(map.engineMap, 'fields')).toEqual([])
    })

    await step('and shows them again', async () => {
      datasets.setDatasetVisibility(true)
      await waitFor(() =>
        expect(renderedFields(map.engineMap, 'hedges')).toEqual([
          'F1',
          'F2',
          'F3'
        ])
      )
      // Fields was hidden on its own, so it stays hidden
      await expect(fieldsCheckbox).not.toBeChecked()
      await expect(renderedFields(map.engineMap, 'fields')).toEqual([])
    })
  }
}

export const FeatureVisibility = {
  play: async ({ canvasElement }) => {
    const map = await getReadyMap(canvasElement)
    const datasets = pluginOf(canvasElement)
    await waitFor(() =>
      expect(renderedFields(map.engineMap, 'fields')).toEqual([
        'F1',
        'F2',
        'F3'
      ])
    )

    // Features are matched by the dataset's idProperty
    datasets.setFeatureVisibility(false, ['F2', 'F3'], { datasetId: 'fields' })
    await waitFor(() =>
      expect(renderedFields(map.engineMap, 'fields')).toEqual(['F1'])
    )

    datasets.setFeatureVisibility(true, ['F3'], { datasetId: 'fields' })
    await waitFor(() =>
      expect(renderedFields(map.engineMap, 'fields')).toEqual(['F1', 'F3'])
    )
  }
}

export const ReplaceData = {
  play: async ({ canvasElement }) => {
    const map = await getReadyMap(canvasElement)
    const datasets = pluginOf(canvasElement)
    await waitFor(() =>
      expect(renderedFields(map.engineMap, 'fields')).toEqual([
        'F1',
        'F2',
        'F3'
      ])
    )

    datasets.setData(
      {
        type: 'FeatureCollection',
        features: [field('F4', 'arable', square(-2.468, 54.557, -2.46, 54.559))]
      },
      { datasetId: 'fields' }
    )
    await waitFor(() =>
      expect(renderedFields(map.engineMap, 'fields')).toEqual(['F4'])
    )
  }
}

export const StyleAndOpacity = {
  play: async ({ canvasElement, step }) => {
    const map = await getReadyMap(canvasElement)
    const datasets = pluginOf(canvasElement)
    const scope = { datasetId: 'fields' }
    const paint = (layerId, property) =>
      map.engineMap.getPaintProperty(layerId, property)

    await step("setStyle changes only the properties it's given", async () => {
      datasets.setStyle({ stroke: '#1d70b8', strokeWidth: 4 }, scope)
      await waitFor(() =>
        expect(datasets.getStyle(scope)).toMatchObject({
          stroke: '#1d70b8',
          strokeWidth: 4,
          fill: fieldsDataset.style.fill
        })
      )
      await waitFor(() =>
        expect(paint('fields-stroke', 'line-color')).toBe('#1d70b8')
      )
      await expect(paint('fields-stroke', 'line-width')).toBe(4)
      await waitFor(() =>
        expect(renderedFields(map.engineMap, 'fields')).toEqual([
          'F1',
          'F2',
          'F3'
        ])
      )
    })

    await step("setOpacity changes the dataset's opacity", async () => {
      datasets.setOpacity(0.5, scope)
      await waitFor(() => expect(datasets.getOpacity(scope)).toBe(0.5))
      await waitFor(() =>
        expect(paint('fields-stroke', 'line-opacity')).toBe(0.5)
      )
      await expect(paint('fields', 'fill-opacity')).toBe(0.5)
    })

    await step(
      'With opacityMode multiply, the global opacity scales it',
      async () => {
        datasets.setGlobals({ opacityMode: 'multiply' })
        datasets.setOpacity(0.5)
        await waitFor(() => expect(datasets.getOpacity()).toBe(0.5))
        await waitFor(() =>
          expect(paint('fields-stroke', 'line-opacity')).toBe(0.25)
        )
      }
    )
  }
}
