// The map styles plugin: a Styles button that opens a panel for choosing the basemap style and the
// map size. The choice is saved in localStorage, under the map's id, and restored next time.
import { EVENTS } from '../../../src/config/events.js'
import createMapStylesPlugin from '../../../plugins/map-styles/src/index.js'
import { BASE_MAP_STYLE, getMap, mountMap, once } from '../support/mountMap.js'
// Last import: eslint-plugin-storybook's await-interactions rule only checks a file whose last
// import is from storybook/test
import { expect, userEvent, waitFor, within } from 'storybook/test'

// The offline style Storybook serves from test/engine-packages/fixture, whose style is named
// "Engine package check"
const PLAIN_STYLE = {
  id: 'plain',
  label: 'Plain',
  url: new URL('/fixture/style.json', globalThis.location.href).href,
  attribution: 'Plain test style',
  backgroundColor: '#f3f2f1'
}

const MAP_STYLES = [
  { id: 'base', label: 'Base map', ...BASE_MAP_STYLE },
  PLAIN_STYLE,
  // A style without a url isn't offered
  { id: 'no-url', label: 'No url' }
]

/**
 * Mounts a map with the plugin. Whatever an earlier run saved for the map's id is cleared first, or
 * replaced with `saved`.
 */
const mountMapWithStyles = ({ saved = {} } = {}) => {
  const container = mountMap({
    plugins: [createMapStylesPlugin({ mapStyles: MAP_STYLES })]
  })
  for (const key of ['mapStyleId', 'mapSize']) {
    const storageKey = `${container.id}:${key}`
    if (saved[key]) {
      localStorage.setItem(storageKey, saved[key])
    } else {
      localStorage.removeItem(storageKey)
    }
  }
  return container
}

export default {
  title: 'Map styles',
  render: (args) => mountMapWithStyles(args)
}

// Every map:stylechange payload the map emits until the style with this id has loaded. Both are
// emitted in the same style.load dispatch, so a duplicate would already be in the list.
const styleChangesUntil = (map, mapStyleId) =>
  new Promise((resolve) => {
    const payloads = []
    const handler = (payload) => {
      payloads.push(payload)
      if (payload?.mapStyleId === mapStyleId) {
        queueMicrotask(() => {
          map.off(EVENTS.MAP_STYLE_CHANGE, handler)
          resolve(payloads)
        })
      }
    }
    map.on(EVENTS.MAP_STYLE_CHANGE, handler)
  })

// Opens the panel and waits for focus to move into it: it handles Escape only from inside
const openPanel = async (canvas) => {
  await userEvent.click(canvas.getByRole('button', { name: 'Styles' }))
  const panel = await canvas.findByRole('dialog', { name: 'Map styles' })
  await waitFor(() =>
    expect(panel).toContainElement(
      /** @type {HTMLElement} */ (document.activeElement)
    )
  )
  return panel
}

export const ChooseAStyle = {
  play: async ({ canvasElement, step }) => {
    const map = await getMap(canvasElement)
    const canvas = within(canvasElement)
    let panel

    await step('The map starts on the first style', async () => {
      await expect(map.engineMap.getStyle().name).not.toBe(
        'Engine package check'
      )
      await waitFor(() =>
        expect(localStorage.getItem(`${map.id}:mapStyleId`)).toBe('base')
      )
    })

    await step(
      'Styles opens a panel offering each style that has a url',
      async () => {
        panel = within(await openPanel(canvas))
        await expect(
          panel.getByRole('button', { name: 'Base map' })
        ).toHaveAttribute('aria-pressed', 'true')
        await expect(
          panel.getByRole('button', { name: 'Plain' })
        ).toHaveAttribute('aria-pressed', 'false')
        await expect(
          panel.queryByRole('button', { name: 'No url' })
        ).not.toBeInTheDocument()
      }
    )

    await step(
      'Choosing a style loads it on the map, announced once with its id',
      async () => {
        const changes = styleChangesUntil(map, 'plain')
        await userEvent.click(panel.getByRole('button', { name: 'Plain' }))
        await expect(await changes).toEqual([{ mapStyleId: 'plain' }])
        await expect(map.engineMap.getStyle().name).toBe('Engine package check')
      }
    )

    await step(
      'The panel shows it as chosen, and the map shows its attribution',
      async () => {
        await waitFor(() =>
          expect(panel.getByRole('button', { name: 'Plain' })).toHaveAttribute(
            'aria-pressed',
            'true'
          )
        )
        await expect(
          panel.getByRole('button', { name: 'Base map' })
        ).toHaveAttribute('aria-pressed', 'false')
        await expect(
          canvasElement.querySelector('.im-c-attributions')
        ).toHaveTextContent('Plain test style')
      }
    )

    await step('The choice is saved', async () => {
      await waitFor(() =>
        expect(localStorage.getItem(`${map.id}:mapStyleId`)).toBe('plain')
      )
    })

    await step('Choosing the first style again switches back', async () => {
      const changes = styleChangesUntil(map, 'base')
      await userEvent.click(panel.getByRole('button', { name: 'Base map' }))
      await expect(await changes).toEqual([{ mapStyleId: 'base' }])
      await expect(map.engineMap.getStyle().name).not.toBe(
        'Engine package check'
      )
      await waitFor(() =>
        expect(localStorage.getItem(`${map.id}:mapStyleId`)).toBe('base')
      )
    })
  }
}

export const ChooseAMapSize = {
  play: async ({ canvasElement, step }) => {
    const map = await getMap(canvasElement)
    const canvas = within(canvasElement)
    const viewport = canvasElement.querySelector('.im-c-viewport')
    let panel

    await step('The map starts small', async () => {
      panel = within(await openPanel(canvas))
      await expect(
        panel.getByRole('heading', { name: 'Map size' })
      ).toBeVisible()
      await expect(
        panel.getByRole('button', { name: 'Small' })
      ).toHaveAttribute('aria-pressed', 'true')
      await expect(viewport).toHaveClass('im-c-viewport--small')
      await expect(map.engineMap.getPixelRatio()).toBeCloseTo(
        window.devicePixelRatio
      )
    })

    await step('Choosing Large enlarges the map', async () => {
      const changed = once(map, EVENTS.MAP_SIZE_CHANGE)
      await userEvent.click(panel.getByRole('button', { name: 'Large' }))
      await expect(await changed).toEqual({ mapSize: 'large' })
      await waitFor(() =>
        expect(panel.getByRole('button', { name: 'Large' })).toHaveAttribute(
          'aria-pressed',
          'true'
        )
      )
      await expect(
        panel.getByRole('button', { name: 'Small' })
      ).toHaveAttribute('aria-pressed', 'false')
      await expect(viewport).toHaveClass('im-c-viewport--large')
      await expect(map.engineMap.getPixelRatio()).toBeCloseTo(
        window.devicePixelRatio * 2
      )
    })

    await step('The choice is saved', async () => {
      await waitFor(() =>
        expect(localStorage.getItem(`${map.id}:mapSize`)).toBe('large')
      )
    })

    await step('Choosing Medium makes it medium', async () => {
      const changed = once(map, EVENTS.MAP_SIZE_CHANGE)
      await userEvent.click(panel.getByRole('button', { name: 'Medium' }))
      await expect(await changed).toEqual({ mapSize: 'medium' })
      await waitFor(() => expect(viewport).toHaveClass('im-c-viewport--medium'))
      await expect(map.engineMap.getPixelRatio()).toBeCloseTo(
        window.devicePixelRatio * 1.5
      )
    })
  }
}

export const ClosePanel = {
  play: async ({ canvasElement }) => {
    await getMap(canvasElement)
    const canvas = within(canvasElement)
    const toggle = canvas.getByRole('button', { name: 'Styles' })

    await openPanel(canvas)
    await userEvent.keyboard('{Escape}')
    await waitFor(() =>
      expect(
        canvas.queryByRole('dialog', { name: 'Map styles' })
      ).not.toBeInTheDocument()
    )
    await waitFor(() => expect(toggle).toHaveFocus())
  }
}

export const RestoresSavedChoice = {
  args: { saved: { mapStyleId: 'plain', mapSize: 'medium' } },
  play: async ({ canvasElement, step }) => {
    const map = await getMap(canvasElement)
    const canvas = within(canvasElement)

    await step('The map opens on the saved style and size', async () => {
      await waitFor(() =>
        expect(map.engineMap.getStyle().name).toBe('Engine package check')
      )
      await expect(canvasElement.querySelector('.im-c-viewport')).toHaveClass(
        'im-c-viewport--medium'
      )
      await expect(map.engineMap.getPixelRatio()).toBeCloseTo(
        window.devicePixelRatio * 1.5
      )
    })

    await step('The panel shows them as chosen', async () => {
      const panel = within(await openPanel(canvas))
      await expect(
        panel.getByRole('button', { name: 'Plain' })
      ).toHaveAttribute('aria-pressed', 'true')
      await expect(
        panel.getByRole('button', { name: 'Medium' })
      ).toHaveAttribute('aria-pressed', 'true')
    })
  }
}

export const IgnoresUnknownSavedStyle = {
  args: { saved: { mapStyleId: 'retired-style' } },
  play: async ({ canvasElement }) => {
    const map = await getMap(canvasElement)

    // A saved style that's no longer offered falls back to the first
    await expect(map.engineMap.getStyle().name).not.toBe('Engine package check')
    await waitFor(() =>
      expect(localStorage.getItem(`${map.id}:mapStyleId`)).toBe('base')
    )
  }
}
