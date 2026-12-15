// src/plugins/search/osNamesUtils.js
import OsGridRef from 'geodesy/osgridref.js'

/** @import { SearchSuggestion } from '../index.js' */

/**
 * A place in an OS Names API response. The `MBR_` values, the place's bounding box in British National
 * Grid metres, are either all present or all absent.
 *
 * @typedef {Object} GazetteerEntry
 * @property {string} ID
 * @property {string} NAME1
 * @property {string} [NAME1_LANG]
 * @property {string} [NAME2] - set when the place has a second name, with `NAME2_LANG`
 * @property {string} [NAME2_LANG]
 * @property {string} [COUNTRY]
 * @property {string} [COUNTY_UNITARY]
 * @property {string} [DISTRICT_BOROUGH]
 * @property {string} [POSTCODE_DISTRICT]
 * @property {string} LOCAL_TYPE
 * @property {number} GEOMETRY_X
 * @property {number} GEOMETRY_Y
 * @property {number | null} [MBR_XMIN]
 * @property {number | null} [MBR_YMIN]
 * @property {number | null} [MBR_XMAX]
 * @property {number | null} [MBR_YMAX]
 */

/**
 * A result in an OS Names API response.
 *
 * @typedef {{ GAZETTEER_ENTRY: GazetteerEntry }} OsNamesResult
 */

/**
 * An OS Names API response.
 *
 * @typedef {Object} OsNamesResponse
 * @property {unknown} [error]
 * @property {{ totalresults?: number }} [header]
 * @property {OsNamesResult[]} results
 */

const POINT_BUFFER = 500
const DEFAULT_MAX_RESULTS = 8

/** @param {string} value */
const isPostcode = (value) => {
  value = value.replaceAll(/\s/g, '')
  const regex =
    /^(([A-Z]{1,2}\d[A-Z\d]?|ASCN|STHL|TDCU|BBND|[BFS]IQQ|PCRN|TKCA) ?\d[A-Z]{2}|BFPO ?\d{1,4}|(KY\d|MSR|VG|AI)[ -]?\d{4}|[A-Z]{2} ?\d{2}|GE ?CX|GIR ?0A{2}|SAN ?TA1)$/i // NOSONAR
  return regex.test(value)
}

/**
 * @param {OsNamesResult[]} results
 * @param {string[]} regions - the countries to keep, in lower case
 * @returns {OsNamesResult[]}
 */
const removeRegions = (results, regions) =>
  results.filter((r) => {
    const country = r?.GAZETTEER_ENTRY?.COUNTRY?.toLowerCase()
    return country && regions.includes(country)
  })

/**
 * @param {OsNamesResult[]} results
 * @returns {OsNamesResult[]}
 */
const removeDuplicates = (results) =>
  Array.from(new Map(results.map((r) => [r.GAZETTEER_ENTRY.ID, r])).values())

/**
 * @param {OsNamesResult} result
 * @returns {OsNamesResult}
 */
const transformGazetteerResult = (result) => {
  const gazetterEntry = result.GAZETTEER_ENTRY
  // Sometimes the NAME1 value can be welsh, so we should use NAME2 instead
  // Cast: NAME2 is set when NAME2_LANG is
  const name =
    gazetterEntry.NAME2_LANG === 'eng'
      ? /** @type {string} */ (gazetterEntry.NAME2)
      : gazetterEntry.NAME1
  // Force NAME1 to be the english value
  result.GAZETTEER_ENTRY.NAME1 = name
  result.GAZETTEER_ENTRY.NAME1_LANG = 'eng'
  return result
}

/**
 * @param {OsNamesResult[]} results
 * @param {string} query
 * @returns {OsNamesResult[]}
 */
const removeTenuousResults = (results, query) => {
  const words = query.toLowerCase().replaceAll(',', '').split(' ')
  return results
    .map(transformGazetteerResult)
    .filter((l) =>
      words.some(
        (w) =>
          l.GAZETTEER_ENTRY.NAME1.toLowerCase().includes(w) || isPostcode(query)
      )
    )
}

/** @param {string} value */
const escapeRegExp = (value) =>
  value.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)

/**
 * Wraps the first match of `find` in `string`, ignoring whitespace, in a `<mark>` tag.
 *
 * @param {string} string
 * @param {string} find
 * @returns {string}
 */
const markString = (string, find) => {
  const clean = find.replaceAll(/\s+/g, '')
  // Create a pattern where whitespace is optional between every character
  // e.g. "ab12cd" -> "a\s* b\s* 1\s* 2\s* c\s* d"
  const spacedPattern = [...clean].map(escapeRegExp).join(String.raw`\s*`)
  const reg = new RegExp(`(${spacedPattern})`, 'i')
  return string.replace(reg, '<mark>$1</mark>')
}

// Public functions

/**
 * Returns a place's bounds in the map's coordinate reference system: its bounding box, or a box around
 * its point when it has none.
 *
 * @param {string | undefined} crs
 * @param {GazetteerEntry} entry
 * @returns {[number, number, number, number]}
 */
const bounds = (
  crs,
  { MBR_XMIN, MBR_YMIN, MBR_XMAX, MBR_YMAX, GEOMETRY_X, GEOMETRY_Y }
) => {
  let minX, minY, maxX, maxY

  // Use either MBR or buffered point depending on what's provided
  if (MBR_XMIN == null) {
    minX = GEOMETRY_X - POINT_BUFFER
    minY = GEOMETRY_Y - POINT_BUFFER
    maxX = GEOMETRY_X + POINT_BUFFER
    maxY = GEOMETRY_Y + POINT_BUFFER
  } else {
    // Cast: the MBR values are all present when MBR_XMIN is
    minX = MBR_XMIN
    minY = /** @type {number} */ (MBR_YMIN)
    maxX = /** @type {number} */ (MBR_XMAX)
    maxY = /** @type {number} */ (MBR_YMAX)
  }

  // If CRS is already EPSG:27700 (OSGB), just return the raw values
  if (crs === 'EPSG:27700') {
    return [minX, minY, maxX, maxY]
  }

  // If CRS is EPSG:4326, convert OSGB → WGS84 lat/lon
  if (crs === 'EPSG:4326') {
    const minLL = new OsGridRef(minX, minY).toLatLon()
    const maxLL = new OsGridRef(maxX, maxY).toLatLon()

    // Cast: map keeps the four values
    return /** @type {[number, number, number, number]} */ (
      [minLL.lon, minLL.lat, maxLL.lon, maxLL.lat].map(
        (n) => Math.round(n * 1e6) / 1e6
      )
    )
  }

  throw new Error(`Unsupported CRS: ${crs}`)
}

/**
 * Returns a place's point in the map's coordinate reference system.
 *
 * @param {string | undefined} crs
 * @param {GazetteerEntry} entry
 * @returns {[number, number]}
 */
const point = (crs, { GEOMETRY_X, GEOMETRY_Y }) => {
  // EPSG:27700 → return raw OSGB grid coordinates (meters)
  if (crs === 'EPSG:27700') {
    return [GEOMETRY_X, GEOMETRY_Y]
  }

  // EPSG:4326 → convert OSGB to WGS84 lat/lon
  if (crs === 'EPSG:4326') {
    const p = new OsGridRef(GEOMETRY_X, GEOMETRY_Y).toLatLon()
    return [Math.round(p.lon * 1e6) / 1e6, Math.round(p.lat * 1e6) / 1e6]
  }

  throw new Error(`Unsupported CRS: ${crs}`)
}

/**
 * @param {string} query
 * @param {GazetteerEntry} entry
 * @returns {{ text: string, marked: string }}
 */
const label = (
  query,
  { NAME1, COUNTY_UNITARY, DISTRICT_BOROUGH, POSTCODE_DISTRICT, LOCAL_TYPE }
) => {
  const qualifier = `${['City', 'Postcode'].includes(LOCAL_TYPE) ? '' : POSTCODE_DISTRICT + ', '}${LOCAL_TYPE === 'City' ? '' : COUNTY_UNITARY || DISTRICT_BOROUGH}`
  const text = `${NAME1}${qualifier ? ', ' + qualifier : ''}`
  return {
    text,
    marked: markString(text, query)
  }
}

/**
 * Turns an OS Names API response into suggestions.
 *
 * @param {OsNamesResponse | null | undefined} json
 * @param {string} query
 * @param {string[]} regions - the countries to keep results from, in lower case
 * @param {string | undefined} crs - the map's coordinate reference system
 * @param {number} [maxSuggestions]
 * @returns {SearchSuggestion[]}
 */
const parseOsNamesResults = (
  json,
  query,
  regions,
  crs,
  maxSuggestions = DEFAULT_MAX_RESULTS
) => {
  if (!json || json.error || json.header?.totalresults === 0) {
    return []
  }
  let results = json.results
  results = removeTenuousResults(results, query)
  results = removeDuplicates(results)
  results = removeRegions(results, regions)
  results = results.slice(0, maxSuggestions)

  return results.map((l) => ({
    id: l.GAZETTEER_ENTRY.ID,
    bounds: bounds(crs, l.GAZETTEER_ENTRY),
    point: point(crs, l.GAZETTEER_ENTRY),
    ...label(query, l.GAZETTEER_ENTRY),
    type: 'os-names'
  }))
}

export { parseOsNamesResults, point }
