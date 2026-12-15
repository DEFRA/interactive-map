// The entry for the maplibre engine package, used in place of ../index.js (see engines.mjs)
import createMapLibreProvider from '../../providers/maplibre/src/index.js'
import { createEngineMap } from './createEngineMap.js'

/**
 * The interactive map, using MapLibre. A class of its own, rather than the class createEngineMap
 * returns, so that its type declarations export `InteractiveMap` as a type as well as a class.
 */
export default class InteractiveMap extends createEngineMap(
  createMapLibreProvider
) {}

export { InteractiveMap }
export { EVENTS } from '../config/events.js'
