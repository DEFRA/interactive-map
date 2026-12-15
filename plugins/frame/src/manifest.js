// /plugins/frame/manifest.js
import { initialState, actions } from './reducer.js'
import { FrameInit } from './FrameInit.jsx'
import { Frame } from './Frame.jsx'
import { addFrame } from './api/addFrame.js'
import { editFeature } from './api/editFeature.js'

/**
 * @import { ButtonDefinition, PluginManifest } from '../../../src/types.js'
 * @import { FrameCallbackContext } from './types.js'
 */

const buttonSlots = {
  mobile: { slot: 'actions', showLabel: true },
  tablet: { slot: 'actions', showLabel: true },
  desktop: { slot: 'actions', showLabel: true }
}

/** @type {PluginManifest} */
export const manifest = {
  reducer: {
    initialState,
    actions
  },

  InitComponent: FrameInit,

  controls: [
    {
      id: 'frame',
      label: 'Frame',
      mobile: {
        slot: 'middle'
      },
      tablet: {
        slot: 'middle'
      },
      desktop: {
        slot: 'middle'
      },
      render: Frame
    }
  ],

  // Casts: `variant` is read by the core button renderer (CoreButtonDefinition) but is not part of the
  // public ButtonDefinition
  buttons: [
    /** @type {ButtonDefinition} */ ({
      id: 'frameDone',
      label: 'Done',
      variant: 'primary',
      hiddenWhen: (/** @type {FrameCallbackContext} */ { pluginState }) =>
        !pluginState.frame,
      ...buttonSlots
    }),
    /** @type {ButtonDefinition} */ ({
      id: 'frameCancel',
      label: 'Cancel',
      variant: 'tertiary',
      hiddenWhen: (/** @type {FrameCallbackContext} */ { pluginState }) =>
        !pluginState.frame,
      ...buttonSlots
    })
  ],

  api: {
    addFrame,
    editFeature
  }
}
