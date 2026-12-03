import { getCommitChecks } from '../validation/commitChecks.js'
import { isCheckedMode } from '../utils/drawModes.js'

/**
 * @import { PluginContext } from '../../../../src/types.js'
 */

/**
 * Call `onGeometryChange` again for the current shape, unchanged, with phase `'recheck'`. Use it
 * when the answer may have changed without the shape changing, e.g. after the user chooses to ignore a
 * warning, or to retry a check that failed.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {any} [detail] - Passed to `onGeometryChange` as `event.detail`, e.g. to tell an ignored warning from a retry.
 * @returns {boolean} `false`, without doing anything, outside a draw or edit session, or before the shape has been checked.
 */
export const recheckGeometry = ({ mapProvider }, detail) => {
  const { draw } = mapProvider

  if (!draw) {
    return false
  }

  const mode = draw.getMode()
  const checks = getCommitChecks(draw)
  const { feature } = checks.state
  if (!isCheckedMode(mode) || !feature) {
    return false
  }

  const context = { phase: 'recheck', mode, ...(detail !== undefined && { detail }) }
  checks.run({ feature, context, consumerCheck: draw._commitValidator })
  return true
}
