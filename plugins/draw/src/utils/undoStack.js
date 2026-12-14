/** @import { UndoStack } from '../types.js' */

/**
 * Undo stack for draw operations.
 * Calls onChange(length) whenever the stack changes so the UI can update.
 *
 * @template Op - the type of an operation that can be undone
 * @param {(length: number) => void} onChange
 * @returns {UndoStack<Op>}
 */
export const createUndoStack = (onChange) => {
  /** @type {Op[]} */
  const stack = []

  return {
    /** @param {Op} operation */
    push (operation) {
      stack.push(operation)
      onChange(stack.length)
    },

    pop () {
      const op = stack.pop()
      onChange(stack.length)
      return op
    },

    clear () {
      stack.length = 0
      onChange(stack.length)
    },

    get length () {
      return stack.length
    }
  }
}
