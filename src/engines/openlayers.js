// The entry for the openlayers engine package, used in place of ../index.js (see engines.mjs)
import createOpenLayersProvider from '../../providers/openlayers/src/index.js'
import { createEngineMap } from './createEngineMap.js'

/**
 * The interactive map, using OpenLayers. A class of its own, rather than the class createEngineMap
 * returns, so that its type declarations export `InteractiveMap` as a type as well as a class.
 */
export default class InteractiveMap extends createEngineMap(
  createOpenLayersProvider
) {}

export { InteractiveMap }
export { EVENTS } from '../config/events.js'
