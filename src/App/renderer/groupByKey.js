import { stringToKebab } from '../../utils/stringToKebab.js'

/**
 * Partitions a list of items into buckets, keyed by `keyFn(item)` kebab-cased — two items
 * share a bucket by producing the same key (so 'Map Size' and 'map size' merge). Items for
 * which `keyFn` returns a falsy value all share one `null`-keyed bucket. Bucket iteration
 * order follows first-encountered order, same as `Map`.
 *
 * Shared by `groupIntoTabs` (panel/control tabs) and `mapButtons` (button groups) — the two
 * callers differ only in what happens *after* bucketing (how a bucket's own order/label is
 * derived), not in how items get partitioned.
 *
 * @template T
 * @param {{ items: T[], keyFn: (item: T) => string | null | undefined }} options
 * @returns {Map<string|null, T[]>}
 */
export function groupByKey ({ items, keyFn }) {
  /** @type {Map<string|null, T[]>} */
  const buckets = new Map()

  for (const item of items) {
    const raw = keyFn(item)
    const key = raw ? stringToKebab(raw) : null
    let bucket = buckets.get(key)
    if (!bucket) {
      bucket = []
      buckets.set(key, bucket)
    }
    bucket.push(item)
  }

  return buckets
}
