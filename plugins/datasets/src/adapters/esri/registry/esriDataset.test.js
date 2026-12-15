import { EsriDataset } from './esriDataset.js'
import { datasetRegistry } from '../../../registry/datasetRegistry.js'

jest.mock('../../../registry/datasetRegistry.js')

const MAP_STYLE = { id: 'outdoor' }

describe('EsriDataset', () => {
  beforeEach(() => {
    datasetRegistry.attachMapStyle(MAP_STYLE)
    datasetRegistry.attachCreateDataset(
      (def) => new EsriDataset(def, datasetRegistry)
    )
    datasetRegistry.mockExtend({
      // applyLayerPaintProperties
      'esri-bare': { id: 'esri-bare', style: { stroke: null } },
      // esriGroupId — parent owns the id, child inherits it
      'esri-group': {
        id: 'esri-group',
        esriGroupId: 'group-123',
        sublayerIds: ['esri-child']
      },
      'esri-child': { id: 'esri-child', parentId: 'esri-group' },
      // useServerStyle
      'esri-server-style': { id: 'esri-server-style', esriUseServerStyle: true }
    })
  })

  // ─── applyLayerPaintProperties ──────────────────────────────────────────────

  describe('applyLayerPaintProperties', () => {
    it('adds both line-color and fill-color when the dataset has stroke and fill', () => {
      const ds = datasetRegistry.getDataset('land-covers-other')
      const paint = {}
      ds.applyLayerPaintProperties(paint)
      expect(paint['line-color']).toBe('#1565C0')
      expect(paint['fill-color']).toBe('rgba(0,0,255,0.1)')
    })

    it('does not add line-color or fill-color when the dataset has neither', () => {
      const ds = datasetRegistry.getDataset('esri-bare')
      const paint = {}
      ds.applyLayerPaintProperties(paint)
      expect(paint['line-color']).toBeUndefined()
      expect(paint['fill-color']).toBeUndefined()
    })
  })

  // ─── shared esriStyleLayerId ────────────────────────────────────────────────

  describe('sublayers sharing an esriStyleLayerId', () => {
    beforeEach(() => {
      datasetRegistry.mockExtend({
        'shared-parent': {
          id: 'shared-parent',
          visible: true,
          sublayerIds: ['shared-a', 'shared-b', 'shared-other']
        },
        'shared-a': {
          id: 'shared-a',
          parentId: 'shared-parent',
          visible: false,
          esriStyleLayerId: 'layer-1',
          style: { stroke: '#aa0000', fill: '#aa0001' }
        },
        'shared-b': {
          id: 'shared-b',
          parentId: 'shared-parent',
          visible: true,
          esriStyleLayerId: 'layer-1',
          style: { stroke: '#bb0000', fill: '#bb0001' }
        },
        'hidden-parent': {
          id: 'hidden-parent',
          visible: true,
          sublayerIds: ['hidden-a', 'hidden-b']
        },
        'hidden-a': {
          id: 'hidden-a',
          parentId: 'hidden-parent',
          visible: false,
          esriStyleLayerId: 'layer-3',
          style: { stroke: '#dd0000' }
        },
        'hidden-b': {
          id: 'hidden-b',
          parentId: 'hidden-parent',
          visible: false,
          esriStyleLayerId: 'layer-3',
          style: { stroke: '#ee0000' }
        },
        'shared-other': {
          id: 'shared-other',
          parentId: 'shared-parent',
          visible: true,
          esriStyleLayerId: 'layer-2',
          style: { stroke: '#cc0000', fill: '#cc0001' }
        }
      })
    })

    it('applies the paint of the visible sibling when this dataset is hidden', () => {
      const paint = {}
      datasetRegistry.getDataset('shared-a').applyLayerPaintProperties(paint)
      expect(paint['line-color']).toBe('#bb0000')
      expect(paint['fill-color']).toBe('#bb0001')
    })

    it('applies its own paint when visible', () => {
      const paint = {}
      datasetRegistry.getDataset('shared-b').applyLayerPaintProperties(paint)
      expect(paint['line-color']).toBe('#bb0000')
    })

    it('falls back to its own paint when no sibling is visible', () => {
      const paint = {}
      datasetRegistry.getDataset('hidden-a').applyLayerPaintProperties(paint)
      expect(paint['line-color']).toBe('#dd0000')
    })

    it('reports visible when a hidden dataset has a visible sibling with the same style layer', () => {
      expect(datasetRegistry.getDataset('shared-a').visibility).toBe('visible')
    })

    it('reports none when the dataset and all siblings with the same style layer are hidden', () => {
      expect(datasetRegistry.getDataset('hidden-a').visibility).toBe('none')
    })
  })

  describe('standalone dataset with an esriStyleLayerId', () => {
    beforeEach(() => {
      datasetRegistry.mockExtend({
        'solo-hidden': {
          id: 'solo-hidden',
          visible: false,
          esriStyleLayerId: 'layer-solo',
          style: { stroke: '#112233' }
        }
      })
    })

    it('has no siblings and keeps its own visibility', () => {
      const ds = datasetRegistry.getDataset('solo-hidden')
      expect(ds._siblingsWithSameEsriStyleLayerId).toEqual([])
      expect(ds.visibility).toBe('none')
    })

    it('applies its own paint', () => {
      const paint = {}
      datasetRegistry.getDataset('solo-hidden').applyLayerPaintProperties(paint)
      expect(paint['line-color']).toBe('#112233')
    })
  })

  // ─── esriGroupId ────────────────────────────────────────────────────────────

  describe('esriGroupId', () => {
    it('returns the esriGroupId from the dataset definition when set', () => {
      const ds = datasetRegistry.getDataset('esri-group')
      expect(ds.esriGroupId).toBe('group-123')
    })

    it('inherits esriGroupId from the parent when own esriGroupId is undefined', () => {
      const child = datasetRegistry.getDataset('esri-child')
      expect(child.esriGroupId).toBe('group-123')
    })

    it('returns undefined when esriGroupId is not set and there is no parent', () => {
      const ds = datasetRegistry.getDataset('esri-bare')
      expect(ds.esriGroupId).toBeUndefined()
    })
  })

  // ─── useServerStyle ─────────────────────────────────────────────────────────

  describe('useServerStyle', () => {
    it('returns true when esriUseServerStyle is true', () => {
      expect(
        datasetRegistry.getDataset('esri-server-style').useServerStyle
      ).toBe(true)
    })

    it('returns false when esriUseServerStyle is not set', () => {
      expect(
        datasetRegistry.getDataset('land-covers-other').useServerStyle
      ).toBe(false)
    })
  })

  // ─── keyVisibility ──────────────────────────────────────────────────────────

  describe('keyVisibility', () => {
    beforeEach(() => {
      datasetRegistry.mockExtend({
        'key-visible': { id: 'key-visible', showInKey: true, visible: true },
        'key-hidden': { id: 'key-hidden', showInKey: true, visible: false },
        'key-excluded': { id: 'key-excluded', showInKey: false, visible: true }
      })
    })

    it('returns true when the dataset is shown in the key and visible', () => {
      expect(datasetRegistry.getDataset('key-visible').keyVisibility).toBe(true)
    })

    it('returns false when the visible dataset is excluded from the key', () => {
      expect(datasetRegistry.getDataset('key-excluded').keyVisibility).toBe(
        false
      )
    })

    it('returns false when the key-visible dataset is hidden', () => {
      expect(datasetRegistry.getDataset('key-hidden').keyVisibility).toBe(false)
    })
  })

  // ─── renderer ───────────────────────────────────────────────────────────────

  describe('renderer', () => {
    beforeEach(() => {
      datasetRegistry.mockExtend({
        'fs-no-renderer': { id: 'fs-no-renderer', type: 'FeatureService' },
        'fs-with-renderer': {
          id: 'fs-with-renderer',
          type: 'FeatureService',
          style: {
            renderer: { type: 'simple', symbol: { type: 'simple-fill' } }
          }
        },
        'fs-with-color': {
          id: 'fs-with-color',
          type: 'FeatureService',
          style: {
            renderer: {
              type: 'simple',
              symbol: {
                color: { outdoor: '#ff0000', dark: '#ffffff' },
                outline: { color: { outdoor: '#000000', dark: '#888888' } }
              }
            }
          }
        },
        'non-feature-service': {
          id: 'non-feature-service',
          type: 'VectorTileService'
        }
      })
    })

    it('returns undefined for non-FeatureService datasets', () => {
      expect(
        datasetRegistry.getDataset('non-feature-service').renderer
      ).toBeUndefined()
    })

    it('returns undefined for FeatureService dataset with no renderer definition', () => {
      expect(
        datasetRegistry.getDataset('fs-no-renderer').renderer
      ).toBeUndefined()
    })

    it('returns cloned renderer object for dataset with renderer', () => {
      const ds = datasetRegistry.getDataset('fs-with-renderer')
      const renderer = ds.renderer
      expect(renderer).toEqual({
        type: 'simple',
        symbol: { type: 'simple-fill' }
      })
    })

    it('resolves symbol.color via getValueForStyle', () => {
      const ds = datasetRegistry.getDataset('fs-with-color')
      const renderer = ds.renderer
      expect(renderer.symbol.color).toBe('#ff0000')
    })

    it('resolves symbol.outline.color via getValueForStyle', () => {
      const ds = datasetRegistry.getDataset('fs-with-color')
      const renderer = ds.renderer
      expect(renderer.symbol.outline.color).toBe('#000000')
    })
  })
})
