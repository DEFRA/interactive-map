// /plugins/scale-bar/index.js
import './scaleBar.scss'

/**
 * @import { PluginDescriptor, PluginManifest } from '../../../src/types.js'
 */

/**
 * Options for the scale bar plugin.
 *
 * @typedef {Object} ScaleBarPluginOptions
 *
 * @property {'metric' | 'imperial'} [units='metric']
 * The unit system used to display the scale. `'metric'` shows metres and kilometres, `'imperial'`
 * shows feet and miles.
 *
 * @property {Partial<PluginManifest>} [manifest]
 * Overrides for the plugin's buttons, panels and controls, matched by `id`. See
 * {@link PluginDescriptor.manifest}.
 */

/**
 * Creates the scale bar plugin, which displays the current map scale and updates as the user zooms.
 * It has no methods.
 *
 * @param {ScaleBarPluginOptions} [options]
 * @returns {PluginDescriptor & ScaleBarPluginOptions}
 */
export default function createPlugin({ manifest, units = 'metric' } = {}) {
  return {
    id: 'scaleBar',
    manifest,
    units,
    load: async () => {
      const module = (
        await import(
          /* webpackChunkName: "im-scale-bar-plugin" */ './manifest.js'
        )
      ).manifest
      return module
    }
  }
}
