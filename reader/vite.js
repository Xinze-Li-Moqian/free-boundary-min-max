import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import mdx from '@mdx-js/rollup';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import {viteSingleFile} from 'vite-plugin-singlefile';
import {catalogPlugin, objectsPlugin} from './registry/plugin.mjs';
import {cardMath} from './registry/card-math.mjs';
import {selfReferences, summaryIcons} from './registry/markup.mjs';

// Every build first checks the object graph: an unresolved reference or a duplicate id stops it.
function objectCheck(script) {
  return {
    name: 'object-check',
    buildStart() {
      try { execFileSync(process.execPath, [script], {stdio: 'pipe'}); }
      catch (error) { throw Error('Object check failed:\n' + error.stdout); }
    },
  };
}

export function paperReader(paperUrl, {katex, plugins = [], remark = [], rehype = []}) {
  const urlPath = (path, base) => fileURLToPath(new URL(path, base));
  const slug = new URL('../', paperUrl).pathname.split('/').filter(Boolean).at(-1);
  return defineConfig({
    cacheDir: urlPath('../node_modules/.vite/' + slug, import.meta.url),
    resolve: {alias: {
      '@reader': urlPath('./src', import.meta.url),
      '@paper': urlPath('./src', paperUrl),
    }},
    server: {fs: {allow: [urlPath('../', import.meta.url)]}},
    plugins: [
      objectCheck(urlPath('./registry/check.mjs', import.meta.url)),
      ...plugins,
      objectsPlugin({paper: slug, katex}),
      catalogPlugin({paper: slug}),
      {enforce: 'pre', ...mdx({
        providerImportSource: '@mdx-js/react',
        remarkPlugins: [remarkGfm, remarkMath, cardMath, selfReferences, summaryIcons, ...remark],
        rehypePlugins: [[rehypeKatex, katex], ...rehype],
      })},
      // The single file is what a build ships; in development it would pin the base to './', and
      // the workspace server serves each reader under its own path.
      react(), {...viteSingleFile(), apply: 'build'},
    ],
  });
}
