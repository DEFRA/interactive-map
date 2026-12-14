// A TypeScript app using an engine package, type checked against the packed package by run.mjs.
// __PACKAGE__ is replaced with the package's name. It only uses what every engine package has.
import InteractiveMap, {
  InteractiveMap as NamedInteractiveMap,
  EVENTS
} from '__PACKAGE__'
import createDatasetsPlugin from '__PACKAGE__/plugins/datasets'
import createDrawPlugin from '__PACKAGE__/plugins/draw'
import createSearchPlugin, {
  type SearchPluginOptions
} from '__PACKAGE__/plugins/search'
import createOpenNamesProvider from '__PACKAGE__/providers/open-names'

const draw = createDrawPlugin()
const searchOptions: SearchPluginOptions = {
  placeholder: 'Search for a place',
  minSearchLength: 2
}

const map: InteractiveMap = new InteractiveMap('map', {
  behaviour: 'inline',
  center: [-1.5, 53],
  zoom: 12,
  mapProviderOptions: {},
  reverseGeocodeProvider: createOpenNamesProvider({
    url: '/reverse-geocode?lat={lat}&lon={lon}'
  }),
  plugins: [
    createSearchPlugin(searchOptions),
    createDatasetsPlugin({ datasets: [] }),
    draw
  ]
})

// The default and named exports are the same class and type
export const named: NamedInteractiveMap = map

map.on(EVENTS.MAP_READY, () => {
  map.fitToBounds([-1.6, 52.9, -1.4, 53.1])
  draw.newPolygon('boundary')
})

export const withProvider = new InteractiveMap('map', {
  // @ts-expect-error The engine package creates its own map provider
  mapProvider: createOpenNamesProvider()
})

// @ts-expect-error The search plugin has no such option
export const unknownOption = createSearchPlugin({ notAnOption: true })
