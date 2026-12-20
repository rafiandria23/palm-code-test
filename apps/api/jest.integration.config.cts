const unitConfig = require('./jest.config.cts');
const { env } = require('./test-support.js');

Object.assign(process.env, env);

module.exports = {
  ...unitConfig,
  displayName: 'api-integration',
  silent: true,
  testMatch: ['<rootDir>/src/**/*.integration.spec.ts'],
  testPathIgnorePatterns: ['/node_modules/'],
  transformIgnorePatterns: ['/node_modules/', '\\.js$'],
  collectCoverageFrom: ['src/**/*.ts', '!src/**/*.spec.ts', '!src/main.ts'],
  coverageDirectory: '../../coverage/apps/api-integration',
  coverageThreshold: {},
};
