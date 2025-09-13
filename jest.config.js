module.exports = {
  transform: {
    '^.+\.(ts|tsx)$': 'ts-jest',
  },
  testEnvironment: 'jsdom',
  transformIgnorePatterns: [
    "node_modules/(?!(three|tweakpane)/)"
  ],
  moduleNameMapper: {
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
    '^@core/(.*)$': '<rootDir>/src/core/$1',
    '^@plugins/(.*)$': '<rootDir>/src/plugins/$1',
    '^@interfaces/(.*)$': '<rootDir>/src/interfaces/$1',
    '^@studio/(.*)$': '<rootDir>/src/studio/$1',
  },
};