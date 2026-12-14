export default {
  extends: ['stylelint-config-gds'],
  rules: {
    'color-function-alias-notation': null,
    'property-no-deprecated': null,
    'selector-no-qualifying-type': null
  },
  plugins: ['stylelint-scss'],
  ignoreFiles: ['node_modules/**/*', 'dist/**/*'],
  overrides: [
    {
      files: ['**/*.scss'],
      rules: {
        // Disable duplicate selectors check in SCSS files only
        'no-duplicate-selectors': null
      }
    },
    {
      files: ['**/*.js', '**/*.jsx'],
      rules: {
        'react/prop-types': 'off'
      }
    }
  ]
}
