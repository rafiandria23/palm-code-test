# Palm Code Test

[![CI](https://github.com/rafiandria23/palm-code-test/actions/workflows/ci.yaml/badge.svg?branch=main)](https://github.com/rafiandria23/palm-code-test/actions/workflows/ci.yaml)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=rafiandria23_palm-code-test&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=rafiandria23_palm-code-test)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=rafiandria23_palm-code-test&metric=coverage)](https://sonarcloud.io/summary/new_code?id=rafiandria23_palm-code-test)

Test for Palm Code.

## Tech Stack

### [API](apps/api/)

- [Nest.js](https://nestjs.com)
- [Sequelize](https://sequelize.org)

### [Web](apps/web/)

- [Next.js](https://nextjs.org)
- [Redux Toolkit](https://redux-toolkit.js.org)
- [MUI](https://mui.com)

## Environment

Environment variables are available in `.env.example` file inside each app.

## Installation

```zsh
# Enable Corepack
corepack enable

# Install project dependencies
yarn
```

## Development

```zsh
# Start Postgres and a local S3, on the DB_PORT from apps/api/.env.
# Data is kept in docker/volumes.
docker compose --env-file apps/api/.env up -d --wait

# Create the tables, then add the countries and surfboards (once per database)
yarn nx run api:migrate
yarn nx run api:seed

# Run all apps
yarn nx run-many -t dev
```

## Testing

```zsh
# Unit tests
yarn nx run-many -t test

# Integration and e2e tests, against a disposable Postgres and S3
docker compose -f docker-compose.test.yml up -d --wait
yarn nx run-many -t integration-test
yarn nx run api-e2e:e2e
yarn playwright install --only-shell chromium
yarn nx run web-e2e:e2e
docker compose -f docker-compose.test.yml down -v
```

## API Docs

Available at `/`.

## License

[MIT](LICENSE)
