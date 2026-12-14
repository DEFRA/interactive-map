const terms = {
  keys: {
    fz2: 'FZ2',
    fz3: 'FZ3',
    fzCC: 'FZCC',
    fzNoData: 'FZNODATA'
  },
  labels: {
    datasets: 'Datasets',
    floodZones: 'Flood zones',
    surfaceWater: 'Surface water',
    none: 'None',
    surfaceWaterDepthInMillimetres: 'Surface water depth in millimetres',
    floodZone2: 'Flood zone 2',
    floodZone3: 'Flood zone 3',
    floodZone2PresentDay: 'Flood zone 2 (present day)',
    floodZone3PresentDay: 'Flood zone 3 (present day)',
    timeframe: 'Timeframe',
    noData: 'Climate change data unavailable',
    climateChange: 'Climate change',
    floodZoneClimateChange: '2070 to 2125',
    surfaceWaterClimateChange: '2061 to 2125',
    presentDay: 'Present day',
    mapFeatures: 'Map features',
    depth: 'Depth in millimetres',
    annualLikelihood: 'Annual likelihood of flooding',
    aep: 'Annual exceedance probability (AEP)',
    waterStorage: 'Water storage',
    floodDefence: 'Flood defence',
    mainRivers: 'Main rivers',
    drawMenuTitle: 'Add or edit a location boundary',
    addPolygon: 'Add polygon',
    addSquare: 'Add square',
    uploadShape: 'Upload a boundary',
    editShape: 'Edit shape',
    deleteShape: 'Delete shape',
    getInfo: 'Get info'
  },
  chance: {
    rsHigh: 'Rivers and sea 1 in 30',
    rsMedium: 'Rivers 1 in 100, Sea 1 in 200',
    rsLow: 'Rivers and sea 1 in 1000',
    swHigh: '1 in 30',
    swMedium: '1 in 100',
    swLow: '1 in 1000'
  },
  depth: {
    depthAll: 'All depths',
    extentsFull: 'Full extent of flooding',
    extentsOver150: 'Extent over 150mm',
    extentsOver300: 'Extent over 300mm',
    extentsOver600: 'Extent over 600mm',
    extentsOver900: 'Extent over 900mm',
    extentsOver1200: 'Extent over 1200mm',
    extentsOver2300: 'Extent over 2300mm',
    depthOverZero: 'Below 150mm',
    depthOver150: '150 to 300mm',
    depthOver300: '300 to 600mm',
    depthOver600: '600 to 900mm',
    depthOver900: '900 to 1200mm',
    depthOver1200: '1200 to 2300mm',
    depthOver2300: 'Over 2300mm'
  },
  likelihoodchance: {
    rsHigh:
      '<p class="govuk-body-s">3.3% (1 in 30)</br>chance of flooding each year</p>',
    rsMedium:
      '<p class="govuk-body-s">Rivers 1% (1 in 100)</br>Sea 0.5% (1 in 200)</br>chance of flooding each year</p>',
    rsLow:
      '<p class="govuk-body-s">0.1% (1 in 1000)</br>chance of flooding each year</p>',
    swHigh: '3.3% (1 in 30)</br>chance of flooding each year',
    swMedium: '1% (1 in 100)</br>chance of flooding each year',
    swLow: '0.1% (1 in 1000)</br>chance of flooding each year'
  }
}

export { terms }
