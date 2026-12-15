// The use location plugin: a "Use your location" button that centres the map on where the user is,
// and a panel explaining why when their location can't be found. The browser's geolocation is
// replaced for each story by args.getCurrentPosition, so no permission prompt or real location is
// involved.
import createUseLocationPlugin from '../../../plugins/use-location/src/index.js'
import { getMap, mountMap, nextMoveEnd } from '../support/mountMap.js'
// Last import: eslint-plugin-storybook's await-interactions rule only checks a file whose last
// import is from storybook/test
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'

// Leeds: far enough from the map's starting centre, near Kirkby Stephen, that a move is obvious
const USER_LOCATION = { longitude: -1.5491, latitude: 53.8008 }

// The options the plugin asks the browser for
const POSITION_OPTIONS = {
  enableHighAccuracy: true,
  maximumAge: 0,
  timeout: 10000
}

// GeolocationPositionError codes
const PERMISSION_DENIED = 1

/**
 * A stand-in for a GeolocationPositionError, which scripts can't construct.
 *
 * @param {number} code
 * @param {string} message
 * @returns {{ code: number, message: string }}
 */
const positionError = (code, message) => ({ code, message })

export default {
  title: 'Plugins/Use location',
  render: () => mountMap({ plugins: [createUseLocationPlugin()] }),
  // args.getCurrentPosition answers the plugin's requests in place of the browser's geolocation
  args: {
    getCurrentPosition: fn((success) =>
      success({ coords: USER_LOCATION, timestamp: Date.now() })
    )
  },
  beforeEach: ({ args }) => {
    // Kept, as a story may take navigator.geolocation away before this cleanup runs
    const geolocation = navigator.geolocation
    // An own property, shadowing the Geolocation prototype's method until it's deleted
    Object.defineProperty(geolocation, 'getCurrentPosition', {
      value: args.getCurrentPosition,
      configurable: true,
      writable: true
    })
    return () => {
      delete geolocation.getCurrentPosition
    }
  }
}

const locationButton = (canvas) =>
  canvas.queryByRole('button', { name: 'Use your location' })
// Null when closed, as role queries skip elements hidden from assistive technology
const errorPanel = (canvas) =>
  canvas.queryByRole('dialog', { name: 'Problem getting your location' })

// Clicks the button once the plugin has loaded it, and waits for the location to be asked for
const useLocation = async (canvas, getCurrentPosition) => {
  await userEvent.click(
    await canvas.findByRole('button', { name: 'Use your location' })
  )
  await waitFor(() => expect(getCurrentPosition).toHaveBeenCalledTimes(1))
}

export const CentresOnYourLocation = {
  play: async ({ args, canvasElement, step }) => {
    const map = await getMap(canvasElement)
    const canvas = within(canvasElement)

    await step("The button is in the map's controls", async () => {
      await expect(
        await canvas.findByRole('button', { name: 'Use your location' })
      ).toBeVisible()
    })

    await step(
      'Clicking it asks the browser for a precise, fresh location',
      async () => {
        const moved = nextMoveEnd(map)
        await useLocation(canvas, args.getCurrentPosition)
        await expect(args.getCurrentPosition).toHaveBeenCalledWith(
          expect.any(Function),
          expect.any(Function),
          POSITION_OPTIONS
        )
        await moved
      }
    )

    await step('The map is centred on the location, at zoom 12', async () => {
      await waitFor(() => expect(map.engineMap.getZoom()).toBeCloseTo(12, 2))
      await expect(map.engineMap.getCenter().lng).toBeCloseTo(
        USER_LOCATION.longitude,
        3
      )
      await expect(map.engineMap.getCenter().lat).toBeCloseTo(
        USER_LOCATION.latitude,
        3
      )
    })

    await step('Focus stays on the button, and no error is shown', async () => {
      await expect(locationButton(canvas)).toHaveFocus()
      await expect(errorPanel(canvas)).toBeNull()
    })
  }
}

export const LocationNotFound = {
  args: {
    getCurrentPosition: fn((success, error) =>
      error(positionError(PERMISSION_DENIED, 'User denied Geolocation'))
    )
  },
  play: async ({ args, canvasElement, step }) => {
    const map = await getMap(canvasElement)
    const canvas = within(canvasElement)
    const center = map.engineMap.getCenter()
    const zoom = map.engineMap.getZoom()

    await step(
      "When the location can't be found, a panel says so and takes focus",
      async () => {
        await useLocation(canvas, args.getCurrentPosition)
        const panel = await canvas.findByRole('dialog', {
          name: 'Problem getting your location'
        })
        await expect(panel).toBeVisible()
        await expect(panel).toHaveAttribute('aria-modal', 'true')
        // Not the message itself: the plugin looks its messages up by name, but errors give a
        // number, so every error gets the fallback message for now
        const message = panel.querySelector('.im-c-use-location p')
        await expect(message).toBeVisible()
        await expect(message.textContent.trim()).not.toBe('')
        await waitFor(() => expect(panel).toHaveFocus())
      }
    )

    await step("The map doesn't move", async () => {
      await expect(map.engineMap.getCenter()).toEqual(center)
      await expect(map.engineMap.getZoom()).toBe(zoom)
    })

    await step('Closing the panel returns focus to the button', async () => {
      await userEvent.click(
        within(errorPanel(canvas)).getByRole('button', {
          name: 'Close Problem getting your location'
        })
      )
      await waitFor(() => expect(errorPanel(canvas)).toBeNull())
      await waitFor(() => expect(locationButton(canvas)).toHaveFocus())
    })
  }
}

export const UnknownError = {
  // An error without a code, which the plugin can't explain
  args: { getCurrentPosition: fn((success, error) => error(null)) },
  play: async ({ args, canvasElement }) => {
    await getMap(canvasElement)
    const canvas = within(canvasElement)

    await useLocation(canvas, args.getCurrentPosition)
    const panel = await canvas.findByRole('dialog', {
      name: 'Problem getting your location'
    })
    await expect(
      within(panel).getByText('Unable to get your location.')
    ).toBeVisible()
  }
}

export const EscapeClosesTheErrorPanel = {
  args: LocationNotFound.args,
  play: async ({ args, canvasElement }) => {
    await getMap(canvasElement)
    const canvas = within(canvasElement)

    await useLocation(canvas, args.getCurrentPosition)
    const panel = await canvas.findByRole('dialog', {
      name: 'Problem getting your location'
    })
    await waitFor(() => expect(panel).toHaveFocus())

    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(errorPanel(canvas)).toBeNull())
    await waitFor(() => expect(locationButton(canvas)).toHaveFocus())
  }
}

export const WithoutGeolocation = {
  // Runs after the default beforeEach, so takes away the geolocation that one stubbed
  beforeEach: () => {
    Object.defineProperty(navigator, 'geolocation', {
      value: undefined,
      configurable: true
    })
    return () => {
      delete navigator.geolocation
    }
  },
  play: async ({ canvasElement }) => {
    await getMap(canvasElement)
    const canvas = within(canvasElement)

    // The plugin has loaded its button, which stays mounted but hidden, so it's out of the
    // accessibility tree
    await waitFor(() =>
      expect(
        canvasElement.querySelector('.im-c-button-wrapper--use-location')
      ).not.toBeNull()
    )
    await expect(
      canvasElement.querySelector('.im-c-button-wrapper--use-location')
    ).not.toBeVisible()
    await expect(locationButton(canvas)).toBeNull()
  }
}
