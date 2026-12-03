import tsParser from '@typescript-eslint/parser';
import reactCompilerPlugin from 'eslint-plugin-react-compiler';
import reactHooksPlugin from 'eslint-plugin-react-hooks';

export default [
  {
    ignores: [
      'node_modules/',
      'build/',
      'dist/',
      'coverage/',
      'tests/',
      '**/*.test_.ts',
      'src/crd/app/**',
      // The Playwright e2e suite is type-checked via tsconfig.e2e.json
      // (`pnpm test:e2e:typecheck`), not the src tsconfig the eslint parser uses.
      'e2e/**',
      'playwright.config.ts',
    ],
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        project: './tsconfig.json',
        sourceType: 'module',
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      'react-compiler': reactCompilerPlugin,
      'react-hooks': reactHooksPlugin,
    },
    rules: {
      'react-compiler/react-compiler': 'error',
    },
  },
];
