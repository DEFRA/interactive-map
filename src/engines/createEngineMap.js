import CoreInteractiveMap from '../InteractiveMap/InteractiveMap.js'

/** @import { InteractiveMapConfig, MapProviderDescriptor } from '../types.js' */

/**
 * The options an engine package's InteractiveMap takes: the core options, except `mapProvider`, which
 * the engine creates, plus `mapProviderOptions` for the engine's provider.
 *
 * @template O - The engine's provider settings.
 * @typedef {Partial<Omit<InteractiveMapConfig, 'mapProvider'>> & { mapProviderOptions?: O }} EngineMapOptions
 */

/**
 * An engine package's InteractiveMap class.
 *
 * @template O - The engine's provider settings.
 * @typedef {new (id: string, options?: EngineMapOptions<O>) => CoreInteractiveMap} EngineMapClass
 */

/**
 * Creates the InteractiveMap class for an engine package, which creates its own engine's
 * provider instead of taking one. Engine-specific provider settings are passed as
 * `mapProviderOptions`.
 *
 * @template O - The engine's provider settings.
 * @param {(options?: O) => MapProviderDescriptor} createProvider - The engine's provider factory.
 * @returns {EngineMapClass<O>} The engine's InteractiveMap class.
 */
export const createEngineMap = (createProvider) =>
  class InteractiveMap extends CoreInteractiveMap {
    /**
     * @param {string} id - The DOM element ID to mount the map into.
     * @param {EngineMapOptions<O>} [options={}] - InteractiveMap options, plus `mapProviderOptions` for
     *   the engine.
     */
    constructor(id, { mapProviderOptions, ...options } = {}) {
      super(id, { ...options, mapProvider: createProvider(mapProviderOptions) })
    }
  }
