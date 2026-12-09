// Set before any style is injected, so webpack adds the host page's CSP nonce to the style tags it
// creates. See src/InteractiveMap/copyNonce.js.
// eslint-disable-next-line no-var
declare var __webpack_nonce__: string | undefined
