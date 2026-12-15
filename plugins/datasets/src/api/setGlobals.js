import { logger } from '../../../../src/services/logger.js'

/**
 * @import { DatasetsApiContext, DatasetsGlobals } from '../types.js'
 */

/**
 * Set state that applies across all datasets. Currently only `opacityMode`, which sets how
 * the global opacity and each dataset's opacity combine:
 *
 * - `'dataset'`: each dataset uses its own `style.opacity`, and the global opacity is ignored
 * - `'global'`: every dataset uses the global opacity, ignoring their own
 * - `'multiply'`: each dataset's opacity is multiplied by the global opacity
 *
 * An invalid `opacityMode` is ignored, with a warning.
 *
 * @param {DatasetsApiContext} context - Supplied by the map: callers don't pass it.
 * @param {Object} values - The state to set.
 * @param {'dataset' | 'global' | 'multiply'} values.opacityMode - How the global opacity and each dataset's opacity combine.
 */
export const setGlobals = ({ pluginState: { dispatch } }, values) => {
  const { opacityMode } = values
  /** @type {{ opacityMode?: DatasetsGlobals['opacityMode'] }} */
  const payload = {}
  let valuesSet = false
  if (opacityMode) {
    if (!['dataset', 'global', 'multiply'].includes(opacityMode)) {
      logger.warn(
        `Ignoring invalid opacityMode: ${opacityMode}. Must be one of 'dataset', 'global' or 'multiply'.`
      )
    } else {
      valuesSet = true
      payload.opacityMode = opacityMode
    }
  }

  if (valuesSet) {
    dispatch({ type: 'SET_GLOBAL_STATE', payload })
  } else {
    logger.warn('setGlobals: requires a valid value for opacityMode to be set')
  }
}
