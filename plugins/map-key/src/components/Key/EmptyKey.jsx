/**
 * Shown when the key has no entries.
 *
 * @param {{ text: string }} props
 */
export const EmptyKey = ({ text }) => {
  return (
    <div className='im-c-map-key'>
      <p className='im-c-map-key__empty-message'>{text}</p>
    </div>
  )
}
