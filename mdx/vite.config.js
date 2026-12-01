import { paperFigures } from './build/figures.js';
import { allowMathObject, mathObjects } from './build/math-objects.js';
import { formulaReadings, linkReadings, readingComponents } from './build/formula-readings.js';
import { termCards } from './build/term-cards.js';
import { typedMath } from './build/typed-math.js';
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
const mathMacros = { ...macros, '\\objref': '\\href{paper-object:#1}{#2}' };

export default defineConfig({
  plugins: [
    paperFigures(),
    termCards(),
    formulaReadings(),
    {
      enforce: 'pre',
      ...mdx({
        remarkPlugins: [remarkGfm, remarkMath, [typedMath, { macros: mathMacros }], [readingComponents, { macros: mathMacros }]],
        rehypePlugins: [[rehypeKatex, { macros: mathMacros, trust: allowMathObject }], mathObjects, linkReadings],
        providerImportSource: '@mdx-js/react',
      }),
    },
    react(),
    viteSingleFile(),
  ],
});
