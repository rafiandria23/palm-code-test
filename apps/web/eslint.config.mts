import nextVitals from 'eslint-config-next/core-web-vitals';
import nx from '@nx/eslint-plugin';
import baseConfig from '../../eslint.config.mjs';

const eslintConfig = [
  ...nextVitals,
  ...baseConfig,
  ...nx.configs['flat/react-typescript'],
  {
    // Specs replace next/image with a plain <img>.
    files: ['**/*.spec.tsx'],
    rules: { '@next/next/no-img-element': 'off' },
  },
  {
    ignores: ['.next/**/*'],
  },
];

export default eslintConfig;
