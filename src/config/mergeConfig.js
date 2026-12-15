import defaults from './defaults.js'

/** @import { InteractiveMapConfig, ResolvedConfig } from '../types.js' */

/**
 * Merges the consumer's options over the defaults. `mapViewParamKey` is the deprecated name of
 * `mapViewQueryParam`.
 *
 * @param {Partial<InteractiveMapConfig> & { id?: string, title?: string, mapViewParamKey?: string }} [userConfig]
 * @returns {ResolvedConfig}
 */
export const mergeConfig = (userConfig = {}) => {
  const { mapViewParamKey, ...restUser } = userConfig

  const config = {
    ...defaults,
    ...restUser
  }

  if (mapViewParamKey !== undefined) {
    console.warn(
      '[InteractiveMap] mapViewParamKey is deprecated — use mapViewQueryParam instead.'
    )
    config.mapViewQueryParam = mapViewParamKey
  }

  // mapOnly has no launcher button or history entry to exit back to, so an exit
  // button never makes sense there regardless of hasExitButton.
  if (config.behaviour === 'mapOnly' && config.hasExitButton) {
    console.warn(
      "[InteractiveMap] hasExitButton has no effect when behaviour is 'mapOnly' — there is nothing to exit to."
    )
    config.hasExitButton = false
  }

  return config
}
