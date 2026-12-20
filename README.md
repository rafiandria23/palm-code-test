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
# Run all apps
yarn nx run-many -t dev
```

## API Docs

Available at `/`.

## License

[MIT](LICENSE)
