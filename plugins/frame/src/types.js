// Type definitions shared by the frame plugin's files. Public types are in index.js.

/**
 * @import { RefObject } from 'react'
 * @import { CallbackContext, MapProvider, PluginConfig, PluginContext, PluginState } from '../../../src/types.js'
 * @import { OverriddenFitToBounds } from '../../../src/App/hooks/useMapProviderOverrides.js'
 * @import { FrameConfig } from './index.js'
 */

/**
 * The frame being shown: the defaults, the plugin options and the `addFrame` or `editFeature` config,
 * merged.
 *
 * @typedef {Object} ActiveFrame
 * @property {number} aspectRatio - the frame's width divided by its height
 * @property {string} mobileWidth
 * @property {string} tabletWidth
 * @property {string} desktopWidth
 * @property {string | number} [featureId] - the ID given to the framed area's feature
 * @property {[number, number, number, number] | null} [bounds] - set by `editFeature`: the bounds of
 *   the feature being edited, which the map is fitted to
 */

/**
 * The elements the frame component shares with the plugin's other components.
 *
 * @typedef {Object} FrameRefs
 * @property {RefObject<HTMLDivElement | null>} displayRef - the frame shown over the map
 */

/**
 * The values in the frame plugin's reducer state.
 *
 * @typedef {Object} FrameStateValues
 * @property {ActiveFrame | null} frame - the frame being shown, if any
 * @property {FrameRefs | null} frameRefs - set when the frame component mounts
 */

/**
 * The frame plugin's state.
 *
 * @typedef {PluginState & FrameStateValues} FramePluginState
 */

/**
 * The frame plugin's configuration.
 *
 * @typedef {PluginConfig & FrameConfig} FramePluginConfig
 */

/**
 * The map provider plugins receive, with fitToBounds overridden by the core (see useMapProviderOverrides.js)
 * so that it also accepts the boolean skipPaddingCalc.
 *
 * @typedef {MapProvider & { fitToBounds: OverriddenFitToBounds }} FrameMapProvider
 */

/**
 * The context the frame plugin's components receive.
 *
 * @typedef {PluginContext & {
 *   pluginState: FramePluginState,
 *   pluginConfig: FramePluginConfig,
 *   mapProvider: FrameMapProvider
 * }} FrameContext
 */

/**
 * The context the frame plugin's API methods receive.
 *
 * @typedef {FrameContext & { pluginId: string }} FrameApiContext
 */

/**
 * The context the frame plugin's button callbacks receive.
 *
 * @typedef {CallbackContext & {
 *   pluginState: FrameStateValues & { dispatch: FramePluginState['dispatch'] }
 * }} FrameCallbackContext
 */

export {}
