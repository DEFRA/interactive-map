// /plugins/interact/index.js

/**
 * @import { MarkerOptions, PluginDescriptor, PluginManifest } from '../../../src/types.js'
 */

/**
 * A map layer whose features can be selected.
 *
 * @typedef {Object} InteractLayerConfig
 *
 * @property {string} layerId
 * The map layer to enable selection on. For the datasets plugin, use the dataset ID, or the sublayer
 * ID for datasets with sublayers. See {@link finding-layer-ids Finding layer IDs}.
 *
 * @property {string} [idProperty]
 * Property used as the feature's unique identifier. If omitted, features are matched by index.
 *
 * @property {string} [labelProperty]
 * Property used as the feature's label in the keyboard-accessible listbox. Required for features to
 * appear in keyboard navigation.
 *
 * @property {string} [selectedStroke]
 * Selection stroke colour for this layer. Defaults to `MapStyleConfig.selectedColor`.
 *
 * @property {string} [selectedFill]
 * Selection fill colour for this layer. Defaults to `transparent`.
 *
 * @property {number} [selectedStrokeWidth]
 * Selection stroke width for this layer. Defaults to `3`.
 *
 * @property {string} [activeStroke]
 * Keyboard cursor ring colour for this layer. Defaults to `MapStyleConfig.activeColor`.
 */

/**
 * Options for the interact plugin. Also accepted by `enable()`, to override them for a session.
 *
 * @typedef {Object} InteractPluginOptions
 *
 * @property {Array<'selectMarker' | 'selectFeature' | 'placeMarker'>} [interactionModes=['selectMarker']]
 * Which interactions are active when the user clicks the map. They're always processed in the order
 * marker selection, feature selection, place marker. Values can be combined freely.
 *
 * @property {InteractLayerConfig[]} [layers=[]]
 * The layers whose features can be selected. Each entry says which layer to watch and how to identify
 * its features.
 *
 * @property {boolean} [multiSelect=false]
 * When `true`, selecting more features adds them to the selection instead of replacing it.
 *
 * @property {boolean} [contiguous=false]
 * With `multiSelect`, keeps the selected features touching each other. Selecting a feature that
 * doesn't touch the selection starts a new selection with it. Unselecting one that joins two parts
 * keeps only the part connected to the first selected feature.
 *
 * @property {boolean} [deselectOnClickOutside=false]
 * When `true`, clicking outside any selectable feature clears the selection.
 *
 * @property {number} [tolerance=10]
 * Click detection radius in pixels for line features. Polygons and symbols use exact hit detection.
 *
 * @property {boolean} [touchTarget=true]
 * When `false`, touch users tap features directly instead of using the crosshair and Select button.
 * Only turn it off when the features are at least 44×44 CSS pixels at the zoom levels used.
 *
 * @property {boolean} [closeOnAction=true]
 * When `true`, the app closes after the user clicks Done or Cancel.
 *
 * @property {MarkerOptions} [marker]
 * Appearance of the location marker. When not set, it inherits from the constructor's `symbolDefaults`.
 *
 * @property {boolean} [debug]
 * When `true`, lets you query the map and inspect layer names in the browser console. It logs the
 * features under each click. See {@link finding-layer-ids Finding layer IDs}.
 *
 * @property {Partial<PluginManifest>} [manifest]
 * Overrides for the plugin's buttons, panels and controls, matched by `id`. See
 * {@link PluginDescriptor.manifest}.
 */

/**
 * Identifies a feature to select or unselect.
 *
 * @typedef {Object} InteractFeatureInfo
 *
 * @property {string} featureId
 * The feature's identifier value.
 *
 * @property {string} [layerId]
 * The layer the feature belongs to.
 *
 * @property {string} [idProperty]
 * The property used as the identifier.
 */

/**
 * The interact plugin's methods, available on the plugin once the map is ready.
 *
 * @typedef {Object} InteractPluginMethods
 *
 * @property {(options?: InteractPluginOptions) => void} enable
 * Enable interaction. Shows the action buttons and turns on feature selection or marker placement.
 * Any options given override the factory options for this session.
 *
 * @property {() => void} disable
 * Disable interaction. Hides the action buttons and turns interactions off.
 *
 * @property {() => void} clear
 * Clear all selected features and markers, and remove the location marker.
 *
 * @property {(featureInfo: InteractFeatureInfo) => void} selectFeature
 * Select a feature. Without `multiSelect`, it replaces the current selection.
 *
 * @property {(featureInfo: InteractFeatureInfo) => void} unselectFeature
 * Unselect a feature.
 *
 * @property {(markerId: string) => void} selectMarker
 * Select a marker. Has no effect if it's already selected.
 *
 * @property {(markerId: string) => void} unselectMarker
 * Unselect a marker. Has no effect if it isn't selected.
 */

/**
 * The interact plugin. Its methods are added once the map is ready.
 *
 * @typedef {PluginDescriptor & InteractPluginMethods} InteractPlugin
 */

/**
 * Creates the interact plugin, which lets users select map features, select markers, or place a
 * location marker.
 *
 * @param {InteractPluginOptions} [options]
 * @returns {InteractPlugin}
 */
export default function createPlugin(options = {}) {
  // Cast: the methods are added when the map is ready (see PluginInits.jsx)
  return /** @type {InteractPlugin} */ ({
    ...options,
    // Fixed props
    id: 'interact',
    load: async () => {
      const module = (
        await import(
          /* webpackChunkName: "im-interact-plugin" */ './manifest.js'
        )
      ).manifest
      return module
    }
  })
}
