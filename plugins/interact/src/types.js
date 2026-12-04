// Type definitions for the interact plugin. Types only: nothing is exported at runtime.

/**
 * @import { RefObject } from 'react'
 * @import { Geometry } from 'geojson'
 * @import {
 *   CallbackContext, CrossHairState, MapFeature, MapProvider, MapState, MarkerOptions, MarkersState, PluginConfig,
 *   ButtonClickHandler, PluginAction, PluginContext, PluginState, RegisteredButton
 * } from '../../../src/types.js'
 * @import { InteractLayerConfig, InteractPluginOptions } from './index.js'
 */

/**
 * An interaction the plugin can process when the user clicks the map.
 *
 * @typedef {'selectMarker' | 'selectFeature' | 'placeMarker'} InteractionMode
 */

/**
 * A selected feature, as held in the plugin state.
 *
 * @typedef {Object} SelectedFeature
 * @property {string | number} featureId - the feature's identifier value
 * @property {string} [layerId] - the layer the feature belongs to (optional when selected through the API)
 * @property {string} [idProperty] - the property used as the identifier
 * @property {Record<string, unknown> | null} [properties] - the feature's properties
 * @property {Geometry} [geometry] - the feature's geometry
 */

/**
 * The feature the listbox's keyboard cursor is on. It's highlighted, but not selected.
 *
 * @typedef {Object} ListboxActiveFeature
 * @property {string | number} featureId
 * @property {string} layerId
 * @property {string} [idProperty]
 * @property {Geometry} [geometry]
 */

/**
 * The interact plugin's reducer state. `enable()` also adds the plugin options it was given.
 *
 * @typedef {Object} InteractStateValues
 * @property {boolean} enabled - whether interaction is enabled
 * @property {InteractLayerConfig[]} layers - the layers whose features can be selected
 * @property {MarkerOptions | null} marker - appearance of the location marker
 * @property {InteractionMode[] | null} interactionModes - the active interactions
 * @property {boolean} multiSelect - whether selecting adds to the selection
 * @property {boolean} [contiguous] - whether the selected features are kept touching each other
 * @property {boolean} deselectOnClickOutside - whether a click outside any feature clears the selection
 * @property {boolean} touchTarget - whether touch users select with the crosshair and Select button
 * @property {number} [tolerance] - click detection radius in pixels for line features
 * @property {boolean} [debug] - whether the features under each click are logged
 * @property {SelectedFeature[]} selectedFeatures - the selected features
 * @property {string[]} selectedMarkers - the ids of the selected markers
 * @property {boolean} closeOnAction - whether the app closes after Done or Cancel
 * @property {ListboxActiveFeature | null} listboxActiveItem - the feature the listbox's cursor is on
 * @property {boolean} listboxFocused - whether focus is in the listbox
 */

/**
 * The interact plugin's state, as its components and API methods receive it.
 *
 * @typedef {PluginState & InteractStateValues} InteractPluginState
 */

/**
 * The interact plugin's configuration: the options it was created with.
 *
 * @typedef {PluginConfig & Omit<InteractPluginOptions, 'manifest'>} InteractPluginConfig
 */

/**
 * The map provider, as the interact plugin uses it. `getFeatureGeometry` is only implemented by
 * some providers.
 *
 * @typedef {MapProvider & {
 *   getFeatureGeometry?: (layerId: string, featureId: string | number, idProperty?: string) => Geometry | null
 * }} InteractMapProvider
 */

/**
 * The cross hair, as the interact plugin uses it. The plugin only uses it once the map is ready, when
 * the core has attached its methods. `activate` is set by the plugin while it is enabled, and called
 * when the cross hair itself is clicked.
 *
 * @typedef {CrossHairState & Required<Pick<CrossHairState, 'fixAtCenter' | 'hide' | 'getDetail'>> & {
 *   activate?: (() => void) | null
 * }} InteractCrossHair
 */

/**
 * The markers state, as the interact plugin uses it. The plugin only adds and removes markers once
 * the map is ready, when the core has attached these methods.
 *
 * @typedef {MarkersState & Required<Pick<MarkersState, 'add' | 'remove'>>} InteractMarkers
 */

/**
 * The map state, as the interact plugin uses it.
 *
 * @typedef {Omit<MapState, 'crossHair' | 'markers'> & {
 *   crossHair: InteractCrossHair,
 *   markers: InteractMarkers
 * }} InteractMapState
 */

/**
 * The context the interact plugin's components, callbacks and API methods receive.
 *
 * @typedef {Omit<PluginContext, 'mapState' | 'mapProvider'> & {
 *   mapState: InteractMapState,
 *   mapProvider: InteractMapProvider,
 *   pluginState: InteractPluginState,
 *   pluginConfig: InteractPluginConfig
 * }} InteractContext
 */

/**
 * The context the interact plugin's API methods receive.
 *
 * @typedef {InteractContext & { pluginId: string }} InteractApiContext
 */

/**
 * The context the interact plugin's button callbacks, such as `hiddenWhen`, receive.
 *
 * @typedef {Omit<CallbackContext, 'pluginState'> & {
 *   pluginState: InteractStateValues & { dispatch: (action: PluginAction) => void }
 * }} InteractCallbackContext
 */

/**
 * The props of the interact plugin's InitComponent: the context plus the plugin's buttons. The
 * plugin has no menu items, so every entry is a button.
 *
 * @typedef {InteractContext & { buttonConfig: Record<string, RegisteredButton> }} InteractInitProps
 */

/**
 * A registered button whose click handler the plugin sets, and clears with `null`. The core only calls
 * `onClick` when it is a function.
 *
 * @typedef {Omit<RegisteredButton, 'onClick'> & { onClick?: ButtonClickHandler | null }} InteractButton
 */

/**
 * A map click, or the cross hair's position when the user selects at the target.
 *
 * @typedef {Object} InteractionEvent
 * @property {{ x: number, y: number }} point - container-relative pixel position
 * @property {[number, number]} coords - map coordinates
 */

/**
 * Processes a map click or a select at the cross hair.
 *
 * @typedef {(event: InteractionEvent) => void} HandleInteraction
 */

/**
 * A rendered feature matched to the layer config it belongs to.
 *
 * @typedef {{ feature: MapFeature, config: InteractLayerConfig }} FeatureMatch
 */

/**
 * A visible marker in the interact plugin's part of the spatial list.
 *
 * @typedef {Object} InteractMarkerItem
 * @property {string} id - the marker id
 * @property {string} label
 * @property {true} isMarker
 * @property {number} [x] - screen position, for assistive technology overlays
 * @property {number} [y]
 */

/**
 * A visible feature in the interact plugin's part of the spatial list. Only `id`, `label`, `x` and
 * `y` are shown; the rest is kept so the feature can be selected later.
 *
 * @typedef {Object} InteractFeatureItem
 * @property {string} id - the feature id as a string
 * @property {string} label
 * @property {false} isMarker
 * @property {number} [x] - screen position, for assistive technology overlays
 * @property {number} [y]
 * @property {string | number} featureId - the feature id as found on the feature
 * @property {string} layerId
 * @property {string} [idProperty]
 * @property {Geometry} geometry
 * @property {Record<string, unknown> | null} properties
 */

/**
 * An item in the interact plugin's part of the spatial list: a visible marker or feature.
 *
 * @typedef {InteractMarkerItem | InteractFeatureItem} InteractListItem
 */

/**
 * The listbox item the keyboard cursor is on: a marker, or a feature with its details.
 *
 * @typedef {{ id: string, isMarker: true } | ({
 *   id: string,
 *   isMarker: false,
 *   properties?: Record<string, unknown> | null
 * } & ListboxActiveFeature)} ListboxActiveRef
 */

/**
 * A ref holding the listbox item the keyboard cursor is on.
 *
 * @typedef {RefObject<ListboxActiveRef | null>} ListboxActiveItemRef
 */

export {}
