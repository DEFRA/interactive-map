import { useApp } from '../../store/appContext'
import { useMap } from '../../store/mapContext'

// sonarjs/disable-next-line function-name
export const Attributions = () => {
  const { breakpoint } = useApp()
  const { mapStyle } = useMap()

  if (!mapStyle) {
    return null
  }

  const isMobile = breakpoint === 'mobile'

  return (
    (!isMobile || mapStyle.showAttributionOnMobile) && (
      // An undefined attribution renders an empty element
      <div
        className="im-c-attributions"
        dangerouslySetInnerHTML={{
          __html: /** @type {string} */ (mapStyle.attribution)
        }}
      />
    )
  )
}
