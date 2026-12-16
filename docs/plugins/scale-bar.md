# Scale Bar Plugin

<!-- jsdoc-source plugins/scale-bar/src -->

Displays the current map scale and updates as the user zooms.

## Usage

```js
import createScaleBarPlugin from '@defra/interactive-map/plugins/scale-bar'

const scaleBarPlugin = createScaleBarPlugin({
  units: 'metric'
})

const interactiveMap = new InteractiveMap('map', {
  plugins: [scaleBarPlugin]
})
```

## Options

Options are passed to the factory function when creating the plugin.

---

<!-- jsdoc property ScaleBarPluginOptions.units -->

### `units`

**Type:** `'metric' | 'imperial'`
**Default:** `'metric'`

The unit system used to display the scale. `'metric'` shows metres and kilometres, `'imperial'` shows feet and miles.
<!-- /jsdoc -->

```js
createScaleBarPlugin({ units: 'imperial' })
```

---

<!-- jsdoc property ScaleBarPluginOptions.manifest -->

### `manifest`

**Type:** `Partial<PluginManifest>`

Overrides for the plugin's buttons, panels and controls, matched by `id`. See [`PluginDescriptor.manifest`](./plugin-descriptor.md#manifest).
<!-- /jsdoc -->

---

## Methods

This plugin does not expose any public methods.

## Events

This plugin does not emit any custom events.
