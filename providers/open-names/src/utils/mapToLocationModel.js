/**
 * A raw GAZETTEER_ENTRY from the OS Names API.
 *
 * @typedef {Object} GazetteerEntry
 * @property {string} [ID]
 * @property {string} NAME1
 * @property {string} [POPULATED_PLACE]
 * @property {string} [COUNTY_UNITARY]
 * @property {string} REGION
 * @property {number} GEOMETRY_X
 * @property {number} GEOMETRY_Y
 */

/**
 * A location built from a gazetteer entry.
 *
 * @typedef {Object} LocationModel
 * @property {string} id
 * @property {string} place
 * @property {string} county
 * @property {[number, number]} coordinates
 */

/**
 * Takes a raw GAZETTEER_ENTRY and maps it to location structure
 *
 * @param {GazetteerEntry} entry
 * @returns {LocationModel}
 */
export function mapToLocationModel({
  ID,
  NAME1,
  POPULATED_PLACE,
  COUNTY_UNITARY,
  REGION,
  GEOMETRY_X,
  GEOMETRY_Y
}) {
  return {
    id: ID || '',
    place: `${NAME1}${POPULATED_PLACE ? ', ' + POPULATED_PLACE : ''}${COUNTY_UNITARY ? ', ' + COUNTY_UNITARY : ''}, ${REGION}`,
    county: COUNTY_UNITARY || '',
    coordinates: [GEOMETRY_X, GEOMETRY_Y]
  }
}
