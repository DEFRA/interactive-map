// Type definitions for the draw plugin, outside its adapters. Types only: nothing is exported at runtime.

/** @import { Feature, GeoJsonProperties, Position } from 'geojson' */
/**
 * @import {
 *   CallbackContext, EventBus, MapProvider, MapStyleConfig, PluginAction, PluginConfig, PluginContext,
 *   PluginState, RegisteredButton, SymbolRegistry
 * } from '../../../src/types.js'
 */
/** @import { InterfaceType } from '../../../src/utils/detectInterfaceType.js' */
/**
 * @import {
 *   DrawGeometry, DrawPluginOptions, OnGeometryChange, OnGeometryFinish, OnGeometryPreview
 * } from './index.js'
 */
/** @import { GeometryChangePhase } from './adapterEvents.js' */

// ---------------------------------------------------------------------------------------------------
// Plugin state, config and context
// ---------------------------------------------------------------------------------------------------

/**
 * The status of the commit-level check (validation/commitChecks.js).
 *
 * @typedef {'idle' | 'pending' | 'valid' | 'invalid' | 'error'} CheckStatus
 */

/**
 * The draw plugin's reducer state (reducer.js).
 *
 * @typedef {Object} DrawStateValues
 * @property {string | null} mode - the active draw mode, e.g. `'draw_polygon'` or `'edit_vertex'`, or `null`
 * @property {string | null} action - the name of the current action, e.g. `'split'`
 * @property {boolean | undefined} actionValid - whether the current action can be completed
 * @property {Feature | null} feature - the feature as it was when the session started
 * @property {Feature | null} tempFeature - the feature with the session's changes
 * @property {number} selectedVertexIndex - the selected vertex, or -1
 * @property {number | null} numVertices - the number of placed or editable vertices
 * @property {CheckStatus} validationStatus - the status of the latest commit-level check
 * @property {boolean} canFinish - whether the shape can be finished (see canFinishCheck)
 * @property {boolean} checkSlow - whether the pending check has run for longer than SLOW_CHECK_MS
 * @property {boolean} holding - whether a finished shape is waiting on its check
 * @property {boolean} previewValid - the live validity of the shape being edited
 * @property {boolean} canAddPoint - whether a vertex can be placed at the crosshair
 * @property {boolean} snap - whether snapping is on
 * @property {boolean} hasSnapLayers - whether there are layers to snap to
 * @property {number} undoStackLength - the number of operations that can be undone
 */

/**
 * The draw plugin's state, as its components and API methods receive it.
 *
 * @typedef {PluginState & DrawStateValues} DrawPluginState
 */

/**
 * The draw plugin's configuration: the options given to the plugin.
 *
 * @typedef {PluginConfig & DrawPluginOptions} DrawPluginConfig
 */

/**
 * The map provider as the draw plugin uses it, with the draw adapter DrawInit adds once it has loaded.
 *
 * @typedef {MapProvider & { draw?: DrawAdapter | null }} DrawMapProvider
 */

/**
 * The map provider once the draw adapter is loaded, which is the case after the `draw:ready` event.
 *
 * @typedef {MapProvider & { draw: DrawAdapter }} DrawReadyMapProvider
 */

/**
 * The context the draw plugin's components and hooks receive.
 *
 * @typedef {PluginContext & {
 *   pluginState: DrawPluginState,
 *   pluginConfig: DrawPluginConfig,
 *   mapProvider: DrawMapProvider
 * }} DrawContext
 */

/**
 * The context the draw plugin's API methods receive: the plugin context plus the plugin's ID. The
 * methods are added after `draw:ready`, but some still check for the draw adapter, which is removed
 * when the plugin unmounts.
 *
 * @typedef {DrawContext & { pluginId: string }} DrawApiContext
 */

/**
 * The props of the draw plugin's InitComponent: the context, the plugin's buttons, and the functions
 * that enter and leave an application mode. The plugin has no menu items, so every entry is a button.
 *
 * @typedef {DrawContext & {
 *   buttonConfig: Record<string, RegisteredButton>,
 *   setApplicationMode: NonNullable<PluginContext['setApplicationMode']>,
 *   clearApplicationMode: NonNullable<PluginContext['clearApplicationMode']>
 * }} DrawInitProps
 */

/**
 * The context the draw plugin's button callbacks receive.
 *
 * @typedef {CallbackContext & {
 *   pluginState: DrawStateValues & { dispatch: (action: PluginAction) => void },
 *   pluginConfig: DrawPluginConfig
 * }} DrawCallbackContext
 */

// ---------------------------------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------------------------------

/**
 * A geometry as the validation rules read it. The adapters build these from their own feature types,
 * so only the members the rules read are required.
 *
 * @typedef {Object} CheckGeometry
 * @property {string} type - the GeoJSON geometry type
 * @property {unknown} [coordinates]
 */

/**
 * A GeoJSON feature, or a bare geometry, as the validation rules read it. The rules accept either
 * (see getGeometry in validation/rules.js).
 *
 * @typedef {Object} CheckFeature
 * @property {string} type - `'Feature'`, or the geometry type for a bare geometry
 * @property {CheckGeometry | null} [geometry] - the feature's geometry
 * @property {unknown} [coordinates] - a bare geometry's coordinates
 * @property {GeoJsonProperties} [properties]
 * @property {string | number} [id]
 */

/**
 * The context a geometry check runs with. It is spread into the event the user's callbacks receive.
 *
 * @typedef {Object} CheckContext
 * @property {GeometryChangePhase} [phase] - what stage of the draw or edit lifecycle this is
 * @property {string} [mode] - the active draw mode
 * @property {number} [vertexIndex] - the vertex placed, added, moved, inserted or deleted
 * @property {number} [numVertices] - the number of committed vertices
 * @property {unknown} [detail] - the value passed to recheckGeometry
 */

/**
 * A normalised check result (normaliseResult in validation/validateGeometry.js).
 *
 * @typedef {Object} ValidationResult
 * @property {boolean} valid
 * @property {string | null} [reason] - why the shape is invalid; `null` when no reason was given
 * @property {string} [announcement] - announced to screen readers in place of draw's own message
 * @property {boolean} [recheckOnFinish] - check the shape again when it is finished
 * @property {boolean} [reopen] - reopen a new shape in edit mode instead of creating it
 * @property {Record<string, unknown>} [properties] - merged into the finished shape's properties
 * @property {'rules' | 'callback'} [source] - who gave a failure: a built-in rule or the consumer
 */

/**
 * What a rule or callback can return, before normaliseResult. `true` and `undefined` mean valid, and
 * `false` means invalid with no reason.
 *
 * @typedef {ValidationResult | boolean | undefined} RawCheckResult
 */

/**
 * A built-in geometry rule (validation/rules.js).
 *
 * @callback GeometryRule
 * @param {CheckFeature} feature - the feature or geometry to check
 * @param {CheckContext} [context]
 * @returns {ValidationResult}
 */

/**
 * The configuration of a geometry check: the built-in rules and the user's synchronous callback.
 *
 * @typedef {Object} ValidateConfig
 * @property {GeometryRule[]} [rules] - the built-in rules to run first
 * @property {OnGeometryPreview | null} [onGeometryPreview] - the user's synchronous callback
 */

/**
 * The signature of validateDisplayedGeometry, which createLiveStroke runs by default.
 *
 * @callback ValidateDisplayed
 * @param {CheckFeature} feature - the displayed feature
 * @param {CheckContext} [context]
 * @param {ValidateConfig} [config]
 * @returns {ValidationResult}
 */

/**
 * The PLACEMENT_BLOCKED adapter event payload (toPlacementBlocked in validation/validateGeometry.js).
 *
 * @typedef {Object} PlacementBlockedEvent
 * @property {CheckFeature} feature - the candidate feature that was refused
 * @property {string | null} reason
 * @property {'rules' | 'callback'} [source] - who refused it: a built-in rule or the consumer
 * @property {string} [announcement]
 * @property {'place'} phase
 * @property {string} mode
 * @property {number} vertexIndex
 */

/**
 * What a live validity driver is given on each rubber-band move or drag.
 *
 * @typedef {Object} LiveUpdate
 * @property {CheckFeature} feature - the displayed feature: the placed vertices plus the cursor
 * @property {CheckContext} [context] - validation context, e.g. `{ mode }`
 * @property {number} [numVertices] - the number of placed vertices
 * @property {OnGeometryPreview | null} [onGeometryPreview] - the user's synchronous callback
 */

/**
 * The live validity controller from validation/liveStroke.js (createLiveStroke). Written with method
 * syntax so that an adapter can declare a narrower update type.
 *
 * @typedef {{
 *   update(update: LiveUpdate): void,
 *   set(next: boolean, reason?: string | null): void,
 *   refresh(): void,
 *   destroy(): void
 * }} LiveStroke
 */

/**
 * The draw-mode live checks from validation/liveDrawChecks.js (createLiveDrawChecks). Written with
 * method syntax so that an adapter can declare a narrower update type.
 *
 * @typedef {{
 *   update(update: LiveUpdate): void,
 *   reset(): void,
 *   destroy(): void
 * }} LiveDrawChecks
 */

/**
 * A commit-level check state (validation/commitChecks.js).
 *
 * @typedef {Object} CheckState
 * @property {number} revision - increases with every check
 * @property {CheckStatus} status
 * @property {ValidationResult | null} result - `null` while idle or pending
 * @property {CheckFeature | null} feature - the feature checked
 * @property {CheckContext | null} context - the context it was checked with
 * @property {boolean} slow - whether the check has run for longer than SLOW_CHECK_MS
 * @property {boolean} afterPending - whether this result follows a slow pending state
 * @property {CheckStatus | null} lastResultStatus - the status of the last result from the consumer's
 *   callback, whatever its revision
 * @property {unknown} [error] - what a failed callback threw or rejected with
 */

/**
 * A commit-level check state as settle() receives it, before the revision and flags are added.
 *
 * @typedef {Object} CheckSettlement
 * @property {CheckStatus} status
 * @property {ValidationResult | null} result
 * @property {CheckFeature | null} feature
 * @property {CheckContext | null} context
 * @property {boolean} [slow]
 * @property {unknown} [error]
 */

/**
 * The consumer's commit-level callback: onGeometryChange, or onGeometryFinish when a shape is finished.
 *
 * @typedef {OnGeometryChange | OnGeometryFinish} ConsumerCheck
 */

/**
 * What CommitChecks.run() is given.
 *
 * @typedef {Object} CommitCheckRun
 * @property {CheckFeature} feature - the committed feature
 * @property {CheckContext} context - `{ phase, mode, vertexIndex }`
 * @property {ConsumerCheck | null} [consumerCheck] - the consumer's callback
 * @property {GeometryRule[]} [rules] - built-in rules, defaults to COMMIT_RULES
 */

/**
 * The commit-level check controller (createCommitChecks in validation/commitChecks.js).
 *
 * @typedef {Object} CommitChecks
 * @property {CheckState} state - the latest settled state
 * @property {(fn: ((state: CheckState) => void) | null) => void} setOnSettle
 * @property {string | undefined} heldId - the finished shape held for the latest check, if any
 * @property {(featureId: string) => void} hold
 * @property {() => void} release
 * @property {(params: CommitCheckRun) => void} run
 * @property {() => string | undefined} reset - ends the session, returning the id of a held shape
 */

/**
 * The undo stack (utils/undoStack.js).
 *
 * @template Op
 * @typedef {Object} UndoStack
 * @property {(operation: Op) => void} push
 * @property {() => Op | undefined} pop
 * @property {() => void} clear
 * @property {number} length
 */

/**
 * The colours and stroke width resolved for the current map style (utils/resolveColors.js).
 *
 * @typedef {Object} DrawColors
 * @property {string} editStroke
 * @property {string} editFill
 * @property {string} editVertex
 * @property {string} editMidpoint
 * @property {string} editActive
 * @property {string} editHalo
 * @property {string} invalidStroke
 * @property {string} splitValid
 * @property {string} splitInvalid
 * @property {string} shapeStroke
 * @property {number} strokeWidth
 * @property {string} shapeFill
 * @property {string} snapVertex
 * @property {string} snapEdge
 * @property {string | null} mapStyleId
 */

// ---------------------------------------------------------------------------------------------------
// Draw adapter
// ---------------------------------------------------------------------------------------------------

/**
 * The cross hair as the draw modes use it. Both the core cross hair state and the OpenLayers adapter's
 * cross hair type can be assigned to it.
 *
 * @typedef {Object} DrawCrossHair
 * @property {() => void} [fixAtCenter]
 * @property {() => void} [hide]
 * @property {() => void} [show]
 * @property {(() => void) | null} [activate] - set by the active draw mode
 */

/**
 * The options a draw adapter's changeMode() is given by the api entry points and events.js.
 *
 * @typedef {Object} ChangeModeOptions
 * @property {HTMLElement | null} [container] - the map viewport element
 * @property {string} [featureId] - the feature drawn or edited
 * @property {Record<string, unknown>} [properties] - properties of the feature drawn
 * @property {InterfaceType} [interfaceType]
 * @property {string} [addVertexButtonId]
 * @property {string} [deleteVertexButtonId]
 * @property {string} [undoButtonId]
 * @property {boolean} [isPanEnabled]
 * @property {number} [scale]
 * @property {DrawCrossHair} [crossHair]
 * @property {() => boolean} [getSnapEnabled]
 */

/**
 * A feature in draw's store. Draw's features have string IDs: the API methods take them as strings.
 *
 * @typedef {Feature & { id: string }} DrawFeature
 */

/**
 * A GEOMETRY_CHANGE payload for a committed change, which events.js checks.
 *
 * @typedef {Object} CommittedGeometryChange
 * @property {Feature} feature - the changed feature
 * @property {GeometryChangePhase} phase
 * @property {number} [vertexIndex]
 */

/**
 * A GEOMETRY_CHANGE payload for a live preview: the in-progress feature itself, which has no `phase`.
 *
 * @typedef {Feature & { phase?: undefined }} PreviewGeometryChange
 */

/**
 * The adapter events and their payloads (see ADAPTER_EVENTS in adapterEvents.js).
 *
 * @typedef {Object} AdapterEventMap
 * @property {DrawFeature} create - the feature that was drawn
 * @property {DrawFeature} editfinish - the feature after editing
 * @property {undefined} cancel
 * @property {{ index: number, numVertices: number }} vertexselection
 * @property {{ numVertices: number }} vertexchange
 * @property {number} undochange - the undo stack length
 * @property {DrawFeature} update - the feature after a vertex operation
 * @property {PreviewGeometryChange | CommittedGeometryChange} geometrychange
 * @property {{ interfaceType: InterfaceType }} interfacetypechange
 * @property {PlacementBlockedEvent} placementblocked
 * @property {{ valid: boolean, reason?: string | null }} validitychange
 * @property {{ canPlace: boolean, reason?: string | null }} canplacechange
 */

/** @typedef {{ vertices: Position[], midpoints: Position[] }} VertexItems */

/**
 * An item in edit_vertex's spatial list: a vertex, or a midpoint where a vertex can be inserted. `x` and
 * `y` are its screen position.
 *
 * @typedef {{ id: string, label: string, isMidpoint: boolean, x: number, y: number }} VertexListItem
 */

/**
 * What DrawInit passes to the draw adapter, through loadDrawAdapter.
 *
 * @typedef {Object} DrawAdapterOptions
 * @property {MapStyleConfig | null} [mapStyle] - the current map style
 * @property {string[]} [snapLayers] - the layers to snap to
 * @property {DrawPluginConfig} [pluginConfig]
 * @property {typeof import('../../../src/config/events.js').EVENTS} events - the app's event names
 * @property {EventBus} eventBus - the app's event bus
 * @property {SymbolRegistry} symbolRegistry
 */

/**
 * The draw adapter contract that both MaplibreDrawAdapter and OLDrawAdapter meet. The plugin layer
 * (events.js, the api entry points and the hooks) uses only these members.
 *
 * Written with method syntax, so that each adapter can declare narrower parameter types.
 *
 * `_commitValidator` and `_finishValidator` are not declared by the adapters: startCheckSession
 * (validation/commitChecks.js) sets them on the adapter instance.
 *
 * @typedef {{
 *   changeMode(name: string, options?: ChangeModeOptions): void,
 *   getMode(): string | null | undefined,
 *   setInterfaceType(type: InterfaceType): void,
 *   done(): void,
 *   cancel(): void,
 *   undo(): void,
 *   deleteVertex(): void,
 *   nudgeSelectedVertex(dx: number, dy: number, isLargeStep: boolean): void,
 *   getVertexItems(): VertexItems,
 *   selectVertex(index: number): void,
 *   insertVertexAtMidpoint(index: number): void,
 *   setGeometry(geometry: DrawGeometry): void,
 *   setCanFinish(canFinish: boolean): void,
 *   setInvalid(invalid: boolean): void,
 *   get(id: string): Feature | null | undefined,
 *   add(feature: Feature): void,
 *   setStyle(id: string, properties: Record<string, unknown>): void,
 *   delete(id: string | string[]): void,
 *   deleteAll(): void,
 *   setSnapEnabled(enabled: boolean): void,
 *   setSnapAvailable(available: boolean): void,
 *   setSnapLayers(layers?: string[] | null): void,
 *   isSnapEnabled(): boolean,
 *   setProperties(id: string, properties: Record<string, unknown>): void,
 *   setDrawingPreviewProperty(property: string, value: unknown): void,
 *   on<K extends keyof AdapterEventMap>(type: K, handler: (detail: AdapterEventMap[K]) => void): void,
 *   off<K extends keyof AdapterEventMap>(type: K, handler: (detail: AdapterEventMap[K]) => void): void,
 *   remove(): void,
 *   _previewValidator?: OnGeometryPreview | null,
 *   _commitValidator?: OnGeometryChange | null,
 *   _finishValidator?: OnGeometryFinish | null
 * }} DrawAdapter
 */

export {}
