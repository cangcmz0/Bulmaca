import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

export default defineConfig(({ mode }) => ({
  base: './',
  build: {
    target: 'es2020',
    // Small sounds are inlined; the cat portraits and room pictures stay separate files in the app, but the single-file artifact build has to inline everything.
    assetsInlineLimit: (file: string, content: Buffer) =>
      mode === 'artifact' || (!/[\\/]assets[\\/](cats|rooms)[\\/]/.test(file) && content.length < 100000),
    // `vite build --mode artifact`: one JS file (no lazy chunks) so it can be inlined into a
    // single shareable HTML page; output in dist-artifact/.
    ...(mode === 'artifact' ? { outDir: 'dist-artifact', rollupOptions: { output: { inlineDynamicImports: true } } } : {}),
  },
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
}));
