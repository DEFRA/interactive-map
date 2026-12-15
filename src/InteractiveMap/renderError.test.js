import { renderError } from './renderError.js'

describe('renderError', () => {
  it('renders error message in root element', () => {
    const rootEl = document.createElement('div')

    renderError(rootEl, 'Something went wrong')

    expect(rootEl.innerHTML).toBe(
      '<div class="im-c-error">Something went wrong</div>'
    )
  })

  it('replaces existing content', () => {
    const rootEl = document.createElement('div')
    rootEl.innerHTML = '<p>Old content</p>'

    renderError(rootEl, 'Error occurred')

    expect(rootEl.innerHTML).toBe(
      '<div class="im-c-error">Error occurred</div>'
    )
  })

  it('renders markup in the message as text', () => {
    const rootEl = document.createElement('div')
    const message = '<img src="x" onerror="alert(1)">'

    renderError(rootEl, message)

    expect(rootEl.querySelector('img')).toBeNull()
    expect(rootEl.querySelector('.im-c-error').textContent).toBe(message)
  })
})
