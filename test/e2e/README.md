# End-to-end tests

The stories in this folder are [Storybook](https://storybook.js.org) stories that double as
end-to-end tests. Each story mounts a real map, and its `play` function drives it as a user would:
clicking, typing and checking what changed, both on the page and on the MapLibre map. Every story is
also checked for accessibility violations with axe, and a violation fails the test.

```sh
npm run test:e2e   # runs every story's play function in headless Chromium, through Vitest
npm run storybook  # opens Storybook, to watch a story run step by step in the Interactions panel
```

The first run needs Chromium: `npx playwright install chromium`.

The maps use the MapLibre engine. In the tests they start on the offline map style in
`test/e2e/fixtures/style.json`, a plain background, so the tests make no network requests and stay
fast. In `npm run storybook` they start on OpenFreeMap's street map instead (see `BASE_MAP_STYLE` in
`support/mountMap.js`).

## Writing a test

```js
import { expect, userEvent, within } from 'storybook/test'
import { getMap, mountMap } from './support/mountMap.js'

export default {
  title: 'My feature',
  render: (args) => mountMap(args) // args are InteractiveMap options
}

export const SomethingHappens = {
  play: async ({ canvasElement }) => {
    const map = await getMap(canvasElement) // the InteractiveMap, once it has first gone idle
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Map controls' }))
    // map.engineMap is the MapLibre map
  }
}
```

Find elements by role and accessible name where you can. Markers are the exception: they're in a
layer hidden from assistive technology, so find them by id.

`npm run lint` checks stories with eslint-plugin-storybook. Its `await-interactions` rule, which
catches a `userEvent`, `waitFor` or `findBy…` call missing its `await`, has two bugs that switch it
off for the whole file without any warning:

- The `storybook/test` import must be the file's last import.
- The file mustn't contain a destructuring declaration, such as `const [a] = …` or `const { a } = …`.

Unit tests stay in Jest (`npm test`). Vitest runs only these stories.
