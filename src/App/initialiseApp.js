import { createRoot } from 'react-dom/client'
import { EVENTS as events } from '../config/events.js'
import { defaultAppConfig } from '../config/appConfig.js'
import { createButtonRegistry } from './registry/buttonRegistry.js'
import { createPanelRegistry } from './registry/panelRegistry.js'
import { createControlRegistry } from './registry/controlRegistry.js'
import { createPluginRegistry } from './registry/pluginRegistry.js'
import { createKeyboardShortcutRegistry } from './registry/keyboardShortcutRegistry.js'
import { createSpatialListRegistry } from './registry/spatialListRegistry.js'
import { mergeManifests } from './registry/mergeManifests.js'
import { App } from './App.jsx'

/**
 * @import { Root } from 'react-dom/client'
 * @import { ButtonRegistry, ControlRegistry, EventBus, InitialiseAppOptions, KeyboardShortcutRegistry, MapProvider,
 *   PanelRegistry, PluginInstance, PluginRegistry, RegisteredPlugin, SpatialListRegistry } from '../types.js'
 */

/**
 * The registries of one map. They are kept for the map's root element, so they persist when the app is
 * closed and opened again.
 *
 * @typedef {Object} AppRegistries
 * @property {ButtonRegistry} buttonRegistry
 * @property {PanelRegistry} panelRegistry
 * @property {ControlRegistry} controlRegistry
 * @property {PluginRegistry} pluginRegistry
 * @property {KeyboardShortcutRegistry} keyboardShortcutRegistry
 * @property {SpatialListRegistry} spatialListRegistry
 */

/**
 * What initialiseApp returns. InteractiveMap takes `_root` off it and copies the rest onto itself, apart from
 * the event bus methods, which it has already.
 *
 * @typedef {Object} AppInstance
 * @property {Root} [_root] - the React root
 * @property {EventBus['on']} on
 * @property {EventBus['off']} off
 * @property {EventBus['emit']} emit
 * @property {() => void} unmount - unmounts the app and destroys the map
 */

/** @type {WeakMap<HTMLElement, Root>} */
const rootMap = new WeakMap()
/** @type {WeakMap<HTMLElement, MapProvider>} */
const mapProviderMap = new WeakMap()
/** @type {WeakMap<HTMLElement, AppRegistries>} */
const registryMap = new WeakMap()

/**
 * @param {HTMLElement} rootElement
 * @param {EventBus} eventBus
 * @returns {AppRegistries}
 */
const getOrCreateRegistries = (rootElement, eventBus) => {
  let registries = registryMap.get(rootElement)
  if (!registries) {
    const buttonRegistry = createButtonRegistry()
    const panelRegistry = createPanelRegistry()
    const controlRegistry = createControlRegistry()
    const keyboardShortcutRegistry = createKeyboardShortcutRegistry()
    const spatialListRegistry = createSpatialListRegistry({ eventBus })
    const pluginRegistry = createPluginRegistry({
      registerButton: buttonRegistry.registerButton,
      registerPanel: panelRegistry.registerPanel,
      registerControl: controlRegistry.registerControl,
      registerKeyboardShortcut:
        keyboardShortcutRegistry.registerKeyboardShortcut
    })

    registries = {
      buttonRegistry,
      panelRegistry,
      controlRegistry,
      pluginRegistry,
      keyboardShortcutRegistry,
      spatialListRegistry
    }
    registryMap.set(rootElement, registries)
  }
  return registries
}

/**
 * Loads each plugin and registers it with its manifest overrides applied.
 *
 * @param {PluginInstance[]} plugins
 * @param {(plugin: RegisteredPlugin) => void} registerPlugin
 * @returns {Promise<void>}
 */
const loadPlugins = async (plugins, registerPlugin) => {
  for (const plugin of plugins) {
    if (typeof plugin.load === 'function') {
      const module = await plugin.load() // NOSONAR: Await inside a for loop is fine, parent function is async
      const {
        id: pluginId,
        load,
        manifest: overrideManifest,
        ...config
      } = plugin
      const { InitComponent, api, reducer, ...baseManifest } = module

      // Merge runtime overrides with module manifest
      const manifest = mergeManifests(baseManifest, overrideManifest)

      registerPlugin({
        id: pluginId,
        InitComponent,
        api,
        reducer,
        config,
        manifest,
        _originalPlugin: plugin
      })
    }
  }
}

/**
 * Renders the app into the root element, reusing the map provider, registries and React root from an
 * earlier open of the same map.
 *
 * @param {HTMLElement} rootElement
 * @param {InitialiseAppOptions} options
 * @returns {Promise<AppInstance>}
 */
export async function initialiseApp(
  rootElement,
  {
    MapProvider: MapProviderClass,
    mapProviderConfig,
    mapFramework,
    plugins = [],
    ...restProps
  }
) {
  const { eventBus } = restProps

  // Reuse or create mapProvider
  let mapProvider = mapProviderMap.get(rootElement)
  if (!mapProvider) {
    mapProvider = new MapProviderClass({
      mapFramework,
      mapProviderConfig,
      events,
      eventBus
    })
    mapProviderMap.set(rootElement, mapProvider)
  }

  // Reuse or create registries (persist across app open/close cycles)
  const {
    buttonRegistry,
    panelRegistry,
    controlRegistry,
    pluginRegistry,
    keyboardShortcutRegistry,
    spatialListRegistry
  } = getOrCreateRegistries(rootElement, eventBus)
  const { registerPlugin } = pluginRegistry

  // Register provider-supported shortcuts
  if (mapProvider.capabilities?.supportedShortcuts) {
    keyboardShortcutRegistry.setProviderSupportedShortcuts(
      mapProvider.capabilities.supportedShortcuts
    )
  }

  // Clear previous plugins (but keep runtime additions)
  pluginRegistry.clear()

  // Register default appConfig as a plugin
  registerPlugin({
    id: 'appConfig',
    manifest: defaultAppConfig
  })

  // Create root if not already present
  let root = rootMap.get(rootElement)
  if (!root) {
    root = createRoot(rootElement)
    rootMap.set(rootElement, root)
  }

  /** @type {AppInstance} */
  const appInstance = {
    _root: root,

    // Direct references instead of bound functions for easier testing
    on: eventBus.on,
    off: eventBus.off,
    emit: eventBus.emit,

    unmount() {
      root.unmount()
      rootMap.delete(rootElement)
      mapProvider.destroyMap?.()
      mapProviderMap.delete(rootElement)
      pluginRegistry.clear()
    }
  }

  // Load plugins
  await loadPlugins(plugins, registerPlugin)

  root.render(
    <App
      {...restProps}
      buttonRegistry={buttonRegistry}
      panelRegistry={panelRegistry}
      controlRegistry={controlRegistry}
      pluginRegistry={pluginRegistry}
      keyboardShortcutRegistry={keyboardShortcutRegistry}
      spatialListRegistry={spatialListRegistry}
      mapProvider={mapProvider}
    />
  )

  return appInstance
}
