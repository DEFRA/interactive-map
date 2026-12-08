// The datasets plugin: a GeoJSON dataset drawn on the map and listed in the Layers panel
import createDatasetsPlugin from '../../plugins/datasets/src/index.js'
import { getMap, mountMap } from './support/mountMap.js'
// Last import: eslint-plugin-storybook's await-interactions rule only checks a file whose last
// import is from storybook/test
import { expect, userEvent, waitFor, within } from 'storybook/test'

const testArea = {
  type: 'FeatureCollection',
  features: [{
    type: 'Feature',
    properties: { name: 'Test area' },
    geometry: {
      type: 'Polygon',
      coordinates: [[[-1.52, 52.99], [-1.48, 52.99], [-1.48, 53.01], [-1.52, 53.01], [-1.52, 52.99]]] // NOSONAR - fixed test coordinates
    }
  }]
}

export default {
  title: 'Plugins/Datasets',
  render: ({ datasets }) => mountMap({ plugins: [createDatasetsPlugin({ datasets })] }),
  args: {
    datasets: [{
      id: 'test-area',
      label: 'Test area',
      geojson: testArea,
      showInMenu: true,
      style: { stroke: '#d4351c', strokeWidth: 2, fill: 'transparent' }
    }]
  }
}

// The visibility of the MapLibre layers the plugin added for the dataset
const datasetLayerVisibility = (engineMap) => engineMap.getStyle().layers
  .filter(layer => layer.id.includes('test-area'))
  .map(layer => layer.layout?.visibility ?? 'visible')

export const LayersPanel = {
  play: async ({ canvasElement, step }) => {
    const map = await getMap(canvasElement)
    const canvas = within(canvasElement)
    const layersButton = canvas.getByRole('button', { name: 'Layers' })

    await step('The dataset is drawn on the map', async () => {
      await waitFor(() => expect(datasetLayerVisibility(map.engineMap)).not.toHaveLength(0))
      await expect(datasetLayerVisibility(map.engineMap)).not.toContain('none')
    })

    await step('Layers opens the Layers panel', async () => {
      await userEvent.click(layersButton)
      await waitFor(() => expect(layersButton).toHaveAttribute('aria-expanded', 'true'))
      await expect(await canvas.findByRole('dialog', { name: 'Layers' })).toBeVisible()
    })
    const panel = canvas.getByRole('dialog', { name: 'Layers' })
    const checkbox = () => within(panel).getByRole('checkbox', { name: 'Test area' })

    await step('Unticking the dataset hides it', async () => {
      await expect(checkbox()).toBeChecked()
      await userEvent.click(checkbox())
      await waitFor(() => expect(checkbox()).not.toBeChecked())
      await waitFor(() => expect(datasetLayerVisibility(map.engineMap)).not.toContain('visible'))
    })

    await step('Ticking it shows it again', async () => {
      await userEvent.click(checkbox())
      await waitFor(() => expect(checkbox()).toBeChecked())
      await waitFor(() => expect(datasetLayerVisibility(map.engineMap)).not.toContain('none'))
    })

    await step('Closing the panel returns focus to the Layers button', async () => {
      await userEvent.click(within(panel).getByRole('button', { name: 'Close Layers' }))
      await waitFor(() => expect(canvas.queryByRole('dialog', { name: 'Layers' })).not.toBeInTheDocument())
      await expect(layersButton).toHaveAttribute('aria-expanded', 'false')
      await waitFor(() => expect(layersButton).toHaveFocus())
    })
  }
}
