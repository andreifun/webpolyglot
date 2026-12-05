import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import dts from 'rollup-plugin-dts';

const external = [
  'react',
  'react-dom',
  'react/jsx-runtime',
  'react/jsx-dev-runtime',
  'next/headers',
];

// One file per entry: `webpolyglot` (React and core), `webpolyglot/core`
// (no React, safe on servers), `webpolyglot/react`, `webpolyglot/next`.
const entries = ['index', 'core', 'react', 'next'];
const input = Object.fromEntries(entries.map((name) => [name, `src/${name}.${name === 'react' ? 'tsx' : 'ts'}`]));

// Keeps the 'use client' directive at the top of the React entries.
const useClient = {
  name: 'use-client',
  renderChunk(code, chunk) {
    const isReact = chunk.isEntry ? ['index', 'react'].includes(chunk.name) : chunk.moduleIds.some((id) => id.endsWith('react.tsx'));
    return isReact && !code.startsWith("'use client'") ? `'use client';\n${code}` : null;
  },
};

export default [
  {
    input,
    output: [
      { dir: 'dist', format: 'cjs', entryFileNames: '[name].js', chunkFileNames: 'chunks/[name]-[hash].js', sourcemap: true, exports: 'named' },
      { dir: 'dist', format: 'esm', entryFileNames: '[name].mjs', chunkFileNames: 'chunks/[name]-[hash].mjs', sourcemap: true },
    ],
    plugins: [resolve({ browser: true }), commonjs(), typescript({ tsconfig: './tsconfig.json' }), useClient],
    external,
    onwarn(warning, warn) {
      // The directive is re-added by `useClient` after bundling.
      if (warning.code === 'MODULE_LEVEL_DIRECTIVE') return;
      warn(warning);
    },
  },
  ...entries.map((name) => ({
    input: `dist/${name}.d.ts`,
    output: [{ file: `dist/${name}.d.ts`, format: 'esm' }],
    plugins: [dts()],
    external: [...external, /\.css$/],
  })),
];
