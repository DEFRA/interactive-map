import { createContext, useContext } from 'react'

export const IdPrefixContext = createContext('map-menu')
/**
 * Returns an element id: the menu's id prefix followed by the suffix.
 *
 * @param {string} suffix
 * @returns {string}
 */
export const useIdPrefix = (suffix) =>
  `${useContext(IdPrefixContext)}-${suffix}`
