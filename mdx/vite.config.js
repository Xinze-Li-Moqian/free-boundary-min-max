import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import mdx from '@mdx-js/rollup';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import macros from './math-macros.json' with { type: 'json' };
import { viteSingleFile } from 'vite-plugin-singlefile';

// The notes are .mdx files: Markdown with TeX (remark-math, typeset by KaTeX) and tables (remark-gfm), and the
// components of src/components/mdx.jsx, which every file gets from the MDXProvider of main.jsx.
// `npm run build` produces one self-contained dist/index.html (scripts, styles and KaTeX fonts inlined) that
// opens offline.
export default defineConfig({
  plugins: [
    {
      enforce: 'pre',
      ...mdx({ remarkPlugins: [remarkGfm, remarkMath], rehypePlugins: [[rehypeKatex, { macros }]], providerImportSource: '@mdx-js/react' }),
    },
    react(),
    viteSingleFile(),
  ],
});
