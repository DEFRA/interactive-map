// The public API a service calls on the map instance: panels, buttons and markers
import { getMap, mountMap } from './support/mountMap.js'
// Last import: eslint-plugin-storybook's await-interactions rule only checks a file whose last
// import is from storybook/test
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'

export default {
  title: 'API',
  render: (args) => mountMap(args)
}

const LEFT_TOP = { slot: 'left-top', dismissible: true }
const TOP_RIGHT = { slot: 'top-right', showLabel: true }

export const AddPanel = {
  play: async ({ canvasElement, step }) => {
    const map = await getMap(canvasElement)
    const canvas = within(canvasElement)

    await step('addPanel shows the panel and moves focus to it', async () => {
      map.addPanel('info', {
        label: 'About this area',
        html: '<p>Fields around the farm</p>',
        mobile: LEFT_TOP,
        tablet: LEFT_TOP,
        desktop: LEFT_TOP
      })
      const panel = await canvas.findByRole('dialog', {
        name: 'About this area'
      })
      await expect(panel).toHaveTextContent('Fields around the farm')
      await waitFor(() =>
        expect(panel).toContainElement(document.activeElement)
      )
    })

    await step('The close button hides it', async () => {
      await userEvent.click(
        canvas.getByRole('button', { name: 'Close About this area' })
      )
      await waitFor(() =>
        expect(
          canvas.queryByRole('dialog', { name: 'About this area' })
        ).not.toBeInTheDocument()
      )
    })

    await step('showPanel shows it again', async () => {
      map.showPanel('info')
      await expect(
        await canvas.findByRole('dialog', { name: 'About this area' })
      ).toBeVisible()
    })

    await step('removePanel removes it', async () => {
      map.removePanel('info')
      await waitFor(() =>
        expect(
          canvas.queryByRole('dialog', { name: 'About this area' })
        ).not.toBeInTheDocument()
      )
    })
  }
}

export const AddButton = {
  args: { onFindFields: fn() },
  play: async ({ args, canvasElement, step }) => {
    const map = await getMap(canvasElement)
    const canvas = within(canvasElement)

    map.addButton('findFields', {
      label: 'Find fields',
      // A button given isPressed is a toggle, with aria-pressed
      isPressed: false,
      onClick: args.onFindFields,
      mobile: TOP_RIGHT,
      tablet: TOP_RIGHT,
      desktop: TOP_RIGHT
    })
    const button = await canvas.findByRole('button', { name: 'Find fields' })

    await step('Clicking it calls onClick', async () => {
      await userEvent.click(button)
      await expect(args.onFindFields).toHaveBeenCalledOnce()
    })

    await step('toggleButtonState sets aria-pressed', async () => {
      map.toggleButtonState('findFields', 'pressed', true)
      await waitFor(() =>
        expect(button).toHaveAttribute('aria-pressed', 'true')
      )
      map.toggleButtonState('findFields', 'pressed', false)
      await waitFor(() =>
        expect(button).toHaveAttribute('aria-pressed', 'false')
      )
    })

    await step('toggleButtonState disables it', async () => {
      map.toggleButtonState('findFields', 'disabled', true)
      await waitFor(() =>
        expect(button).toHaveAttribute('aria-disabled', 'true')
      )
      await userEvent.click(button)
      await expect(args.onFindFields).toHaveBeenCalledOnce()
    })
  }
}

// Markers are drawn in a layer hidden from assistive technology, so they're found by id, not role
const findMarker = (canvasElement, id) =>
  canvasElement.querySelector(`[id$="-marker-${id}"]`)

export const Markers = {
  play: async ({ canvasElement, step }) => {
    const map = await getMap(canvasElement)

    await step('addMarker shows a text marker', async () => {
      // symbol: null makes it a label with no symbol
      map.addMarker('farmhouse', [-1.5, 53], {
        label: 'Farmhouse',
        symbol: null
      }) // NOSONAR - fixed test coordinates
      await waitFor(() =>
        expect(findMarker(canvasElement, 'farmhouse')).toBeVisible()
      )
      await expect(findMarker(canvasElement, 'farmhouse')).toHaveTextContent(
        'Farmhouse'
      )
    })

    await step('updateMarker changes its label', async () => {
      map.updateMarker('farmhouse', { label: 'Barn' })
      await waitFor(() =>
        expect(findMarker(canvasElement, 'farmhouse')).toHaveTextContent('Barn')
      )
    })

    await step('removeMarker removes it', async () => {
      map.removeMarker('farmhouse')
      await waitFor(() =>
        expect(findMarker(canvasElement, 'farmhouse')).toBeNull()
      )
    })
  }
}
