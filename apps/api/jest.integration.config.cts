const unitConfig = require('./jest.config.cts');

// Always overwritten, so these tests can never reach a real database or bucket.
Object.assign(process.env, {
  DB_SSL: 'false',
  DB_HOST: '127.0.0.1',
  DB_PORT: '55432',
  DB_USER: 'palm_code',
  DB_PASSWORD: 'palm_code',
  DB_NAME: 'palm_code',
  JWT_SECRET: 'integration',
  AWS_ENDPOINT_URL_S3: 'http://127.0.0.1:59090',
  AWS_REGION: 'us-west-1',
  AWS_ACCESS_KEY_ID: 'test',
  AWS_SECRET_ACCESS_KEY: 'test',
  AWS_S3_BUCKET_NAME: 'palm-code',
});

module.exports = {
  ...unitConfig,
  displayName: 'api-integration',
  silent: true,
  testMatch: ['<rootDir>/src/**/*.integration.spec.ts'],
  testPathIgnorePatterns: ['/node_modules/'],
  collectCoverageFrom: ['src/**/*.ts', '!src/**/*.spec.ts', '!src/main.ts'],
  coverageDirectory: '../../coverage/apps/api-integration',
  coverageThreshold: {},
};
