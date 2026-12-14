/**
 * Finds the next or previous visible tab stop after `el` within `root`, wrapping to the first.
 *
 * @param {{ el: HTMLElement, direction: 'next' | 'prev', root?: Document | Element }} options
 * @returns {HTMLElement | undefined}
 */
export function findTabStop({ el, direction, root = document }) {
  const focusableEls = root.querySelectorAll(
    'input, button, select, textarea, a[href]'
  )
  /** @type {HTMLElement[]} */
  const list = Array.prototype.filter.call(
    focusableEls,
    /** @param {HTMLElement} item */ (item) => {
      return item.tabIndex >= 0 && !!item.offsetParent
    }
  )
  const index = list.indexOf(el)
  return list[direction === 'next' ? index + 1 : index - 1] || list[0]
}
