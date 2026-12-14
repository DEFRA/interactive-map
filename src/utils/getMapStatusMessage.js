/**
 * Builds the screen reader messages announced after the map moves.
 */
export const getMapStatusMessage = {
  /** @param {{ direction: string, areaDimensions?: string }} details - `areaDimensions` is not used */
  moved: ({ direction }) =>
    `Map moved ${direction}.`,
  /**
   * @param {{ from: number, to: number, areaDimensions: string, isAtMaxZoom?: boolean, isAtMinZoom?: boolean }} details
   */
  zoomed: ({ from, to, areaDimensions, isAtMaxZoom, isAtMinZoom }) =>
    `Map zoomed ${to > from ? 'in' : 'out'}${isAtMaxZoom ? ' (Maximum zoom)' : ''}${isAtMinZoom ? ' (Minimum zoom)' : ''}. New area approximately ${areaDimensions}.`,
  /** @param {{ areaDimensions: string, isAtMaxZoom?: boolean, isAtMinZoom?: boolean }} details */
  newArea: ({ areaDimensions, isAtMaxZoom, isAtMinZoom }) =>
    `New area approximately ${areaDimensions}${isAtMaxZoom ? ' (Maximum zoom)' : ''}${isAtMinZoom ? ' (Minimum zoom)' : ''}.`,
  /** @param {{ isAtMaxZoom?: boolean, isAtMinZoom?: boolean }} details */
  noChange: ({ isAtMaxZoom, isAtMinZoom }) =>
    `No change, ${isAtMaxZoom ? 'maximum zoom reached' : ''}${isAtMinZoom ? 'minimum zoom reached' : ''}.`
}
