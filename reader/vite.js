import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import mdx from '@mdx-js/rollup';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import {viteSingleFile} from 'vite-plugin-singlefile';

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
      ...plugins,
      {enforce: 'pre', ...mdx({
        providerImportSource: '@mdx-js/react',
        remarkPlugins: [remarkGfm, remarkMath, ...remark],
        rehypePlugins: [[rehypeKatex, katex], ...rehype],
      })},
      react(), viteSingleFile(),
    ],
  });
}
