// /plugins/use-location/UseLocation.jsx

/** @import { UseLocationContext } from './types.js' */

/**
 * Shows the message explaining why the user's location could not be found.
 *
 * @param {UseLocationContext} props
 */
export const UseLocation = ({ pluginState }) => {
  const { errorMessage } = pluginState

  return (
    <div className='im-c-use-location'>
      <p>{errorMessage}</p>
    </div>
  )
}
