// /plugins/use-location/UseLocation.jsx

export const UseLocation = ({ pluginState }) => {
  const { errorMessage } = pluginState

  return (
    <div className='im-c-use-location'>
      <p>{errorMessage}</p>
    </div>
  )
}
