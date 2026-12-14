// The entry for the esri engine package, used in place of ../index.js (see engines.mjs)
import createEsriProvider from '../../providers/esri/src/index.js'
import { createEngineMap } from './createEngineMap.js'

/**
 * The interactive map, using Esri (ArcGIS). A class of its own, rather than the class createEngineMap
 * returns, so that its type declarations export `InteractiveMap` as a type as well as a class.
 */
export default class InteractiveMap extends createEngineMap(
  createEsriProvider
) {}

export { InteractiveMap }
export { EVENTS } from '../config/events.js'
