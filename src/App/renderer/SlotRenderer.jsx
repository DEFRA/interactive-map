// src/core/renderers/SlotRenderer.jsx
import { useSlotItems } from './SlotItemsProvider.jsx'
import { Actions } from '../components/Actions/Actions.jsx'

/**
 * Renders the items built for a layout slot.
 *
 * @param {{ slot: string }} props
 */
export const SlotRenderer = ({ slot }) => {
  // Built for every slot at once by SlotItemsProvider
  const slotItems = useSlotItems(slot)

  if (!slotItems.length) {
    return null
  }

  return (
    <>
      {slot === 'actions'
        ? (
            <Actions slot='actions'>
              {slotItems.map(item => item.element)}
            </Actions>
          )
        : (
            <>
              {slotItems.map(item => item.element)}
            </>
          )}
    </>
  )
}
