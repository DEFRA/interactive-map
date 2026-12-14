/**
 * @typedef {Object} ImageDataCache
 * @property {(imageId: string) => ImageData | undefined} get - the cached ImageData, marked as most recently used
 * @property {(imageId: string, rasterise: () => Promise<ImageData>) => Promise<ImageData>} rasteriseOnce - the
 *   pending or new rasterisation of an image, which is cached once complete
 */

/**
 * A cache of rasterised ImageData by image id, holding up to maxSize entries and dropping the
 * least recently used — at worst that means rasterising an image again. Callers asking for the
 * same image while it's being rasterised share that one rasterisation.
 *
 * @param {number} maxSize
 * @returns {ImageDataCache}
 */
export const createImageDataCache = (maxSize) => {
  /** @type {Map<string, ImageData>} */
  const cache = new Map() // imageId → ImageData, least recently used first
  /** @type {Map<string, Promise<ImageData>>} */
  const pending = new Map() // imageId → Promise<ImageData>

  /** @param {string} imageId */
  const get = (imageId) => {
    const imageData = cache.get(imageId)
    if (imageData) {
      cache.delete(imageId)
      cache.set(imageId, imageData)
    }
    return imageData
  }

  /**
   * @param {string} imageId
   * @param {ImageData} imageData
   */
  const set = (imageId, imageData) => {
    cache.set(imageId, imageData)
    if (cache.size > maxSize) {
      // The cache is not empty here, so there is a first key
      cache.delete(/** @type {string} */ (cache.keys().next().value))
    }
  }

  /**
   * @param {string} imageId
   * @param {() => Promise<ImageData>} rasterise
   * @returns {Promise<ImageData>}
   */
  const rasteriseOnce = (imageId, rasterise) => {
    if (!pending.has(imageId)) {
      const rasterising = rasterise()
        .then((imageData) => {
          set(imageId, imageData)
          return imageData
        })
        .finally(() => pending.delete(imageId))
      pending.set(imageId, rasterising)
    }
    // Set above if it was not already pending
    return /** @type {Promise<ImageData>} */ (pending.get(imageId))
  }

  return { get, rasteriseOnce }
}
