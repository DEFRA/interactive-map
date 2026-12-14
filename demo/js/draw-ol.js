// InteractiveMap with OpenLayers provider and draw plugin
import InteractiveMap from '../../src/index.js'
import {
  vtsMapStyles27700,
  ngdMapStyles27700,
  apgbAerialStyle
} from './mapStyles.js'
import { transformGeocodeRequest, transformVtsRequest27700 } from './auth.js'
// Providers
import openLayersProvider from '/providers/openlayers/src/index.js'
import openNamesProvider from '/providers/open-names/src/index.js'
// Plugins
import mapStylesPlugin from '/plugins/map-styles/src/index.js'
import createDrawPlugin from '/plugins/draw/src/index.js'
import searchPlugin from '/plugins/search/src/index.js'
import createInteractPlugin from '/plugins/interact/src/index.js'

const interactPlugin = createInteractPlugin({
  // layers: [{
  //   layerId: 'OS/NGD/lnd_fts_land/Arable Or Grazing Land'
  // }],
  layers: [
    {
      layerId: 'draw',
      labelProperty: 'label'
    },
    {
      layerId: 'OS/TopographicArea_1/Agricultural Land',
      idProperty: 'TOID'
    }
  ],
  interactionModes: ['selectMarker', 'selectFeature'],
  multiSelect: true,
  contiguous: false,
  deselectOnClickOutside: true
  // debug: true
})

// Rough approximation of the England/Wales border as a line of easting —
// good enough for a demo, not for anything that actually needs to be accurate.
const WALES_BORDER_EASTING = 337300

const getAllCoordinates = (coordinates) => {
  // A Point's coordinates are a single [easting, northing] pair, not a list of pairs like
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
    ([lng]) => lng > WALES_BORDER_EASTING
  )

const drawPlugin = createDrawPlugin({
  snapLayers: [
    'OS/TopographicArea_1/Agricultural Land',
    'OS/TopographicLine/Building Outline'
  ],
  snapMinZoom: 15,
  onGeometryPreview: (event) => ({
    valid: isEastOfWalesBorder(event.feature.geometry),
    reason: 'Points must be placed east of the England/Wales border'
  }),
  onGeometryChange: (event) => ({
    valid: isEastOfWalesBorder(event.feature.geometry),
    reason: 'Shapes must be east of the England/Wales border'
  })
})

const interactiveMap = new InteractiveMap('map', {
  behaviour: 'hybrid',
  mapProvider: openLayersProvider({
    zoomAlignment: 'world'
  }),
  reverseGeocodeProvider: openNamesProvider({
    url: process.env.OS_NEAREST_URL,
    transformRequest: transformGeocodeRequest
  }),
  mapLabel: 'Map for drawing shapes (OpenLayers)',
  minZoom: 6,
  maxZoom: 22,
  autoColorScheme: true,
  // center: [337584, 504538],
  bounds: [337026, 502831, 338514, 505488],
  // zoom: 14,
  containerHeight: '650px',
  transformRequest: transformVtsRequest27700,
  enableZoomControls: true,
  // readMapText: true,
  plugins: [
    searchPlugin({
      transformRequest: transformGeocodeRequest,
      osNamesURL: process.env.OS_NAMES_URL,
      width: '300px',
      showMarker: false
    }),
    mapStylesPlugin({
      mapStyles: [...vtsMapStyles27700, apgbAerialStyle] // ngdMapStyles27700
    }),
    interactPlugin,
    drawPlugin
  ]
})

interactiveMap.on('app:ready', function (e) {
  // app ready
})

interactiveMap.on('map:ready', function (e) {
  interactPlugin.enable()
  interactiveMap.addButton('geometryActions', {
    label: 'Draw tools',
    mobile: { slot: 'top-middle', order: 3 },
    tablet: { slot: 'top-middle', order: 3 },
    desktop: { slot: 'top-middle', order: 3 },
    menuItems: [
      {
        id: 'addPoint',
        label: 'Add point',
        iconSvgContent:
          '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
        onClick: function (e) {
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
        onClick: function (e) {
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
        onClick: function (e) {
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
        onClick: function (e) {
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
        onClick: function (e) {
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
        onClick: function (e) {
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
        onClick: function (e) {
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

let selectedFeatureIds = []

interactiveMap.on('draw:ready', function () {
  drawPlugin.addFeature({
    id: crypto.randomUUID(),
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [337770, 504159.5] },
    properties: {
      label: 'Monument',
      symbol: 'pin',
      symbolBackgroundColor: { outdoor: '#1d70b8', dark: '#4c9ed9' }
    }
  })
  const squarePointId = crypto.randomUUID()
  drawPlugin.addFeature({
    id: squarePointId,
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [337841, 504230.5] },
    properties: {
      label: 'Castle',
      symbol: 'square',
      symbolGraphic: 'M3 15H1V1h2v2h2V1h2v5h2V4h2v2h2V4h2v11H6V9H3v6z', // Historic monument
      symbolBackgroundColor: { outdoor: '#ca3535', dark: '#ffffff' },
      symbolForegroundColor: { outdoor: '#ffffff', dark: '#0b0c0c' }
    }
  })
  // drawPlugin.addFeature({
  //   id: 'test1234',
  //   type: 'Feature',
  //   geometry: {'type':'Polygon','coordinates':[[[337612,504612],[337592,504595],[337575,504583],[337570,504582],[337560,504582],[337554,504590],[337559,504596],[337568,504604],[337572,504610],[337582,504611],[337585,504610],[337602,504612],[337603,504607],[337605,504605],[337609,504605],[337612,504612]],[[337598,504609],[337587,504605],[337577,504605],[337572,504607],[337573,504610],[337575,504613],[337580,504613],[337586,504612],[337593,504613],[337597,504611],[337598,504609]]]},
  //   stroke: 'rgba(0,112,60,1)',
  //   fill: 'rgba(0,112,60,0.2)',
  //   strokeWidth: 2
  // })
  // drawPlugin.editFeature('test1234')
})

interactiveMap.on('draw:started', function (e) {
  // console.log('draw:started')
  interactPlugin.disable()
})

interactiveMap.on('draw:editstart', function (e) {
  console.log('draw:editstart', e)
})

interactiveMap.on('draw:created', function (e) {
  console.log('draw:created', e)
  interactiveMap.toggleButtonState('geometryActions', 'hidden', false)
  interactPlugin.enable()
})

interactiveMap.on('draw:updated', function (e) {
  console.log('draw:updated', e)
})

interactiveMap.on('draw:edited', function (e) {
  console.log('draw:edited', e)
  interactiveMap.toggleButtonState('geometryActions', 'hidden', false)
  interactPlugin.enable()
})

interactiveMap.on('draw:cancelled', function (e) {
  console.log('draw:cancelled', e)
  interactiveMap.toggleButtonState('geometryActions', 'hidden', false)
  interactPlugin.enable()
})

interactiveMap.on('draw:split', function (e) {
  // Delete the original polygon
  drawPlugin.deleteFeature([e.originalFeatureId])

  // Add the two new split features with IDs based on the original
  e.featureCollection.features.forEach(function (feature, index) {
    const newId = e.originalFeatureId + (index === 0 ? '-a' : '-b')
    drawPlugin.addFeature({
      id: newId,
      type: feature.type,
      geometry: feature.geometry,
      properties: feature.properties
    })
  })

  interactPlugin.clear()
})

interactiveMap.on('draw:merge', function (e) {
  // Delete the original polygons
  drawPlugin.deleteFeature(e.originalFeatureIds)

  // Add the single merged feature, keeping the first original's id
  drawPlugin.addFeature({
    id: e.originalFeatureIds[0],
    type: e.feature.type,
    geometry: e.feature.geometry,
    properties: e.feature.properties
  })
})

interactiveMap.on('interact:selectionchange', function (e) {
  const singleFeature = e.selectedFeatures.length === 1
  const anyFeature = e.selectedFeatures.length > 0
  const isDrawFeature =
    singleFeature && e.selectedFeatures[0].layerId === 'draw'
  const isPolygon =
    singleFeature && e.selectedFeatures[0].geometryType === 'Polygon'
  const allDrawFeatures =
    anyFeature &&
    e.selectedFeatures.every(function (f) {
      return f.layerId === 'draw'
    })
  const canMerge =
    allDrawFeatures && e.contiguous && e.selectedFeatures.length > 1
  selectedFeatureIds = e.selectedFeatures.map(function (f) {
    return f.featureId
  })
  interactiveMap.toggleButtonState('addPoint', 'disabled', !!anyFeature)
  interactiveMap.toggleButtonState('drawPolygon', 'disabled', !!anyFeature)
  interactiveMap.toggleButtonState('drawLine', 'disabled', !!anyFeature)
  interactiveMap.toggleButtonState('editShape', 'disabled', !isDrawFeature)
  interactiveMap.toggleButtonState('splitShape', 'disabled', !isPolygon)
  interactiveMap.toggleButtonState('mergeShapes', 'disabled', !canMerge)
  interactiveMap.toggleButtonState(
    'deleteFeature',
    'disabled',
    !allDrawFeatures
  )
})

interactiveMap.on('interact:markerchange', function (e) {
  // console.log('interact:markerchange', e)
})
