# ButtonDefinition

<!-- jsdoc-source src/types.js -->

Defines a button that can be rendered in the UI at various breakpoints.

## Properties

---

<!-- jsdoc property ButtonDefinition.id -->

### `id`

**Type:** `string`
**Required**

Unique button identifier. It's also the id to list in an application mode's `include` or `exclude`, e.g. in the [`applicationModes`](../api.md#applicationmodes) option.
<!-- /jsdoc -->

---

<!-- jsdoc property ButtonDefinition.label -->

### `label`

**Type:** `string | ((context: CallbackContext) => string)`
**Required**

Accessible label. Used for the button label or tooltip if `showLabel` is false. Can be a string or a function that returns a string. If a function is used, it receives the [Context](./context.md) as an argument.
<!-- /jsdoc -->

```js
label: (context) =>
  context.appState.isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'
```

---

<!-- jsdoc property ButtonDefinition.mobile -->

### `mobile`

**Type:** `ButtonBreakpointConfig`
**Required**

Mobile breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
<!-- /jsdoc -->

---

<!-- jsdoc property ButtonDefinition.tablet -->

### `tablet`

**Type:** `ButtonBreakpointConfig`
**Required**

Tablet breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
<!-- /jsdoc -->

---

<!-- jsdoc property ButtonDefinition.desktop -->

### `desktop`

**Type:** `ButtonBreakpointConfig`

Desktop breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
<!-- /jsdoc -->

---

<!-- jsdoc property ButtonDefinition.iconId -->

### `iconId`

**Type:** `string`

Icon identifier from the icon registry.
<!-- /jsdoc -->

---

<!-- jsdoc property ButtonDefinition.iconSvgContent -->

### `iconSvgContent`

**Type:** `string`

Raw SVG content for the button icon. The outer `<svg>` tag should be excluded.
<!-- /jsdoc -->

---

<!-- jsdoc property ButtonDefinition.group -->

### `group`

**Type:** `{ label: string, slotOrder?: number }`

Groups this button with other buttons that share the same `label` (kebab-cased) — two or more buttons sharing a group are rendered inside a semantic `<div role="group">` wrapper, collapsing their visual borders into a single grouped unit.
<!-- /jsdoc -->

- **`label`** — Both the group's identity and its accessible label, announced by screen readers. Buttons whose labels match once kebab-cased (e.g. `'Zoom controls'` and `'zoom-controls'`) share a group. Should be a short human-readable description.
- **`slotOrder`** — The group's position within its slot, equivalent to the `order` property on singleton buttons. Defaults to `0`. If buttons in the same group declare different values, a dev-mode warning is logged and the first one encountered is used.

```js
// Two buttons rendered as a labelled group at slot position 2
{ group: { label: 'Zoom controls', slotOrder: 2 }, ... }
```

The `order` property on each button's breakpoint config (e.g. `desktop.order`) controls the button's position _within_ the group when an explicit sequence is needed. If omitted, buttons appear in their declaration order.

> If only one button declares a given group label, it is rendered as a standalone button — no group wrapper — but still at the group's own `slotOrder`.

---

<!-- jsdoc property ButtonDefinition.panelId -->

### `panelId`

**Type:** `string`

Associated panel identifier. When set, clicking the button toggles the panel open/closed.
<!-- /jsdoc -->

---

<!-- jsdoc property ButtonDefinition.ariaControls -->

### `ariaControls`

**Type:** `string | ((context: CallbackContext) => string)`

Id of a custom control this button toggles, applied as `aria-controls`. Use when the button opens or expands a custom control rendered elsewhere by the plugin. Can be a string or a function that receives the [Context](./context.md) and returns the id.
<!-- /jsdoc -->

```js
ariaControls: (context) => `${context.appConfig.id}-search-form`
```

> Pair this with [`expandedWhen`](#expandedwhen) to also reflect the open/closed state via `aria-expanded`.

---

<!-- jsdoc property ButtonDefinition.description -->

### `description`

**Type:** `string | ((context: CallbackContext) => string | undefined)`

Extra information shown in the button's tooltip, after the label when the label isn't shown, and read by screen readers after the label. Can be a string or a function that receives the [Context](./context.md) and returns the text. When the function returns nothing, the button has no description.
<!-- /jsdoc -->

```js
description: (context) =>
  context.pluginState.isOutOfRange ? 'Zoom in to use this' : undefined
```

---

<!-- jsdoc property ButtonDefinition.keepFocus -->

### `keepFocus`

**Type:** `boolean`
**Default:** `false`

When `true`, focus remains on the button after activation rather than moving elsewhere.
<!-- /jsdoc -->

- For **action buttons** (with `onClick`): focus stays on the button instead of returning to the map viewport.
- For **panel buttons** (with `panelId`): focus stays on the button instead of moving to the panel. The panel still opens.

Useful for buttons the user may press repeatedly (e.g. zoom controls), or to keep focus on a visible trigger while a panel opens alongside it.

Toggle buttons (`isPressed` / `pressedWhen`) always keep focus regardless of this flag.

```js
// Zoom — may be pressed repeatedly; keep focus on button
{ id: 'zoomIn', keepFocus: true, onClick: () => map.zoomIn() }

// Panel trigger — panel opens but focus stays on button
{ id: 'layers', keepFocus: true, panelId: 'layerPanel' }
```

> To apply this behaviour for all buttons that open a given panel, set [`focus: false`](./panel-definition.md#focus) on the panel definition instead.

---

<!-- jsdoc property ButtonDefinition.menuItems -->

### `menuItems`

**Type:** `MenuItemDefinition[]`

Array of items to render in a popup menu when the button is clicked. When provided, the button acts as a menu trigger (`aria-haspopup`) rather than invoking `onClick` directly.
<!-- /jsdoc -->

Each item is a `MenuItemDefinition`. See [Menu item properties](#menu-item-properties) below.

```js
menuItems: [
  { id: 'opt-a', label: 'Option A', onClick: (e) => console.log('A') },
  { id: 'opt-b', label: 'Option B', onClick: (e) => console.log('B') }
]
```

Items whose `isPressed` or `pressedWhen` is set are rendered as `menuitemcheckbox` and support a checked state. Plain items are rendered as `menuitem`.

Menu item state (`hidden`, `disabled`, `pressed`) can be controlled at runtime via [`toggleButtonState()`](../api.md#togglebuttonstateid-prop-value) using the item's `id`.

---

<!-- jsdoc property ButtonDefinition.inline -->

### `inline`

**Type:** `boolean`
**Default:** `true`

Whether the button is rendered when the app isn't fullscreen. Set to `false` to only show the button when fullscreen.
<!-- /jsdoc -->

---

<!-- jsdoc property ButtonDefinition.isPressed -->

### `isPressed`

**Type:** `boolean`

Initial pressed state of the button. Sets `aria-pressed` when provided. Use [`toggleButtonState`](../api.md#togglebuttonstateid-prop-value) to update at runtime.
<!-- /jsdoc -->

Intended for host buttons added via `addButton()`. For plugin buttons, use the reactive `pressedWhen` callback instead.

---

### `isDisabled`

**Type:** `boolean`

Initial disabled state of the button. Sets `aria-disabled` when `true`. Use [`toggleButtonState()`](../api.md#togglebuttonstateid-prop-value) to update at runtime.

---

### `isHidden`

**Type:** `boolean`

Initial hidden state of the button. Sets `display: none` when `true`. Use [`toggleButtonState()`](../api.md#togglebuttonstateid-prop-value) to update at runtime.

---

<!-- jsdoc property ButtonDefinition.onClick -->

### `onClick`

**Type:** `((event: ReactMouseEvent<HTMLElement>, context: CallbackContext) => void) | null`

Click handler for the button. Receives the event and [Context](./context.md).
<!-- /jsdoc -->

```js
onClick: (event, context) => {
  console.log('Button clicked')
}
```

---

## Reactive Callbacks

The following callbacks are evaluated automatically for plugin-defined buttons only. When adding buttons via the host API (`addButton`), use [`toggleButtonState()`](../api.md#togglebuttonstateid-prop-value) to control these states imperatively.

---

<!-- jsdoc property ButtonDefinition.enableWhen -->

### `enableWhen`

**Type:** `(context: CallbackContext) => boolean`

Callback to determine if the button should be enabled. Returns `true` or `false`. Sets `aria-disabled` accordingly. Only evaluated for plugin-defined buttons; use [`toggleButtonState`](../api.md#togglebuttonstateid-prop-value) for host buttons.
<!-- /jsdoc -->

```js
enableWhen: (context) => context.pluginState.isReady
```

---

<!-- jsdoc property ButtonDefinition.excludeWhen -->

### `excludeWhen`

**Type:** `(context: CallbackContext) => boolean`

Callback to determine if the button should be excluded from rendering entirely.
<!-- /jsdoc -->

```js
excludeWhen: (context) => !context.appState.hasPermission
```

---

<!-- jsdoc property ButtonDefinition.hiddenWhen -->

### `hiddenWhen`

**Type:** `(context: CallbackContext) => boolean`

Callback to determine if the button should be hidden. Sets `display: none` if true. Only evaluated for plugin-defined buttons; use [`toggleButtonState`](../api.md#togglebuttonstateid-prop-value) for host buttons.
<!-- /jsdoc -->

```js
hiddenWhen: (context) => context.pluginState.isHidden
```

---

<!-- jsdoc property ButtonDefinition.pressedWhen -->

### `pressedWhen`

**Type:** `(context: CallbackContext) => boolean`

Callback to determine if the button should appear pressed. Sets `aria-pressed` accordingly. Only evaluated for plugin-defined buttons; use [`toggleButtonState`](../api.md#togglebuttonstateid-prop-value) for host buttons.
<!-- /jsdoc -->

```js
pressedWhen: (context) => context.pluginState.isActive
```

---

### `expandedWhen`

**Type:** `function`

Callback to determine if the button should appear expanded. Sets `aria-expanded` accordingly. Typically used for buttons that control collapsible content other than a panel.

```js
expandedWhen: (context) => context.pluginState.isExpanded
```

---

<!-- jsdoc property ButtonDefinition.busyWhen -->

### `busyWhen`

**Type:** `(context: CallbackContext) => boolean`

Callback to determine if the action behind the button is in progress, for example while a check it depends on is running. Sets `aria-busy` accordingly. Evaluated on every render, like a function label.
<!-- /jsdoc -->

```js
busyWhen: (context) => context.pluginState.isChecking
```

---

<!-- jsdoc property ButtonDefinition.variant -->

### `variant`

**Type:** `'primary' | 'tertiary'`

Visual style of the button. `'primary'` fills the button with the primary button colour and `'tertiary'` gives it a border. Without a variant the button has the default map button style.
<!-- /jsdoc -->

---

## Breakpoint Configuration

Each breakpoint (`mobile`, `tablet`, `desktop`) accepts the following properties:

---

<!-- jsdoc property ButtonBreakpointConfig.slot -->

### `slot`

**Type:** `string`
**Required**

The [slot](./slots.md) where the button should appear at this breakpoint. Slots are named regions in the UI layout.
<!-- /jsdoc -->

---

<!-- jsdoc property ButtonBreakpointConfig.order -->

### `order`

**Type:** `number`

For **ungrouped buttons**, this is the button's position within its slot.
<!-- /jsdoc -->

For **grouped buttons**, this is the button's position _within its group_. The group's position within the slot is controlled by `group.slotOrder` instead. If omitted, buttons appear in their declaration order within the group.

---

<!-- jsdoc property ButtonBreakpointConfig.showLabel -->

### `showLabel`

**Type:** `boolean`
**Default:** `true`

Whether to show the label. If `false`, a tooltip is generated from the label instead.
<!-- /jsdoc -->

---

## Menu item properties

Each object in a button's `menuItems` array supports the following properties:

---

<!-- jsdoc property MenuItemDefinition.id -->

### `id`

**Type:** `string`
**Required**

Unique identifier for the menu item. Used to control item state via [`toggleButtonState`](../api.md#togglebuttonstateid-prop-value).
<!-- /jsdoc -->

---

<!-- jsdoc property MenuItemDefinition.label -->

### `label`

**Type:** `string`
**Required**

Display text for the item.
<!-- /jsdoc -->

---

<!-- jsdoc property MenuItemDefinition.onClick -->

### `onClick`

**Type:** `(e: MouseEvent) => void`

Click handler. Receives the native event as its only argument. Not called when `panelId` is set.
<!-- /jsdoc -->

```js
onClick: (event) => console.log('Item clicked')
```

---

<!-- jsdoc property MenuItemDefinition.iconId -->

### `iconId`

**Type:** `string`

Icon identifier from the icon registry.
<!-- /jsdoc -->

---

<!-- jsdoc property MenuItemDefinition.iconSvgContent -->

### `iconSvgContent`

**Type:** `string`

Raw SVG content for the item icon. The outer `<svg>` tag should be excluded.
<!-- /jsdoc -->

---

<!-- jsdoc property MenuItemDefinition.isPressed -->

### `isPressed`

**Type:** `boolean`

Initial checked state of the item. When set, the item renders as `menuitemcheckbox` with `aria-checked` reflecting the pressed state. Use [`toggleButtonState`](../api.md#togglebuttonstateid-prop-value) with the item's `id` to update at runtime.
<!-- /jsdoc -->

Intended for host buttons added via `addButton()`. For plugin buttons, use `pressedWhen` instead.

---

<!-- jsdoc property MenuItemDefinition.pressedWhen -->

### `pressedWhen`

**Type:** `(context: CallbackContext) => boolean`

Reactive callback to determine if the item should appear checked. When set, the item renders as `menuitemcheckbox`. Plugin buttons only.
<!-- /jsdoc -->

```js
pressedWhen: (context) => context.pluginState.selectedOption === 'opt-a'
```

---

<!-- jsdoc property MenuItemDefinition.panelId -->

### `panelId`

**Type:** `string`

Associated panel identifier. When set, selecting the item opens the panel and moves focus to it. The item's `onClick` is not called.
<!-- /jsdoc -->

---

<!-- jsdoc property MenuItemDefinition.keepFocus -->

### `keepFocus`

**Type:** `boolean`
**Default:** `false`

When `true`, focus returns to the menu's trigger button after the item is selected, rather than moving to the panel (if `panelId` is set) or the map viewport.
<!-- /jsdoc -->
