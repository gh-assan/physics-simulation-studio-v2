module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/test/setup.ts'],
  testMatch: ['<rootDir>/test/**/*.test.ts', '<rootDir>/src/plugins/**/__tests__/**/*.test.ts'],
  verbose: false,
  silent: false,
  transform: {
    '^.+\.tsx?': 'ts-jest',
    '^.+\.js': 'ts-jest',
  },
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  transformIgnorePatterns: [
    '/node_modules/(?!(uuid|tweakpane)).+\.js'
  ],
  moduleNameMapper: {
    '\.(css|less|scss|sass)': 'identity-obj-proxy',
    '^@core/(.*)': '<rootDir>/src/core/$1',
    '^@plugins/(.*)': '<rootDir>/src/plugins/$1',
    '^@interfaces/(.*)': '<rootDir>/src/interfaces/$1',
    '^@studio/(.*)': '<rootDir>/src/studio/$1',
    '^@infrastructure/(.*)': '<rootDir>/src/infrastructure/$1',
    '^@rendering/(.*)': '<rootDir>/src/rendering/$1',
    '^@test/(.*)': '<rootDir>/test/$1',
  },
};
