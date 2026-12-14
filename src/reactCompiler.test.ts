import { createRequire } from 'node:module';
import { expect, test } from 'vitest';

// The build runs React Compiler through this Babel (vite.config.mjs). The compiler leaves a component it cannot
// compile exactly as written and reports nothing, so a Babel it does not support costs the memoization unseen:
// under Babel 8 it skipped every component whose props have a default value.
const { transformSync } = createRequire(import.meta.url)('@babel/core') as {
  transformSync: (code: string, options: object) => { code: string };
};

test('React Compiler memoizes a component whose props have default values', () => {
  const { code } = transformSync(`export const Greeting = ({ name = 'you' }) => <p>Hello {name}</p>;`, {
    filename: 'Greeting.jsx',
    configFile: false,
    babelrc: false,
    parserOpts: { plugins: ['jsx'] },
    plugins: ['babel-plugin-react-compiler'],
  });

  expect(code).toContain('react/compiler-runtime');
});
