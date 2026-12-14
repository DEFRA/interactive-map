import { useEffect } from 'react'

/**
 * @import { InteractLayerConfig } from '../index.js'
 * @import { InteractionMode, InteractMapProvider } from '../types.js'
 */

/**
 * Shows the pointer cursor over the selectable layers while feature selection is on.
 *
 * @param {InteractMapProvider} mapProvider
 * @param {boolean} enabled
 * @param {InteractionMode[] | null} interactionModes
 * @param {InteractLayerConfig[]} layers
 */
export const useHoverCursor = (
  mapProvider,
  enabled,
  interactionModes,
  layers
) => {
  useEffect(() => {
    const canSelect = enabled && interactionModes?.includes('selectFeature')
    const layerIds = canSelect ? layers.map((l) => l.layerId) : []
    mapProvider.setHoverCursor?.(layerIds)
    return () => {
      mapProvider.setHoverCursor?.([])
    }
  }, [enabled, interactionModes, layers])
}
