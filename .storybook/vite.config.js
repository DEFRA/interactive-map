// Read by Storybook's Vite builder (see viteConfigPath in main.js). The rest of the Vite config is
// in main.js's viteFinal, which the Vitest plugin also applies.
export default {
  // public/ holds the webpack demo build, not files for Storybook
  publicDir: false
}
