// InteractiveMap
import InteractiveMap from '../../src/index.js'
import { openMapStyles, vtsMapStyles3857 } from './mapStyles.js'
import { parcelSearch, gridRefSearchETRS89 } from './searchCustomDatasets.js'
import {
  transformGeocodeRequest,
  transformVtsRequest3857,
  transformDataRequest
} from './auth.js'
// Providers
import maplibreProvider from '/providers/maplibre/src/index.js'
import openNamesProvider from '/providers/open-names/src/index.js'
// Plugins
import mapStylesPlugin from '/plugins/map-styles/src/index.js'
import createDatasetsPlugin from '/plugins/datasets/src/index.js'
import createMapKeyPlugin from '/plugins/map-key/src/index.js'
import createDrawPlugin from '/plugins/draw/src/index.js'
import scaleBarPlugin from '/plugins/scale-bar/src/index.js'
import searchPlugin from '/plugins/search/src/index.js'
import createInteractPlugin from '/plugins/interact/src/index.js'

const pointData = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {},
      geometry: {
        coordinates: [-2.882445487962059, 54.70938250564518],
        type: 'Point'
      }
    },
    {
      type: 'Feature',
      properties: {},
      geometry: {
        coordinates: [-2.8775970686837695, 54.70966586215056],
        type: 'Point'
      }
    },
    {
      type: 'Feature',
      properties: {},
      geometry: {
        coordinates: [-2.8732152153681056, 54.70892223300439],
        type: 'Point'
      }
    }
  ]
}

const interactPlugin = createInteractPlugin({
  layers: [
    {
      layerId: 'field-parcels'
      // idProperty: 'gid'
    },
    {
      layerId: 'linked-parcels'
      // idProperty: 'gid'
    },
    {
      layerId: 'OS/TopographicArea_1/Agricultural Land',
      idProperty: 'TOID'
    },
    {
      layerId: 'fill-inactive.cold',
      idProperty: 'id'
    },
    {
      layerId: 'stroke-inactive.cold',
      idProperty: 'id'
    },
    {
      layerId: 'point-symbol.cold',
      idProperty: 'id',
      labelProperty: 'user_label'
    }
  ],
  // debug: true,
  interactionModes: ['selectMarker', 'selectFeature'], // e.g. ['selectMarker'], ['selectFeature'], ['placeMarker'], or combinations
  multiSelect: true,
  contiguous: false,
  deselectOnClickOutside: true,
  touchTarget: false, // touch users tap features directly; opening the map controls brings the crosshair and Select back
  debug: true
})

// Rough approximation of the England/Wales border as a line of longitude —
// good enough for a demo, not for anything that actually needs to be accurate.
const WALES_BORDER_LONGITUDE = -3.0

const getAllCoordinates = (coordinates) => {
  // A Point's coordinates are a single [lng, lat] pair, not a list of pairs like
  // LineString/Polygon — wrap it so the .every(([lng]) => ...) below still works.
  if (typeof coordinates[0] === 'number') {
    return [coordinates]
  }
  return Array.isArray(coordinates[0][0])
    ? coordinates.flatMap(getAllCoordinates)
    : coordinates
}

const isEastOfWalesBorder = (geometry) =>
  getAllCoordinates(geometry.coordinates).every(
    ([lng]) => lng > WALES_BORDER_LONGITUDE
  )

// Stands in for a server-side check: resolves after a delay, or rejects if the shape
// changes again first
const wait = (ms, signal) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(signal.reason)
      },
      { once: true }
    )
  })

const drawPlugin = createDrawPlugin({
  snapLayers: [
    'OS/TopographicArea_1/Agricultural Land',
    'OS/TopographicLine/Building Outline'
  ],
  snapMinZoom: 19,
  onGeometryPreview: (event) => ({
    valid: isEastOfWalesBorder(event.feature.geometry),
    reason: 'Points must be placed east of the England/Wales border'
  }),
  onGeometryChange: async (event, { signal }) => {
    await wait(800, signal)
    return {
      valid: isEastOfWalesBorder(event.feature.geometry),
      reason: 'Shapes must be east of the England/Wales border'
    }
  }
})

const datasetsPlugin = createDatasetsPlugin({
  // Example: Dynamic bbox-based fetching (uncomment to test)
  datasets: [
    {
      id: 'field-parcels',
      label: 'Field parcels',
      geojson: `${process.env.FARMING_API_URL}/api/collections/parcels/items?sbi=106325052`, // 106200212
      // filter: [
      //   'all',
      //   ['!=', ['get', 'sbi'], '106223377'],
      //   ['==', ['get', 'is_dominant_land_cover'], true]
      // ],
      // tiles: ['https://farming-tiles-702a60f45633.herokuapp.com/field_parcels_with_hedges_wgs84/{z}/{x}/{y}'],
      // sourceLayer: 'field_parcels_wgs84',
      featureLayer: '',
      vectorTileLayer: '',
      // idProperty: 'id',  // Enables dynamic fetching + deduplication
      // filter: ['get', ['propertyName', 'warning']],
      query: {},
      transformRequest: transformDataRequest, // Builds URL with bbox
      maxFeatures: 50000, // Optional: evict distant features when exceeded
      minZoom: 10,
      maxZoom: 24,
      // showInKey: true,
      // showInMenu: true,
      // visibility: 'hidden',
      style: {
        stroke: { outdoor: '#0000ff', dark: '#ffffff' },
        strokeWidth: 2,
        // fill: 'rgba(0,0,255,0.1)',
        fillPattern: 'diagonal-cross-hatch',
        fillPatternForegroundColor: { outdoor: '#0000ff', dark: '#ffffff' },
        fillPatternBackgroundColor: 'transparent'
        // opacity: 0.2
      }
    }
  ]
})

const interactiveMap = new InteractiveMap('map', {
  behaviour: 'hybrid',
  mapProvider: maplibreProvider(),
  reverseGeocodeProvider: openNamesProvider({
    url: process.env.OS_NEAREST_URL,
    // url: '/api/os-nearest-proxy?query={query}',
    transformRequest: transformGeocodeRequest
    // showMarker: true
  }),
  // maxMobileWidth: 700,
  // minDesktopWidth: 960,
  mapLabel: 'Map for drawing shapes',
  // zoom: 14,
  minZoom: 6,
  maxZoom: 20,
  autoColorScheme: true,
  // center: [-2.938769, 54.893806],
  bounds: [-2.971927, 54.417005, -2.949552, 54.441063],
  containerHeight: '600px',
  transformRequest: transformVtsRequest3857,
  // enableZoomControls: true,
  // enableMapControls: false,
  readMapText: true,
  // enableFullscreen: true,
  // hasExitButton: true,
  backAndContinue: {
    backLabel: 'Back',
    continueLabel: 'Continue',
    continueEnabledWhen: ({ pluginStates }) =>
      pluginStates.interact?.selectedFeatures.length > 0
  },
  // markers: [{
  //   id: 'location',
  //   coords: [-2.9592267, 54.9045977],
  //   color: { outdoor: '#ff0000', dark: '#00ff00' }
  // }],
  mapStyle: {
    url: process.env.OZS_OUTDOOR_URL,
    logo: '/assets/images/os-logo.svg',
    logoAltText: 'Ordnance survey logo',
    attribution: `Contains OS data ${String.fromCharCode(169)} Crown copyright and database rights ${new Date().getFullYear()}`,
    showAttributionOnMobile: true,
    backgroundColor: '#f5f5f0'
  },
  plugins: [
    searchPlugin({
      transformRequest: transformGeocodeRequest,
      osNamesURL: process.env.OS_NAMES_URL,
      customDatasets: [parcelSearch, gridRefSearchETRS89],
      width: '300px',
      showMarker: false,
      // Search trigger and form in the top-right on tablet/desktop (mobile keeps its defaults)
      manifest: {
        buttons: [
          {
            id: 'search',
            tablet: { slot: 'top-right', showLabel: false },
            desktop: { slot: 'top-right', showLabel: false }
          }
        ],
        controls: [
          {
            id: 'search',
            tablet: { slot: 'top-right' },
            desktop: { slot: 'top-right' }
          }
        ]
      }
    }),
    datasetsPlugin,
    createMapKeyPlugin(),
    mapStylesPlugin({
      mapStyles: vtsMapStyles3857
    }),
    scaleBarPlugin({
      units: 'metric'
    }),
    interactPlugin,
    drawPlugin
  ]
  // search
})

interactiveMap.on('app:ready', function (event) {
  // console.log('app:ready')
})

interactiveMap.on('map:ready', function (event) {
  // framePlugin.addFrame('test', {
  //   aspectRatio: 1
  // })
  interactPlugin.enable()
  interactiveMap.addButton('geometryActions', {
    label: 'Draw tools',
    mobile: { slot: 'bottom-right', order: 3 },
    tablet: { slot: 'top-middle', order: 3 },
    desktop: { slot: 'top-middle', order: 3 },
    menuItems: [
      {
        id: 'addPoint',
        label: 'Add point',
        iconSvgContent:
          '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
        onClick: function (event) {
          interactiveMap.toggleButtonState('geometryActions', 'hidden', true)
          drawPlugin.newPoint(crypto.randomUUID(), {
            symbol: 'pin',
            symbolBackgroundColor: { outdoor: '#1d70b8', dark: '#4c9ed9' }
          })
        }
      },
      {
        id: 'drawPolygon',
        label: 'Draw polygon',
        iconSvgContent:
          '<path d="M19.5 7v10M4.5 7v10M7 19.5h10M7 4.5h10"/><path d="M22 18v3a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1zm0-15v3a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1zM7 18v3a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1zM7 3v3a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1z"/>',
        onClick: function (event) {
          interactiveMap.toggleButtonState('geometryActions', 'hidden', true)
          drawPlugin.newPolygon(crypto.randomUUID(), {
            stroke: '#e6c700',
            fill: 'rgba(255, 221, 0, 0.1)'
          })
        }
      },
      {
        id: 'drawLine',
        label: 'Draw line',
        iconSvgContent:
          '<path d="M5.706 16.294L16.294 5.706"/><path d="M21 2v3c0 .549-.451 1-1 1h-3c-.549 0-1-.451-1-1V2c0-.549.451-1 1-1h3c.549 0 1 .451 1 1zM6 17v3c0 .549-.451 1-1 1H2c-.549 0-1-.451-1-1v-3c0-.549.451-1 1-1h3c.549 0 1 .451 1 1z"/>',
        onClick: function (event) {
          interactiveMap.toggleButtonState('geometryActions', 'hidden', true)
          drawPlugin.newLine(crypto.randomUUID(), {
            stroke: { outdoor: '#99704a', dark: '#ffffff' },
            strokeWidth: 6
          })
        }
      },
      {
        id: 'editShape',
        label: 'Edit geometry',
        iconSvgContent:
          '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
        isDisabled: true,
        onClick: function (event) {
          const editSuccess = drawPlugin.editFeature(selectedFeatureIds[0])
          if (!editSuccess) {
            return
          }
          interactiveMap.toggleButtonState('geometryActions', 'hidden', true)
          interactPlugin.disable()
        }
      },
      {
        id: 'splitShape',
        label: 'Split shape',
        iconSvgContent:
          '<path d="M8 19H5c-1 0-2-1-2-2V7c0-1 1-2 2-2h3"/><path d="M16 5h3c1 0 2 1 2 2v10c0 1-1 2-2 2h-3"/><line x1="12" x2="12" y1="4" y2="20"/>',
        isDisabled: true,
        onClick: function (event) {
          drawPlugin.split(selectedFeatureIds[0])
          interactiveMap.toggleButtonState('geometryActions', 'hidden', true)
          interactPlugin.disable()
        }
      },
      {
        id: 'mergeShapes',
        label: 'Merge shapes',
        iconSvgContent:
          '<path d="M4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3a1 1 0 0 0 1 1h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2v-3a1 1 0 0 0-1-1z"/>',
        isDisabled: true,
        onClick: function (event) {
          drawPlugin.merge(selectedFeatureIds)
          interactPlugin.clear()
        }
      },
      {
        id: 'deleteFeature',
        label: 'Delete feature',
        iconSvgContent:
          '<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
        isDisabled: true,
        onClick: function (event) {
          interactiveMap.toggleButtonState('geometryActions', 'hidden', false)
          drawPlugin.deleteFeature(selectedFeatureIds)
          interactPlugin.clear()
          interactiveMap.toggleButtonState('addPoint', 'disabled', false)
          interactiveMap.toggleButtonState('drawPolygon', 'disabled', false)
          interactiveMap.toggleButtonState('drawLine', 'disabled', false)
          interactiveMap.toggleButtonState('editShape', 'disabled', true)
          interactiveMap.toggleButtonState('splitShape', 'disabled', true)
          interactiveMap.toggleButtonState('mergeShapes', 'disabled', true)
          interactiveMap.toggleButtonState('deleteFeature', 'disabled', true)
        }
      }
    ]
  })
})

interactiveMap.on('datasets:ready', function () {
  // setTimeout(() => datasetsPlugin.setDatasetVisibility(false, { datasetId: 'field-parcels' }), 2000)
  // setTimeout(() => datasetsPlugin.setDatasetVisibility(true, { datasetId: 'field-parcels' }), 4000)
})

// Ref to the selected features
let selectedFeatureIds = []

interactiveMap.on('draw:ready', function () {
  drawPlugin.addFeature({
    id: crypto.randomUUID(),
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [-2.9607395, 54.4290358] },
    properties: {
      symbol: 'pin',
      symbolBackgroundColor: { outdoor: '#1d70b8', dark: '#4c9ed9' },
      label: 'A pin'
    }
  })
  const squarePointId = crypto.randomUUID()
  drawPlugin.addFeature({
    id: squarePointId,
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [-2.9596434, 54.4296736] },
    properties: {
      symbol: 'square',
      symbolGraphic: 'M3 15H1V1h2v2h2V1h2v5h2V4h2v2h2V4h2v11H6V9H3v6z', // Historic monument
      symbolBackgroundColor: { outdoor: '#ca3535', dark: '#ffffff' },
      symbolForegroundColor: { outdoor: '#ffffff', dark: '#0b0c0c' },
      label: 'A square point'
    }
  })
  drawPlugin.addFeature({
    id: 'test1234',
    type: 'Feature',
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-2.8792962, 54.7095463],
          [-2.8773445, 54.7089363],
          [-2.8755615, 54.7080257],
          [-2.8750521, 54.7079797],
          [-2.8740651, 54.7079522],
          [-2.873476, 54.7086512],
          [-2.8739855, 54.7091846],
          [-2.8748292, 54.7098284],
          [-2.8752749, 54.7103526],
          [-2.876246, 54.710417],
          [-2.8765803, 54.7103342],
          [-2.8783315, 54.7105366],
          [-2.8784429, 54.7101319],
          [-2.8786499, 54.7099571],
          [-2.8791275, 54.7099112],
          [-2.8792962, 54.7095463]
        ],
        [
          [-2.8779654, 54.7097916],
          [-2.8768886, 54.7094843],
          [-2.8758538, 54.70942],
          [-2.8754081, 54.7096223],
          [-2.8754559, 54.7099442],
          [-2.8756947, 54.7102201],
          [-2.8761404, 54.7102569],
          [-2.8767236, 54.7101963],
          [-2.8774559, 54.7102606],
          [-2.8778698, 54.7101135],
          [-2.8779654, 54.7097916]
        ]
      ]
    },
    // geometry: { type: 'Polygon', coordinates: [[[-2.9406643378873127,54.918060570259456],[-2.9092219779267054,54.91564249172612],[-2.904350626383433,54.90329530000005],[-2.909664828067463,54.89540129642464],[-2.9225074821353587,54.88979816151294],[-2.937121536764323,54.88826989853317],[-2.95682836800691,54.88916139231736],[-2.965463945742613,54.898966521920045],[-2.966349646023133,54.910805898763385],[-2.9406643378873127,54.918060570259456]]] },
    stroke: 'rgba(0,112,60,1)',
    fill: 'rgba(0,112,60,0.2)',
    strokeWidth: 2
  })
  // drawPlugin.split('test1234', {
  //   snapLayers: ['OS/TopographicArea_1/Agricultural Land']
  // })
  // drawPlugin.newPolygon('test', {
  //   snapLayers: ['OS/TopographicArea_1/Agricultural Land']
  // })
  // drawPlugin.editFeature('test1234', {
  //   snapLayers: ['OS/TopographicArea_1/Agricultural Land']
  // })
})

interactiveMap.on('draw:started', function (event) {
  // console.log('draw:started')
  interactPlugin.disable()
})

interactiveMap.on('draw:editstart', function (event) {
  console.log('draw:editstart', event)
})

interactiveMap.on('draw:created', function (event) {
  console.log('draw:created', event)
  interactiveMap.toggleButtonState('geometryActions', 'hidden', false)
  interactPlugin.enable()
})

interactiveMap.on('draw:updated', function (event) {
  console.log('draw:updated', event)
})

interactiveMap.on('draw:edited', function (event) {
  // console.log('draw:edited', event)
  interactiveMap.toggleButtonState('geometryActions', 'hidden', false)
  interactPlugin.enable()
})

interactiveMap.on('draw:cancelled', function (event) {
  console.log('draw:cancelled', event)
  interactiveMap.toggleButtonState('geometryActions', 'hidden', false)
  interactPlugin.enable()
})

interactiveMap.on('interact:selectionchange', function (event) {
  // mergeShapes deliberately excludes points — merging is a polygon/line-only concept.
  // editShape and delete both apply to a point (edit_point relocates it; delete removes the
  // whole feature), so they share the wider layer list.
  const drawLayers = ['stroke-inactive.cold', 'fill-inactive.cold']
  const editableLayers = drawLayers.concat(['point-symbol.cold'])
  const deletableLayers = editableLayers
  const singleFeature = event.selectedFeatures.length === 1
  const anyFeature = event.selectedFeatures.length > 0
  const isDrawFeature =
    singleFeature && editableLayers.includes(event.selectedFeatures[0].layerId)
  const isPolygon =
    singleFeature && event.selectedFeatures[0].geometryType === 'Polygon'
  const allDrawFeatures =
    anyFeature &&
    event.selectedFeatures.every(function (f) {
      return drawLayers.includes(f.layerId)
    })
  const canDelete =
    anyFeature &&
    event.selectedFeatures.every(function (f) {
      return deletableLayers.includes(f.layerId)
    })
  const canMerge =
    allDrawFeatures && event.contiguous && event.selectedFeatures.length > 1
  selectedFeatureIds = event.selectedFeatures.map(function (f) {
    return f.featureId
  })
  interactiveMap.toggleButtonState('addPoint', 'disabled', !!anyFeature)
  interactiveMap.toggleButtonState('drawPolygon', 'disabled', !!anyFeature)
  interactiveMap.toggleButtonState('drawLine', 'disabled', !!anyFeature)
  interactiveMap.toggleButtonState('editShape', 'disabled', !isDrawFeature)
  interactiveMap.toggleButtonState('splitShape', 'disabled', !isPolygon)
  interactiveMap.toggleButtonState('mergeShapes', 'disabled', !canMerge)
  interactiveMap.toggleButtonState('deleteFeature', 'disabled', !canDelete)
})

interactiveMap.on('draw:split', function (event) {
  // console.log('draw:split', { originalFeatureId: event.originalFeatureId, newFeatures: event.featureCollection.features })

  // Delete the original polygon
  drawPlugin.deleteFeature([event.originalFeatureId])

  // Add the two new split features with IDs based on the original
  event.featureCollection.features.forEach(function (feature, index) {
    const newId = event.originalFeatureId + (index === 0 ? '-a' : '-b')
    drawPlugin.addFeature({
      id: newId,
      type: feature.type,
      geometry: feature.geometry,
      properties: feature.properties
    })
  })

  interactPlugin.clear()
})

interactiveMap.on('draw:merge', function (event) {
  // console.log('draw:merge', { originalFeatureIds: event.originalFeatureIds, feature: event.feature })

  // Delete the original polygons
  drawPlugin.deleteFeature(event.originalFeatureIds)

  // Add the single merged feature, keeping the first original's id
  drawPlugin.addFeature({
    id: event.originalFeatureIds[0],
    type: event.feature.type,
    geometry: event.feature.geometry,
    properties: event.feature.properties
  })
})

interactiveMap.on('interact:markerchange', function (event) {
  // console.log('interact:markerchange', event)
})

// Update selected feature
interactiveMap.on('search:match', function (event) {
  if (event.type !== 'parcel') {
    return
  }
  interactPlugin.selectFeature({
    idProperty: 'id',
    featureId: event.properties.ngc,
    layerId: 'linked-parcels'
  })
})

// Hide selected feature
interactiveMap.on('search:clear', function (event) {
  // console.log('Search clear')
})

interactiveMap.on('app:continue', function (payload) {
  console.log('app:continue')
  console.log(payload)
})
