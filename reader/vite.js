import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import mdx from '@mdx-js/rollup';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import {viteSingleFile} from 'vite-plugin-singlefile';

const leanPaper = 'free-boundary-min-max';
const leanSource = 'https://github.com/Xinze-Li-Moqian/free-boundary-min-max/blob/main/lean/';
const declaration = /^(?:@\[[^\]]*\]\s*)?(?:(?:noncomputable|protected|private)\s+)*(?:theorem|lemma|def|abbrev|class|structure|instance)\s+([^\s({\[:]+)/;

// A Lean docstring opening with "Card: `id`, `id`." links its declaration to those cards.
function leanDeclarations(root) {
  const cards = {};
  for (const file of readdirSync(join(root, 'FBMinMax'), {recursive: true}).filter(f => f.endsWith('.lean'))) {
    const path = 'FBMinMax/' + file;
    const lines = readFileSync(join(root, path), 'utf8').split('\n');
    let namespace = '', owner = '';
    for (let i = 0; i < lines.length; i++) {
      namespace = lines[i].match(/^namespace (\S+)/)?.[1] ?? (lines[i].startsWith('end ' + namespace) ? '' : namespace);
      owner = lines[i].match(declaration)?.[1] ?? owner;
      if (!lines[i].trimStart().startsWith('/--')) continue;
      let end = i;
      while (!lines[end].includes('-/')) end++;
      const ids = lines.slice(i, end + 1).join(' ').match(/Card:((?:\s*`[\w-]+`,?)+)/)?.[1].match(/[\w-]+/g);
      const line = end + 1 + lines.slice(end + 1).findIndex(l => l.trim());
      const name = lines[line].match(declaration)?.[1]
        ?? owner + '.' + lines[line].match(/^\s+([\w']+)\s*:/)?.[1];
      const whole = /^(?:class|structure)\b/.test(lines[line]);
      let last = line;
      while (lines[last + 1]?.trim() && (whole || !/^\s*(?:\/--|end\b)/.test(lines[last + 1]))) last++;
      const code = lines.slice(line, last + 1).join('\n');
      for (const id of ids ?? []) {
        (cards[id] ??= []).push({name: (namespace ? namespace + '.' : '') + name, code,
          file: path, line: line + 1, href: leanSource + path + '#L' + (line + 1)});
      }
      i = end;
    }
  }
  return cards;
}

function leanCards(root, paper) {
  const id = 'virtual:lean-cards';
  return {
    name: 'lean-cards',
    resolveId: source => source === id ? '\0' + id : null,
    async load(source) {
      if (source !== '\0' + id) return;
      const {codeToHtml} = await import('shiki');
      const prefix = paper === leanPaper ? '' : leanPaper + ':';
      const cards = {};
      for (const [card, list] of Object.entries(leanDeclarations(root))) {
        cards[prefix + card] = await Promise.all(list.map(async ({code, ...entry}) =>
          ({...entry, html: await codeToHtml(code, {lang: 'lean4', theme: 'github-dark-dimmed'})})));
      }
      return 'export default ' + JSON.stringify(cards);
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
      ...plugins,
      leanCards(urlPath('../lean', import.meta.url), slug),
      {enforce: 'pre', ...mdx({
        providerImportSource: '@mdx-js/react',
        remarkPlugins: [remarkGfm, remarkMath, ...remark],
        rehypePlugins: [[rehypeKatex, katex], ...rehype],
      })},
      react(), viteSingleFile(),
    ],
  });
}
