// The scale bar plugin: a bar in the bottom right whose length on screen matches the distance its
// label gives, updated as the map zooms
import createScaleBarPlugin from '../../../plugins/scale-bar/src/index.js'
import { getMap, mountMap, nextMoveEnd } from '../support/mountMap.js'
// Last import: eslint-plugin-storybook's await-interactions rule only checks a file whose last
// import is from storybook/test
import { expect, waitFor } from 'storybook/test'

export default {
  title: 'Scale bar',
  render: ({ units }) =>
    mountMap({ plugins: [createScaleBarPlugin({ units })] }),
  args: { units: 'metric' }
}

const MAX_WIDTH = 120 // The plugin's limit, in pixels

// Metres in one of each unit a screen reader hears, singular or plural
const METRES_PER_UNIT = {
  metre: 1,
  metres: 1,
  kilometre: 1000,
  kilometres: 1000,
  foot: 0.3048,
  feet: 0.3048,
  yard: 0.9144,
  yards: 0.9144,
  mile: 1609.344,
  miles: 1609.344
}

const EARTH_CIRCUMFERENCE = 40075016.686 // Metres at the equator

// Metres per CSS pixel at the map's centre, worked out from MapLibre's 512px tiles rather than
// taken from the component, so the test checks the component's own calculation
const metresPerPixel = (engineMap) => {
  const latitude = (engineMap.getCenter().lat * Math.PI) / 180
  return (
    (EARTH_CIRCUMFERENCE * Math.cos(latitude)) /
    (512 * 2 ** engineMap.getZoom())
  )
}

// The scale as a screen reader hears it, e.g. "Scale bar: 200 metres", and the bar's width
const readScale = (canvasElement) => {
  const bar = canvasElement.querySelector('.im-c-scale-bar')
  const label = bar.querySelector('.im-c-scale-bar__label')
  const spoken = [...label.childNodes]
    .filter(
      (node) =>
        node.nodeType === Node.TEXT_NODE ||
        node.getAttribute('aria-hidden') !== 'true'
    )
    .map((node) => node.textContent.trim())
  // Not destructured: a destructuring declaration turns off eslint-plugin-storybook's await-interactions
  const value = spoken[1]
  const unit = spoken[2]
  return {
    bar,
    value: Number(value),
    unit,
    metres: Number(value) * METRES_PER_UNIT[unit],
    width: bar.getBoundingClientRect().width
  }
}

// The bar is as long, at the map's scale, as the distance on its label
// setView needs a centre: given only a zoom, it does nothing
const zoomBy = async (map, levels) => {
  const moved = nextMoveEnd(map)
  map.setView({
    center: map.engineMap.getCenter().toArray(),
    zoom: map.engineMap.getZoom() + levels
  })
  await moved
}

const expectBarToMatchMap = async (canvasElement, engineMap) => {
  const scale = readScale(canvasElement)
  await expect(scale.width).toBeGreaterThan(0)
  await expect(scale.width).toBeLessThanOrEqual(MAX_WIDTH)
  await expect(scale.width * metresPerPixel(engineMap)).toBeCloseTo(
    scale.metres,
    -Math.log10(scale.metres * 0.01)
  )
  return scale
}

export const Metric = {
  play: async ({ canvasElement, step }) => {
    const map = await getMap(canvasElement)

    await step(
      'The scale bar shows a distance in metres or kilometres',
      async () => {
        await waitFor(() =>
          expect(readScale(canvasElement).width).toBeGreaterThan(0)
        )
        const scale = readScale(canvasElement)
        await expect(scale.bar).toBeVisible()
        await expect(['metre', 'metres', 'kilometre', 'kilometres']).toContain(
          scale.unit
        )
        await expect([1, 2, 3, 5]).toContain(
          scale.value / 10 ** Math.floor(Math.log10(scale.value))
        )
      }
    )

    await step('The bar is as long as that distance on the map', async () => {
      await expectBarToMatchMap(canvasElement, map.engineMap)
    })
  }
}

export const Zooming = {
  play: async ({ canvasElement, step }) => {
    const map = await getMap(canvasElement)
    await waitFor(() =>
      expect(readScale(canvasElement).width).toBeGreaterThan(0)
    )
    const before = readScale(canvasElement).metres

    await step('Zooming in shortens the distance', async () => {
      await zoomBy(map, 2)
      await waitFor(() =>
        expect(readScale(canvasElement).metres).toBeLessThan(before)
      )
      await expectBarToMatchMap(canvasElement, map.engineMap)
    })

    await step('Zooming out lengthens it again', async () => {
      await zoomBy(map, -4)
      await waitFor(() =>
        expect(readScale(canvasElement).metres).toBeGreaterThan(before)
      )
      await expectBarToMatchMap(canvasElement, map.engineMap)
    })
  }
}

export const Imperial = {
  args: { units: 'imperial' },
  play: async ({ canvasElement, step }) => {
    const map = await getMap(canvasElement)

    await step(
      'The scale bar shows a distance in feet, yards or miles',
      async () => {
        await waitFor(() =>
          expect(readScale(canvasElement).width).toBeGreaterThan(0)
        )
        await expect([
          'foot',
          'feet',
          'yard',
          'yards',
          'mile',
          'miles'
        ]).toContain(readScale(canvasElement).unit)
      }
    )

    await step('The bar is as long as that distance on the map', async () => {
      await expectBarToMatchMap(canvasElement, map.engineMap)
    })
  }
}
