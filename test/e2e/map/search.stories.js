// The search plugin: opening the search form, suggestions as you type, choosing a result with the
// keyboard or pointer, and what happens on the map. OS Names and the custom dataset are canned
// responses from test/e2e/fixtures, so the results are always the same.
import createSearchPlugin from '../../../plugins/search/src/index.js'
import { getMap, mountMap, once } from '../support/mountMap.js'
// Last import: eslint-plugin-storybook's await-interactions rule only checks a file whose last
// import is from storybook/test
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'

const fixtureUrl = (file) =>
  `${globalThis.location.origin}/e2e-fixtures/${file}`

// The fixture holds Kirkby Stephen and Kirkby Lonsdale, which match "kirkby", plus Kirkby Road in
// Northern Ireland, which the default regions leave out, and Appleby, which doesn't match
const OS_NAMES_URL = `${fixtureUrl('os-names.json')}?query={query}`

// Field parcels, looked up by a 10 character parcel id such as NY77081234
const parcelsDataset = {
  name: 'parcels',
  urlTemplate: `${fixtureUrl('parcels.json')}?id={query}`,
  includeRegex: /^[a-z]{2}\d{8}$/i,
  exclusive: true,
  parseResults: (json, query) =>
    json
      .filter((parcel) => parcel.id === query.toUpperCase())
      .map((parcel) => ({
        id: parcel.id,
        text: parcel.name,
        marked: `Field <mark>${parcel.id}</mark>`,
        point: parcel.point,
        bounds: parcel.bounds
      }))
}

export default {
  title: 'Plugins/Search',
  render: ({ search }) => mountMap({ plugins: [createSearchPlugin(search)] }),
  args: { search: { osNamesURL: OS_NAMES_URL } }
}

const searchButton = (canvas) => canvas.getByRole('button', { name: 'Search' })
const searchInput = (canvas) => canvas.getByRole('combobox', { name: 'Search' })
// Null when the list is hidden, as role queries skip elements hidden from assistive technology
const suggestionList = (canvas) =>
  canvas.queryByRole('listbox', { name: 'Search' })
// After a search the map's name also says where it moved, e.g. "Interactive map application. Map moved to …"
const viewport = (canvas) =>
  canvas.getByRole('application', { name: /^Interactive map application/ })
// Screen reader announcements, such as the number of results
const announcements = (canvas) => canvas.getByRole('status')

// The search marker is drawn in a layer hidden from assistive technology, so it's found by id
const searchMarker = (canvasElement) =>
  canvasElement.querySelector('[id$="-marker-search"]')

const openSearch = async (canvas) => {
  await userEvent.click(searchButton(canvas))
  await waitFor(() => expect(searchInput(canvas)).toHaveFocus())
}

// Types a query and waits for its suggestions, which are fetched after a short pause in typing
const search = async (canvas, query) => {
  await userEvent.type(searchInput(canvas), query)
  return within(
    await canvas.findByRole('listbox', { name: 'Search' })
  ).findAllByRole('option')
}

// The map has moved to show a result: its point is in view, and the map is near its middle
const expectMapToShow = async (map, point) => {
  await expect(map.engineMap.getBounds().contains(point)).toBe(true)
  await expect(map.engineMap.getCenter().lng).toBeCloseTo(point[0], 1)
  await expect(map.engineMap.getCenter().lat).toBeCloseTo(point[1], 1)
}

export const OpenAndClose = {
  play: async ({ canvasElement, step }) => {
    await getMap(canvasElement)
    const canvas = within(canvasElement)

    await step(
      'Search opens the search form and moves focus to it',
      async () => {
        await expect(searchButton(canvas)).toHaveAttribute(
          'aria-expanded',
          'false'
        )
        await openSearch(canvas)
        await expect(searchButton(canvas)).toHaveAttribute(
          'aria-expanded',
          'true'
        )
        await expect(canvas.getByRole('search')).toBeVisible()
      }
    )

    await step(
      'Close search closes it and returns focus to the Search button',
      async () => {
        await userEvent.click(
          canvas.getByRole('button', { name: 'Close search' })
        )
        await waitFor(() =>
          expect(searchButton(canvas)).toHaveAttribute('aria-expanded', 'false')
        )
        await waitFor(() => expect(searchButton(canvas)).toHaveFocus())
        await expect(canvas.queryByRole('search')).toBeNull()
      }
    )
  }
}

export const Suggestions = {
  play: async ({ canvasElement, step }) => {
    await getMap(canvasElement)
    const canvas = within(canvasElement)
    await openSearch(canvas)

    await step(
      'Typing shows matching places, leaving out Northern Ireland',
      async () => {
        const options = await search(canvas, 'kirkby')
        await expect(options.map((option) => option.textContent)).toEqual([
          'Kirkby Stephen, CA17, Westmorland and Furness',
          'Kirkby Lonsdale, LA6, Westmorland and Furness'
        ])
        await expect(within(options[0]).getByText('Kirkby').tagName).toBe(
          'MARK'
        )
        await waitFor(() =>
          expect(announcements(canvas)).toHaveTextContent('2 results available')
        )
      }
    )

    await step(
      'Down arrow highlights each suggestion and announces it',
      async () => {
        const input = searchInput(canvas)
        const options = within(suggestionList(canvas)).getAllByRole('option')

        await userEvent.keyboard('{ArrowDown}')
        await waitFor(() =>
          expect(options[0]).toHaveAttribute('aria-selected', 'true')
        )
        await expect(input).toHaveAttribute(
          'aria-activedescendant',
          options[0].id
        )
        await waitFor(() =>
          expect(announcements(canvas)).toHaveTextContent(
            'Kirkby Stephen, CA17, Westmorland and Furness. 1 of 2 is highlighted'
          )
        )

        await userEvent.keyboard('{ArrowDown}')
        await waitFor(() =>
          expect(options[1]).toHaveAttribute('aria-selected', 'true')
        )
        await expect(options[0]).toHaveAttribute('aria-selected', 'false')
        await expect(input).toHaveAttribute(
          'aria-activedescendant',
          options[1].id
        )
      }
    )

    await step('Escape hides the suggestions and keeps the query', async () => {
      await userEvent.keyboard('{Escape}')
      await waitFor(() => expect(suggestionList(canvas)).toBeNull())
      await expect(searchInput(canvas)).toHaveValue('kirkby')
      await expect(searchInput(canvas)).toHaveFocus()
    })
  }
}

export const ChooseWithKeyboard = {
  play: async ({ canvasElement, step }) => {
    const map = await getMap(canvasElement)
    const canvas = within(canvasElement)
    await openSearch(canvas)
    await search(canvas, 'kirkby')

    const matched = once(map, 'search:match')

    await step('Enter on a highlighted suggestion chooses it', async () => {
      await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}')
      await expect(await matched).toMatchObject({
        query: 'Kirkby Lonsdale, LA6, Westmorland and Furness',
        type: 'os-names'
      })
    })

    await step('The map moves to the place and marks it', async () => {
      const result = await matched
      await waitFor(() => expectMapToShow(map, result.point))
      await waitFor(() => expect(searchMarker(canvasElement)).toBeVisible())
    })

    await step(
      'Focus moves to the map, and screen readers hear where it moved',
      async () => {
        await waitFor(() => expect(viewport(canvas)).toHaveFocus())
        await expect(viewport(canvas)).toHaveAccessibleName(
          'Interactive map application. Map moved to Kirkby Lonsdale, LA6, Westmorland and Furness'
        )
      }
    )

    await step(
      'The form closes, keeping the place for when it reopens',
      async () => {
        await waitFor(() =>
          expect(searchButton(canvas)).toHaveAttribute('aria-expanded', 'false')
        )
        const input = canvas.getByRole('combobox', {
          name: 'Search',
          hidden: true
        })
        await expect(input).toHaveValue(
          'Kirkby Lonsdale, LA6, Westmorland and Furness'
        )
      }
    )
  }
}

export const ChooseWithPointer = {
  play: async ({ canvasElement }) => {
    const map = await getMap(canvasElement)
    const canvas = within(canvasElement)
    await openSearch(canvas)
    const options = await search(canvas, 'kirkby')

    const matched = once(map, 'search:match')
    await userEvent.click(options[1])
    const result = await matched

    await expect(result.text).toBe(
      'Kirkby Lonsdale, LA6, Westmorland and Furness'
    )
    // The grid reference, converted to longitude and latitude
    await expect(result.point[0]).toBeCloseTo(-2.6, 1)
    await expect(result.point[1]).toBeCloseTo(54.2, 1)
    await waitFor(() => expectMapToShow(map, result.point))
    await waitFor(() => expect(searchMarker(canvasElement)).toBeVisible())
    await waitFor(() => expect(suggestionList(canvas)).toBeNull())
  }
}

export const SubmitWithoutChoosing = {
  play: async ({ canvasElement }) => {
    const map = await getMap(canvasElement)
    const canvas = within(canvasElement)
    await openSearch(canvas)

    // Pressing Enter straight away searches and goes to the first result
    const matched = once(map, 'search:match')
    await userEvent.type(searchInput(canvas), 'kirkby stephen{Enter}')
    const result = await matched

    await expect(result).toMatchObject({
      query: 'kirkby stephen',
      text: 'Kirkby Stephen, CA17, Westmorland and Furness'
    })
    await waitFor(() => expectMapToShow(map, result.point))
  }
}

export const ClosingRemovesTheMarker = {
  play: async ({ canvasElement }) => {
    const map = await getMap(canvasElement)
    const canvas = within(canvasElement)
    await openSearch(canvas)
    await search(canvas, 'kirkby')

    const matched = once(map, 'search:match')
    await userEvent.keyboard('{ArrowDown}{Enter}')
    await matched
    await waitFor(() => expect(searchMarker(canvasElement)).toBeVisible())

    // Choosing a result moves focus to the map, which closes the form, so it's reopened to close it
    await waitFor(() =>
      expect(searchButton(canvas)).toHaveAttribute('aria-expanded', 'false')
    )
    await openSearch(canvas)
    const cleared = once(map, 'search:clear')
    await userEvent.click(canvas.getByRole('button', { name: 'Close search' }))
    await cleared
    await waitFor(() => expect(searchMarker(canvasElement)).toBeNull())
  }
}

export const NoResults = {
  play: async ({ canvasElement }) => {
    await getMap(canvasElement)
    const canvas = within(canvasElement)
    await openSearch(canvas)

    await userEvent.type(searchInput(canvas), 'zzzz')
    await expect(await canvas.findByText('No results available')).toBeVisible()
    await waitFor(() =>
      expect(announcements(canvas)).toHaveTextContent('No results available')
    )
    await expect(suggestionList(canvas)).toBeNull()
  }
}

export const SearchError = {
  args: {
    search: { osNamesURL: `${fixtureUrl('missing.json')}?query={query}` }
  },
  play: async ({ canvasElement }) => {
    await getMap(canvasElement)
    const canvas = within(canvasElement)
    await openSearch(canvas)

    await userEvent.type(searchInput(canvas), 'kirkby')
    await expect(
      await canvas.findByText('Sorry, there was a problem with search')
    ).toBeVisible()
    await waitFor(() =>
      expect(announcements(canvas)).toHaveTextContent(
        'Sorry, there was a problem with search'
      )
    )
  }
}

export const TooShortToSearch = {
  args: {
    search: {
      osNamesURL: OS_NAMES_URL,
      transformRequest: fn((request) => request)
    }
  },
  play: async ({ args, canvasElement }) => {
    await getMap(canvasElement)
    const canvas = within(canvasElement)
    await openSearch(canvas)

    // Searches start at 3 characters
    await userEvent.type(searchInput(canvas), 'ki')
    await new Promise((resolve) => setTimeout(resolve, 500)) // Longer than the pause before a search
    await expect(args.search.transformRequest).not.toHaveBeenCalled()
    await expect(suggestionList(canvas)).toBeNull()

    await userEvent.type(searchInput(canvas), 'r')
    await waitFor(() =>
      expect(args.search.transformRequest).toHaveBeenCalledOnce()
    )
  }
}

export const CustomDataset = {
  args: {
    search: { osNamesURL: OS_NAMES_URL, customDatasets: [parcelsDataset] }
  },
  play: async ({ canvasElement }) => {
    const map = await getMap(canvasElement)
    const canvas = within(canvasElement)
    await openSearch(canvas)

    // A parcel id looks like a grid reference, so OS Names isn't searched: only the parcels are
    const options = await search(canvas, 'NY77081234')
    await expect(options.map((option) => option.textContent)).toEqual([
      'Field NY77081234'
    ])

    const matched = once(map, 'search:match')
    await userEvent.click(options[0])
    const result = await matched
    await expect(result).toMatchObject({
      id: 'NY77081234',
      point: [-2.3492, 54.4723]
    })
    await waitFor(() => expectMapToShow(map, result.point))
  }
}
