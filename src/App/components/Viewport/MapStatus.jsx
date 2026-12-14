// src/core/components/Viewport/MapStatus.jsx
import { useService } from '../../store/serviceContext'

// sonarjs/disable-next-line function-name
export const MapStatus = () => {
  const { mapStatusRef } = useService()

  return (
    <div // NOSONAR: div + status role is semantically correct here, <output> implies a calculation result
      ref={mapStatusRef}
      role='status'
      className='im-u-visually-hidden'
    />
  )
}
