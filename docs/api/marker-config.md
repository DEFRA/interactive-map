# MarkerConfig

<!-- jsdoc-source src/types.js -->

A marker is a pin or symbol placed at a specific coordinate on the map, used to highlight a location. The properties below are used in the `markers` option to define initial markers. The `MarkerOptions` properties also apply to markers added at runtime via `addMarker()`.

## Properties

---

<!-- jsdoc property MarkerConfig.id -->

### `id`

**Type:** `string`
**Required**

Unique marker identifier. Use this ID to reference the marker when calling `removeMarker()`.
<!-- /jsdoc -->

---

<!-- jsdoc property MarkerConfig.coords -->

### `coords`

**Type:** `[number, number]`
**Required**

Coordinates [lng, lat] or [easting, northing] depending on the CRS of the map provider.
<!-- /jsdoc -->

---

<!-- jsdoc property MarkerConfig.options -->

### `options`

**Type:** `MarkerOptions`

Optional marker appearance options. See [MarkerOptions](#markeroptions) below.
<!-- /jsdoc -->

---

## MarkerOptions

Controls the visual appearance of a marker. All properties are optional — unset values fall back through the [resolution order](./symbol-config.md#how-values-are-resolved).

---

<!-- jsdoc property MarkerOptions.symbol -->

### `symbol`

**Type:** `string`

Symbol to use for this marker. Built-in symbols: `'pin'`, `'circle'`, `'square'`, `'hexagon'`, `'triangle'`, `'diamond'`. For a custom one-off symbol, use `svgContent` instead.
<!-- /jsdoc -->

---

<!-- jsdoc property MarkerOptions.size -->

### `size`

**Type:** `'small' | 'medium' | 'large'`

Size of the marker's symbol — see [Symbol Config](./symbol-config.md#size).
<!-- /jsdoc -->

---

<!-- jsdoc property MarkerOptions.svgContent -->

### `svgContent`

**Type:** `string`

Inner SVG path content (no `<svg>` wrapper) to render instead of a registered symbol. Use `{{token}}` placeholders for colours. When set, `symbol` is ignored.
<!-- /jsdoc -->

```js
// Using built-in tokens with per-style colours
markers.add('id', coords, {
  svgContent: `
    <path d="..." fill="{{selectedColor}}" stroke="{{activeColor}}" stroke-width="6" paint-order="stroke fill"/>
    <path d="..." fill="{{backgroundColor}}" stroke="{{haloColor}}" stroke-width="2" paint-order="stroke fill"/>
    <path d="..." fill="{{foregroundColor}}"/>
  `,
  viewBox: '0 0 44 44',
  anchor: [0.5, 1],
  backgroundColor: { outdoor: '#d4351c', dark: '#ff6b6b' }
})

// Using a custom token
markers.add('id', coords, {
  svgContent: `
    <path d="..." fill="{{customColor}}"/>
  `,
  viewBox: '0 0 38 38',
  anchor: [0.5, 0.5],
  customColor: { outdoor: '#1d70b8', dark: '#4c9ed9' }
})
```

`{{selectedColor}}` and `{{activeColor}}` are required to render the selection and focus rings.

> [!NOTE]
> `selectedColor` and `activeColor` cannot be set per marker — they are controlled by `MapStyleConfig`.

---

<!-- jsdoc property MarkerOptions.viewBox -->

### `viewBox`

**Type:** `string`

SVG `viewBox` attribute for the symbol. Use alongside `svgContent` when your paths use a different coordinate space. Defaults to the registered symbol's `viewBox`, or `'0 0 44 44'`.
<!-- /jsdoc -->

---

<!-- jsdoc property MarkerOptions.anchor -->

### `anchor`

**Type:** `[number, number]`

Normalised [x, y] anchor point — which point on the symbol sits on the geographic coordinate. On a built-in symbol it's a fraction of the shape; on a custom SVG symbol it's a fraction of its `viewBox`. See [Symbol Config: `anchor`](./symbol-config.md#anchor).
<!-- /jsdoc -->

```js
anchor: [0.5, 1] // bottom-centre of the shape
anchor: [0.5, 0.5] // centre
```

---

<!-- jsdoc property MarkerOptions.label -->

### `label`

**Type:** `string`

Plain-text label for this marker. Serves two purposes:

- **Accessible name** — always used as the `aria-label` on the marker SVG, even when no bubble is visible.
- **Visible bubble** — rendered as a tooltip-style label above the symbol when `showLabel` is `true`, or as a standalone label with a down-arrow when `symbol` is `null`.

<!-- /jsdoc -->

```js
// Accessible name only — no visible bubble
markers.add('id', coords, { label: 'Town Hall' })

// Visible label bubble above the pin
markers.add('id', coords, { label: 'Town Hall', showLabel: true })

// Standalone label — no symbol, arrow points to the coordinate
markers.add('id', coords, { label: 'Town Hall', symbol: null })
```

---

<!-- jsdoc property MarkerOptions.showLabel -->

### `showLabel`

**Type:** `boolean`
**Default:** `false`

Whether to render a visible label bubble above the marker symbol. When `false`, `label` is still used as the accessible name of the marker.
<!-- /jsdoc -->

> Setting `symbol: null` creates a standalone label regardless of `showLabel` — the bubble is always visible in that case.

---

<!-- jsdoc property MarkerOptions.backgroundColor -->

### `backgroundColor`

**Type:** `string | Record<string, string>`

Background fill colour of the symbol.
<!-- /jsdoc -->

---

<!-- jsdoc property MarkerOptions.foregroundColor -->

### `foregroundColor`

**Type:** `string | Record<string, string>`

Foreground fill colour of the symbol (e.g. the inner dot on a pin).
<!-- /jsdoc -->

---

<!-- jsdoc property MarkerOptions.graphic -->

### `graphic`

**Type:** `string`

SVG `d` attribute value for the foreground graphic path. Replaces the foreground shape of the symbol while keeping its background, halo and selection ring intact. Each built-in symbol (`pin`, `circle`) provides a default dot; pass a different `d` string to swap it. Use named values from `graphics.js` or supply your own path data.
<!-- /jsdoc -->

Any [custom tokens](./symbol-config.md#custom-tokens) are also supported. See [Symbol Config](./symbol-config.md) for the full property reference.
