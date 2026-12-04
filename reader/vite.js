import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import katexRender from 'katex';
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import mdx from '@mdx-js/rollup';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import {viteSingleFile} from 'vite-plugin-singlefile';

const leanPaper = 'free-boundary-min-max';
const leanSource = 'https://github.com/Xinze-Li-Moqian/free-boundary-min-max/blob/main/lean/';
const declaration = /^(?:@\[.*?\]\s+(?=(?:noncomputable|protected|private|theorem|lemma|def|abbrev|class|structure|instance)\b))?(?:(?:noncomputable|protected|private)\s+)*(?:theorem|lemma|def|abbrev|class|structure|instance)\s+([^\s({\[:]+)/;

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
      const ids = lines.slice(i, end + 1).join(' ').match(/Card:((?:\s*`[\w:-]+`,?)+)/)?.[1].match(/[\w:-]+/g);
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

function leanCards(root, paper, notationRoot) {
  const id = 'virtual:lean-cards';
  return {
    name: 'lean-cards',
    resolveId: source => source === id ? '\0' + id : null,
    async load(source) {
      if (source !== '\0' + id) return;
      const {codeToHtml} = await import('shiki');
      // Notation cards belong to the shared package, so every paper uses their bare ids.
      const upstream = new Set(readdirSync(notationRoot, {recursive: true}).filter(f => f.endsWith('.mdx')).map(f => f.split('/').pop().slice(0, -4)));
      // A card named `paper:id` belongs to that paper; a bare id is a package or Free Boundary card.
      const key = card => card.includes(':')
        ? card.startsWith(paper + ':') ? card.slice(paper.length + 1) : card
        : paper === leanPaper || upstream.has(card) ? card : leanPaper + ':' + card;
      const cards = {};
      for (const [card, list] of Object.entries(leanDeclarations(root))) {
        cards[key(card)] = await Promise.all(list.map(async ({code, ...entry}) =>
          ({...entry, html: await codeToHtml(code, {lang: 'lean4', theme: 'github-dark-dimmed'})})));
      }
      return 'export default ' + JSON.stringify(cards);
    },
  };
}

// The notation package: one card per file, grouped by category directory. Each notation card's
// meta lists the rows it contributes to the appendix index; TeX is rendered here at build time.
// Lean is the source of a card's symbol and of its rules' statements once they are exported
// (lean/scripts/Export.lean); the hand-written meta.symbol remains the fallback.
function notationIndex(root, katex, leanTexFile) {
  const id = 'virtual:notation-index';
  const tex = (source, displayMode = false) => katexRender.renderToString(source, {...katex, displayMode});
  const escape = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const inline = text => text.split(/\$([^$]+)\$/).map((part, i) => i % 2 ? tex(part) : escape(part)).join('');
  return {
    name: 'notation-index',
    resolveId: source => source === id ? '\0' + id : null,
    load(source) {
      if (source !== '\0' + id) return;
      const categories = JSON.parse(readFileSync(join(root, 'categories.json'), 'utf8'));
      const symbols = {}, owners = {}, ids = [], statements = {}, widths = {};
      const lean = existsSync(leanTexFile) ? JSON.parse(readFileSync(leanTexFile, 'utf8')) : {symbols: {}, statements: []};
      this.addWatchFile(leanTexFile);
      const realized = {};
      for (const {field, instance} of lean.realized ?? []) realized[field] = instance.replace(/^FBMinMax\./, '');
      const stated = {};
      for (const {card, name} of lean.stated ?? []) (stated[card] ??= []).push(name.replace(/^FBMinMax\./, ''));
      const assumptions = {};
      for (const {card, fields} of lean.assumptions ?? []) assumptions[card] = [...new Set([...(assumptions[card] ?? []), ...fields])].sort();
      for (const {card, name, tex: source} of lean.statements) {
        (statements[card] ??= []).push({name: name.replace(/^FBMinMax\./, ''), html: tex(source, true)});
      }
      for (const category of categories) {
        const directory = join(root, category.id);
        this.addWatchFile(directory);
        const cards = readdirSync(directory).filter(f => f.endsWith('.mdx')).map(file => ({id: file.slice(0, -4),
          ...JSON.parse(readFileSync(join(directory, file), 'utf8').match(/^export const meta = (\{.*\});$/m)[1])}));
        ids.push(...cards.map(card => card.id));
        category.entries = cards.filter(c => c.entry === 'notation').sort((a, b) => a.order - b.order).map(card => {
          symbols[card.id] = tex(lean.symbols[card.id] ?? card.symbol);
          if (card.width) widths[card.id] = tex(card.width);
          for (const rule of card.rules ?? []) (owners[rule] ??= []).push(card.id);
          return {id: card.id, name: card.label, symbol: symbols[card.id], summary: inline(card.summary)};
        });
      }
      const relations = {subseteq: tex('\\subseteq'), le: tex('\\le')};
      return 'export default ' + JSON.stringify({categories, symbols, owners, ids, statements, widths, relations, assumptions, realized, stated});
    },
  };
}

export function paperReader(paperUrl, {katex, plugins = [], remark = [], rehype = []}) {
  const urlPath = (path, base) => fileURLToPath(new URL(path, base));
  const slug = new URL('../', paperUrl).pathname.split('/').filter(Boolean).at(-1);
  return defineConfig({
    cacheDir: urlPath('../node_modules/.vite/' + slug, import.meta.url),
    define: {__PAPER__: JSON.stringify(slug)},
    resolve: {alias: {
      '@reader': urlPath('./src', import.meta.url),
      '@paper': urlPath('./src', paperUrl),
    }},
    server: {fs: {allow: [urlPath('../', import.meta.url)]}},
    plugins: [
      ...plugins,
      leanCards(urlPath('../lean', import.meta.url), slug, urlPath('../notation', import.meta.url)),
      notationIndex(urlPath('../notation', import.meta.url), katex, urlPath('../lean/notation-tex.json', import.meta.url)),
      {enforce: 'pre', ...mdx({
        providerImportSource: '@mdx-js/react',
        remarkPlugins: [remarkGfm, remarkMath, ...remark],
        rehypePlugins: [[rehypeKatex, katex], ...rehype],
      })},
      react(), viteSingleFile(),
    ],
  });
}
