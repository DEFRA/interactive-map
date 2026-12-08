// -----------------------------------------------------------------------------
// Public
// -----------------------------------------------------------------------------

/**
 * Renders an error message inside the given root element. The message is
 * inserted as text, so any markup in it is displayed literally and not parsed.
 *
 * @param {HTMLElement} rootEl - The root element to render the error into.
 * @param {string} message - The plain-text error message to display.
 * @returns {void}
 */
export function renderError (rootEl, message) {
  const errorEl = document.createElement('div')
  errorEl.className = 'im-c-error'
  errorEl.textContent = message
  rootEl.textContent = ''
  rootEl.appendChild(errorEl)
}
