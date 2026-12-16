# ControlDefinition

<!-- jsdoc-source src/types.js -->

Defines a custom control component that can be rendered in the UI at various breakpoints.

## Properties

---

<!-- jsdoc property ControlDefinition.id -->

### `id`

**Type:** `string`
**Required**

Unique control identifier.
<!-- /jsdoc -->

---

<!-- jsdoc property ControlDefinition.label -->

### `label`

**Type:** `string`
**Required**

Accessible label for the control.
<!-- /jsdoc -->

---

<!-- jsdoc property ControlDefinition.render -->

### `render`

**Type:** `ComponentType`

A React/Preact component to render. Receives [Context](./context.md) as props (or [`PluginContext`](./context.md#properties) when used in a plugin manifest).
<!-- /jsdoc -->

```jsx
const MyControl = ({ context }) => {
  const { appState, pluginState } = context
  return <div>Custom control content</div>
}
```

Core renders the component inside a wrapper element, `<div class="im-c-control-wrapper im-c-control-wrapper--{id}">` (the id kebab-cased), as it does for buttons (`im-c-button-wrapper--{id}`). The wrapper is `display: contents`, so it doesn't affect layout, but your control isn't a direct child of its slot, so write CSS selectors with that in mind.

> [!NOTE]
> Use `render` when defining controls in a plugin manifest. For API methods like `addControl()`, use `html` instead.

---

<!-- jsdoc property ControlDefinition.html -->

### `html`

**Type:** `string`

HTML content to render in the control.
<!-- /jsdoc -->

> [!NOTE]
> Use `html` when adding controls via API methods like `addControl()`. For plugin manifests with dynamic content, use `render` instead.

---

<!-- jsdoc property ControlDefinition.mobile -->

### `mobile`

**Type:** `ControlBreakpointConfig`
**Required**

Mobile breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
<!-- /jsdoc -->

---

<!-- jsdoc property ControlDefinition.tablet -->

### `tablet`

**Type:** `ControlBreakpointConfig`
**Required**

Tablet breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
<!-- /jsdoc -->

---

<!-- jsdoc property ControlDefinition.desktop -->

### `desktop`

**Type:** `ControlBreakpointConfig`
**Required**

Desktop breakpoint configuration. See [Breakpoint Configuration](#breakpoint-configuration) below.
<!-- /jsdoc -->

---

## Breakpoint Configuration

Each breakpoint (`mobile`, `tablet`, `desktop`) accepts the following properties:

<!-- jsdoc property ControlBreakpointConfig.slot -->

### `slot`

**Type:** `string`
**Required**

The [slot](./slots.md) where the control should appear at this breakpoint. Slots are named regions in the UI layout. A control can also target a panel's body directly — including a panel registered by a different plugin — see [Panel-Injected Controls](./slots.md#panel-injected-controls).
<!-- /jsdoc -->

---

<!-- jsdoc property ControlBreakpointConfig.order -->

### `order`

**Type:** `number`

Position within the slot (or, when targeting a panel, within that panel's body). See [Ordering](./slots.md#ordering).
<!-- /jsdoc -->

---

<!-- jsdoc property ControlBreakpointConfig.tab -->

### `tab`

**Type:** `string`

Groups this control into a tab within its target panel, alongside the panel's own content and any other controls targeting it. See [Panel Tabs](./slots.md#panel-tabs).
<!-- /jsdoc -->
