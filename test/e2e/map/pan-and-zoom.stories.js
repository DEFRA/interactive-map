// The core map: rendering inline, keyboard control and the map controls panel
import { EVENTS } from '../../../src/config/events.js'
import { getMap, mountMap, once } from '../support/mountMap.js'
// Last import: eslint-plugin-storybook's await-interactions rule only checks a file whose last
// import is from storybook/test
import { expect, userEvent, waitFor, within } from 'storybook/test'

export default {
  title: 'Map',
  render: (args) => mountMap(args)
}

const focusMap = async (canvas) => {
  const viewport = canvas.getByRole('application', { name: 'Interactive map application' })
  viewport.focus()
  await expect(viewport).toHaveFocus()
  return viewport
}

export const Inline = {
  play: async ({ canvasElement }) => {
    const map = await getMap(canvasElement)
    const canvas = within(canvasElement)

    await expect(canvas.getByRole('application', { name: 'Interactive map application' })).toBeVisible()
    await expect(map.engineMap.getZoom()).toBeCloseTo(14)
  }
}

export const KeyboardZoom = {
  play: async ({ canvasElement, step }) => {
    const map = await getMap(canvasElement)
    const canvas = within(canvasElement)
    await focusMap(canvas)

    await step('+ zooms in', async () => {
      const moved = once(map, EVENTS.MAP_MOVE_END)
      await userEvent.keyboard('+')
      await expect((await moved).zoom).toBeGreaterThan(12)
    })

    await step('- zooms out', async () => {
      const before = map.engineMap.getZoom()
      const moved = once(map, EVENTS.MAP_MOVE_END)
      await userEvent.keyboard('-')
      await expect((await moved).zoom).toBeLessThan(before)
    })
  }
}

export const KeyboardPan = {
  play: async ({ canvasElement }) => {
    const map = await getMap(canvasElement)
    const canvas = within(canvasElement)
    await focusMap(canvas)

    // Not destructured: a destructuring declaration turns off eslint-plugin-storybook's await-interactions
    const lng = map.engineMap.getCenter().lng
    const moved = once(map, EVENTS.MAP_MOVE_END)
    await userEvent.keyboard('{ArrowRight}')
    await moved
    await expect(map.engineMap.getCenter().lng).toBeGreaterThan(lng)
  }
}

export const KeyboardShortcutsHelp = {
  play: async ({ canvasElement, step }) => {
    await getMap(canvasElement)
    const canvas = within(canvasElement)
    const viewport = await focusMap(canvas)

    await step('Shift + ? opens the keyboard shortcuts', async () => {
      await userEvent.keyboard('?')
      const dialog = await canvas.findByRole('dialog', { name: 'Keyboard shortcuts' })
      await expect(dialog).toBeVisible()
    })

    await step('Escape closes them and returns focus to the map', async () => {
      await userEvent.keyboard('{Escape}')
      await waitFor(() => expect(canvas.queryByRole('dialog', { name: 'Keyboard shortcuts' })).not.toBeInTheDocument())
      await waitFor(() => expect(viewport).toHaveFocus())
    })
  }
}

export const MapControlsZoom = {
  play: async ({ canvasElement, step }) => {
    const map = await getMap(canvasElement)
    const canvas = within(canvasElement)
    const toggle = canvas.getByRole('button', { name: 'Map controls' })

    await step('Map controls opens the controls', async () => {
      await userEvent.click(toggle)
      await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    })

    await step('Zoom in zooms the map in', async () => {
      const moved = once(map, EVENTS.MAP_MOVE_END)
      await userEvent.click(canvas.getByRole('button', { name: 'Zoom in' }))
      await expect((await moved).zoom).toBeGreaterThan(12)
    })
  }
}
