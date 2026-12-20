'use strict';

const { readdirSync } = require('node:fs');
const { join } = require('node:path');
const { Sequelize } = require('sequelize');

// Matches docker-compose.test.yml. Always applied over the real environment, so
// tests can never reach a real database or bucket.
const env = {
  DB_SSL: 'false',
  DB_HOST: '127.0.0.1',
  DB_PORT: '55432',
  DB_USER: 'palm_code',
  DB_PASSWORD: 'palm_code',
  DB_NAME: 'palm_code',
  JWT_SECRET: 'test',
  AWS_ENDPOINT_URL_S3: 'http://127.0.0.1:59090',
  AWS_REGION: 'us-west-1',
  AWS_ACCESS_KEY_ID: 'test',
  AWS_SECRET_ACCESS_KEY: 'test',
  AWS_S3_BUCKET_NAME: 'palm-code',
};

/** Recreates the test database from the real migrations and seeders. */
async function resetDatabase() {
  const sequelize = new Sequelize(env.DB_NAME, env.DB_USER, env.DB_PASSWORD, {
    dialect: 'postgres',
    host: env.DB_HOST,
    port: Number(env.DB_PORT),
    logging: false,
  });

  try {
    await sequelize.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');

    for (const directory of ['migrations', 'seeders']) {
      const path = join(__dirname, 'db', directory);

      for (const file of readdirSync(path).sort()) {
        await require(join(path, file)).up(
          sequelize.getQueryInterface(),
          Sequelize,
        );
      }
    }
  } finally {
    await sequelize.close();
  }
}

module.exports = { env, resetDatabase };

// `node apps/api/test-support.js` serves the built API on a fresh test database.
if (require.main === module) {
  Object.assign(process.env, env, {
    API_HOST: '127.0.0.1',
    API_PORT: '53000',
  });

  resetDatabase().then(
    () => require(join(__dirname, '../../dist/apps/api/main.js')),
    (err) => {
      console.error(err);
      process.exit(1);
    },
  );
}
