// src/plugins/search/utils/updateMap.js

/** @import { MapProvider, MarkerOptions } from '../../../../src/types.js' */
/** @import { SearchMarkers } from '../types.js' */

/**
 * Updates the map viewport and optionally adds a marker.
 *
 * @param {Object} options
 * @param {MapProvider} options.mapProvider - The map API/provider
 * @param {[number, number, number, number]} options.bounds - Map bounds to fit
 * @param {[number, number]} options.point - Marker point
 * @param {SearchMarkers} options.markers - Marker manager
 * @param {boolean} [options.showMarker] - Whether to display a marker
 * @param {MarkerOptions} [options.markerOptions] - Symbol and color options passed to markers.add()
 */
export function updateMap({
  mapProvider,
  bounds,
  point,
  markers,
  showMarker,
  markerOptions
}) {
  mapProvider.fitToBounds(bounds)
  if (showMarker) {
    markers.add('search', point, markerOptions)
  }
}
