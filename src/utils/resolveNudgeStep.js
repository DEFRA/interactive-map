/**
 * @template T
 * @param {boolean} isLargeStep
 * @param {T} smallValue
 * @param {T} largeValue
 * @returns {T}
 */
export const resolveStepAmount = (isLargeStep, smallValue, largeValue) =>
  isLargeStep ? largeValue : smallValue
