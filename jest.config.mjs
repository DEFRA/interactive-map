export default {
  workerIdleMemoryLimit: '512MB',
  collectCoverage: true,
  coverageDirectory: 'coverage',
  cacheDirectory: '.jest-cache',
  collectCoverageFrom: [
    '**/*.{js,jsx}',
    // Source modules written as .mjs, such as the MapLibre provider's bngTransform.mjs
    '{src,plugins,providers}/**/*.mjs'
  ],
  projects: [
    {
      displayName: 'unit-tests',
      testEnvironment: 'jsdom',
      transform: {
        '\\.m?jsx?$': 'babel-jest'
      },
      setupFilesAfterEnv: ['jest-expect-message', '<rootDir>/jest.setup.js'],
      testMatch: [
        '<rootDir>/src/**/*.test.[jt]s?(x)',
        '<rootDir>/plugins/**/*.test.[jt]s?(x)',
        '<rootDir>/providers/**/*.test.[jt]s?(x)'
      ],
      testPathIgnorePatterns: ['<rootDir>/src/test-utils.js'],
      coveragePathIgnorePatterns: [
        '/__mocks__/',
        '<rootDir>/test/',
        '<rootDir>/.storybook/',
        '<rootDir>/vitest.config.js',
        '/__data__/',
        '/node_modules/',
        '<rootDir>/public',
        '<rootDir>/src/index.umd.js',
        '<rootDir>/stylelint.config.js',
        '<rootDir>/coverage',
        '<rootDir>/demo',
        '<rootDir>/src/test-utils.js',
        '__helpers__',
        '<rootDir>/providers/esri',
        '<rootDir>/providers/open-names',
        '<rootDir>/providers/openlayers',
        '<rootDir>/plugins/draw-es',
        '<rootDir>/plugins/frame',
        '<rootDir>/plugins/map-styles',
        '<rootDir>/plugins/scale-bar',
        '<rootDir>/plugins/use-location',
        '<rootDir>/.docusaurus',
        '<rootDir>/build/',
        '/dist/'
      ],
      // maplibre-gl only exports an `import` condition, which Jest's resolver does not use
      moduleNameMapper: {
        '^maplibre-gl$':
          '<rootDir>/node_modules/maplibre-gl/dist/maplibre-gl.mjs'
      },
      transformIgnorePatterns: []
    }
  ]
}
