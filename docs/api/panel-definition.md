# PanelDefinition

<!-- jsdoc-source src/types.js -->

Defines a panel that can be rendered in the UI at various breakpoints.

## Properties

---

<!-- jsdoc property PanelDefinition.id -->

### `id`

**Type:** `string`
**Required**

Unique panel identifier. Use this ID to associate a button with the panel via the `panelId` property.
<!-- /jsdoc -->

---

<!-- jsdoc property PanelDefinition.label -->

### `label`

**Type:** `string`
**Required**

Accessible label. Used as the panel heading.
<!-- /jsdoc -->

---

<!-- jsdoc property PanelDefinition.mobile -->

### `mobile`

**Type:** `PanelBreakpointConfig`
**Required**

Mobile breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
<!-- /jsdoc -->

---

<!-- jsdoc property PanelDefinition.tablet -->

### `tablet`

**Type:** `PanelBreakpointConfig`
**Required**

Tablet breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
<!-- /jsdoc -->

---

<!-- jsdoc property PanelDefinition.desktop -->

### `desktop`

**Type:** `PanelBreakpointConfig`
**Required**

Desktop breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
<!-- /jsdoc -->

---

<!-- jsdoc property PanelDefinition.focus -->

### `focus`

**Type:** `boolean`
**Default:** `true`

Whether to move focus to the panel when it opens. Set to `false` to prevent the panel from receiving focus — useful for panels present on page load, or informational panels that should not interrupt the user's current flow. Modal panels always receive focus regardless of this setting.
<!-- /jsdoc -->

Modal panels always receive focus regardless of this setting.

```js
// Page load — panel visible immediately, no focus steal
map.addPanel('info', { focus: false, desktop: { slot: 'left-top' } })

// User-triggered — focus moves to panel (default)
map.addPanel('info', { desktop: { slot: 'left-top' } })
```

> For per-button control, set [`keepFocus: true`](./button-definition.md#keepfocus) on the triggering button instead. This prevents focus from moving to the panel for that specific button while other buttons that open the same panel still behave normally.

---

<!-- jsdoc property PanelDefinition.render -->

### `render`

**Type:** `ComponentType`

A React/Preact component to render as the panel content. Receives [Context](./context.md) as props (or [`PluginContext`](./context.md#properties) when used in a plugin manifest).
<!-- /jsdoc -->

```jsx
const MyPanelContent = ({ context }) => {
  const { pluginState } = context
  return <div>Panel content here</div>
}
```

> [!NOTE]
> Use `render` when defining panels in a plugin manifest. For API methods like `addPanel()`, use `html` instead.

---

<!-- jsdoc property PanelDefinition.html -->

### `html`

**Type:** `string`

HTML content to render in the panel.
<!-- /jsdoc -->

> [!NOTE]
> Use `html` when adding panels via API methods like `addPanel()`. For plugin manifests with dynamic content, use `render` instead.

---

<!-- jsdoc property PanelDefinition.visibleGeometry -->

### `visibleGeometry`

**Type:** `GeoJSON.Feature | GeoJSON.FeatureCollection | GeoJSON.Geometry | ((context: CallbackContext) => GeoJSON.Feature | GeoJSON.FeatureCollection | GeoJSON.Geometry | null | undefined)`

GeoJSON Feature, FeatureCollection or geometry to keep in view when the panel opens. Can be the GeoJSON, or a function that receives the [Context](./context.md) and returns it. The function is called each time the panel opens, however it opens, so it can return a shape that changes. If it returns nothing, the map doesn't move. If the panel opens over any part of it, the map pans to centre it in the safe zone, or zooms out to fit it if it doesn't fit at the current zoom. If it isn't under the panel, including when it's off screen, the map doesn't move.
<!-- /jsdoc -->

Applies to panels in the left, right and drawer slots. Panels in other slots, and modal panels, don't move the map.

```js
// A plugin's panel keeping the shape being edited in view
visibleGeometry: ({ pluginState }) => pluginState.feature
```

---

<!-- jsdoc property PanelDefinition.preferPan -->

### `preferPan`

**Type:** `boolean`
**Default:** `true`

Whether to pan rather than zoom to show `visibleGeometry`. With `false`, the map fits the geometry when the panel opens over it. See [`fitToBounds`](../api.md#fittoboundsbounds-options).
<!-- /jsdoc -->

---

<!-- jsdoc property PanelDefinition.paddingPercent -->

### `paddingPercent`

**Type:** `number | { top?: number, right?: number, bottom?: number, left?: number }`
**Default:** `0`

Space to keep around `visibleGeometry`, as a percentage of the safe zone's size. Left and right use its width, top and bottom its height. Limited to 0–25 on each side. See [`fitToBounds`](../api.md#fittoboundsbounds-options).
<!-- /jsdoc -->

---

## Breakpoint Configuration

Each breakpoint (`mobile`, `tablet`, `desktop`) accepts the following properties:

<!-- jsdoc property PanelBreakpointConfig.slot -->

### `slot`

**Type:** `string`
**Required**

The [slot](./slots.md) where the panel should appear at this breakpoint. Slots are named regions in the UI layout.
<!-- /jsdoc -->

<!-- jsdoc property PanelBreakpointConfig.dismissible -->

### `dismissible`

**Type:** `boolean`

Whether the panel can be dismissed (closed) by the user. When `false` and `open` is `true`, the panel is always visible at this breakpoint and any associated panel-toggle button is automatically suppressed.
<!-- /jsdoc -->

<!-- jsdoc property PanelBreakpointConfig.exclusive -->

### `exclusive`

**Type:** `boolean`

Whether the panel is exclusive. An exclusive panel will hide other panels when it becomes visible.
<!-- /jsdoc -->

<!-- jsdoc property PanelBreakpointConfig.open -->

### `open`

**Type:** `boolean`

Whether the panel is open. When `true` and combined with `dismissible: false`, the panel is always visible at this breakpoint and will be restored automatically when the breakpoint is entered.
<!-- /jsdoc -->

<!-- jsdoc property PanelBreakpointConfig.showLabel -->

### `showLabel`

**Type:** `boolean`

Whether to show the panel heading. If `false`, the heading is visually hidden but remains accessible to screen readers.
<!-- /jsdoc -->

<!-- jsdoc property PanelBreakpointConfig.modal -->

### `modal`

**Type:** `boolean`

Whether the panel is modal. A modal panel overlays the map and requires user interaction to dismiss.
<!-- /jsdoc -->

<!-- jsdoc property PanelBreakpointConfig.width -->

### `width`

**Type:** `string`

Panel width. Accepts any valid CSS width value (e.g., `'300px'`, `'50%'`).
<!-- /jsdoc -->

<!-- jsdoc property PanelBreakpointConfig.tab -->

### `tab`

**Type:** `string`

Groups the panel's own content into a tab alongside any controls injected into it. Optional even once tabs are active — the panel's own content falls back to an implicit tab labelled with the panel's `label` when omitted. See [Panel Tabs](./slots.md#panel-tabs).
<!-- /jsdoc -->
