import { setDatasetVisibility } from '../../api/setDatasetVisibility.js'
import { LayersMenuCheckbox } from './LayersMenuCheckbox.jsx'
import { LayersMenuGroupWrapper } from './LayersMenuGroupWrapper.jsx'

/**
 * @import { ChangeEvent } from 'react'
 * @import { DatasetsApiContext, DatasetsContext } from '../../types.js'
 */

/**
 * The Layers panel: a checkbox for each dataset and sublayer in the menu.
 *
 * @param {DatasetsContext} props
 */
export const LayersMenu = ({ pluginState }) => {
  const { menu = [] } = pluginState

  /** @param {ChangeEvent<HTMLInputElement>} e */
  const handleDatasetChange = (e) => {
    const { value, checked } = e.target
    // setDatasetVisibility reads only the plugin state from its context
    setDatasetVisibility(
      /** @type {DatasetsApiContext} */ ({ pluginState }),
      checked,
      { datasetId: value }
    )
  }

  const hasGroups = menu.some((item) => item.groupLabel)
  const containerClass = `im-c-datasets-layers${hasGroups ? ' im-c-datasets-layers--has-groups' : ''}`
  return (
    <div className={containerClass}>
      {
        // Each menuGroup
        menu.map((menuGroup) => (
          <LayersMenuGroupWrapper key={menuGroup.id} menuGroup={menuGroup}>
            {' '}
            {
              // Each menuGroupItem
              menuGroup.items.map((menuGroupItem) => (
                <LayersMenuCheckbox
                  key={menuGroupItem.id}
                  menuGroupItem={menuGroupItem}
                  datasetRegistry={pluginState.datasetRegistry}
                  onChange={handleDatasetChange}
                />
              ))
            }
          </LayersMenuGroupWrapper>
        ))
      }
    </div>
  )
}
