// The OpenLayers engine package's version of ../importLayerAdapter.js: imports the adapter
// directly, so it's bundled with the plugin and no other engine is referenced
import LayerAdapter from './openlayersLayerAdapter.js'

/** @import { LayerAdapterConstructor } from '../../types.js' */

/** @returns {Promise<LayerAdapterConstructor>} */
export const importLayerAdapter = async () => LayerAdapter
