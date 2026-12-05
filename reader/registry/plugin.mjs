// `virtual:objects`: what the reader of one paper knows about every object, keyed by the id under
// which that reader holds the object. It joins the notation package's index, the Lean
// declarations tagged with a card, and the export of Lean's symbols, statements and status.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import katexRender from 'katex';
import { buildRegistry, metaOf, PAPERS, ROOT, usesOf } from './registry.mjs';
import { localKey, resolveReference, PACKAGE } from './resolve.js';

const LEAN = join(ROOT, 'lean');
const LEAN_SOURCE = 'https://github.com/Xinze-Li-Moqian/free-boundary-min-max/blob/main/lean/';
const LEAN_HOME = 'free-boundary-min-max';   // a bare Lean card tag is a package or Free Boundary card
const DECLARATION = /^(?:@\[.*?\]\s+(?=(?:noncomputable|protected|private|theorem|lemma|def|abbrev|class|structure|instance)\b))?(?:(?:noncomputable|protected|private)\s+)*(?:theorem|lemma|def|abbrev|class|structure|instance)\s+([^\s({\[:]+)/;
const short = name => name.replace(/^FBMinMax\./, '');

// A Lean docstring opening with "Card: `id`, `id`." links its declaration to those cards.
function leanDeclarations() {
  const cards = [];
  for (const file of readdirSync(join(LEAN, 'FBMinMax'), { recursive: true }).filter(f => f.endsWith('.lean'))) {
    const path = 'FBMinMax/' + file;
    const lines = readFileSync(join(LEAN, path), 'utf8').split('\n');
    let namespace = '', owner = '';
    for (let i = 0; i < lines.length; i++) {
      namespace = lines[i].match(/^namespace (\S+)/)?.[1] ?? (lines[i].startsWith('end ' + namespace) ? '' : namespace);
      owner = lines[i].match(DECLARATION)?.[1] ?? owner;
      if (!lines[i].trimStart().startsWith('/--')) continue;
      let end = i;
      while (!lines[end].includes('-/')) end++;
      const ids = lines.slice(i, end + 1).join(' ').match(/Card:((?:\s*`[\w:-]+`,?)+)/)?.[1].match(/[\w:-]+/g);
      const line = end + 1 + lines.slice(end + 1).findIndex(l => l.trim());
      const name = lines[line].match(DECLARATION)?.[1] ?? owner + '.' + lines[line].match(/^\s+([\w']+)\s*:/)?.[1];
      const whole = /^(?:class|structure)\b/.test(lines[line]);
      let last = line;
      while (lines[last + 1]?.trim() && (whole || !/^\s*(?:\/--|end\b)/.test(lines[last + 1]))) last++;
      for (const card of ids ?? []) cards.push({ card, name: (namespace ? namespace + '.' : '') + name,
        code: lines.slice(line, last + 1).join('\n'), file: path, line: line + 1, href: LEAN_SOURCE + path + '#L' + (line + 1) });
      i = end;
    }
  }
  return cards;
}

export function objectsPlugin({ paper, katex }) {
  const id = 'virtual:objects';
  const tex = (source, displayMode = false) => katexRender.renderToString(source, { ...katex, displayMode });
  const escape = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const inline = text => text.split(/\$([^$]+)\$/).map((part, i) => i % 2 ? tex(part) : escape(part)).join('');
  return {
    name: 'objects',
    resolveId: source => source === id ? '\0' + id : null,
    async load(source) {
      if (source !== '\0' + id) return;
      const { codeToHtml } = await import('shiki');
      const registry = buildRegistry();
      const context = { packageIds: registry.packageIds, aliases: registry.aliases };
      // Lean writes a card as its owner would: a bare tag is a package or Free Boundary card.
      const keyOf = card => localKey(resolveReference(card, { ...context, owner: null, paper: LEAN_HOME }), paper);
      const info = {};
      const at = card => info[keyOf(card)] ??= {};

      // A card's place in the Lean development orders the rules listed under another card.
      const FILES = ['Model', 'Interval', 'Operations', 'Height', 'Sweepout', 'Slices', 'Euclidean', 'Sharp'];
      const position = {};
      for (const { card, file, line } of leanDeclarations()) {
        const rank = FILES.findIndex(name => file.includes('/' + name)) * 1e5 + line;
        position[keyOf(card)] = Math.min(position[keyOf(card)] ?? Infinity, rank);
      }
      for (const { card, code, ...declaration } of leanDeclarations()) {
        const html = await codeToHtml(code, { lang: 'lean4', theme: 'github-dark-dimmed' });
        (at(card).lean ??= []).push({ ...declaration, name: short(declaration.name), html });
      }
      const exportFile = join(LEAN, 'notation-tex.json');
      this.addWatchFile(exportFile);
      const lean = existsSync(exportFile) ? JSON.parse(readFileSync(exportFile, 'utf8')) : {};
      for (const { card, name, tex: source } of lean.statements ?? []) (at(card).statements ??= []).push({ name: short(name), html: tex(source, true) });
      for (const { card, fields } of lean.assumptions ?? []) at(card).fields = [...new Set([...(at(card).fields ?? []), ...fields])].sort();
      for (const { card, name } of lean.stated ?? []) (at(card).stated ??= []).push(short(name));
      const realized = Object.fromEntries((lean.realized ?? []).map(({ field, instance }) => [field, short(instance)]));
      // A rule is about the cards its Lean statement mentions; a card's rules are the converse.
      // MDX lists rules only where no Lean statement says so.
      const relate = (rule, card) => {
        const [r, c] = [keyOf(rule), keyOf(card)];
        if (r === c) return;
        for (const [key, field, other] of [[c, 'rules', r], [r, 'about', c]]) {
          const list = (info[key] ??= {})[field] ??= [];
          if (!list.includes(other)) list.push(other);
        }
      };

      // A category holding only rows owned by a paper has no directory of its own.
      const filesOf = directory => existsSync(directory) ? readdirSync(directory).filter(f => f.endsWith('.mdx')) : [];
      // The notation package: its categories, rows, symbols, rules and inclusion chains.
      const categories = JSON.parse(readFileSync(join(ROOT, PACKAGE, 'categories.json'), 'utf8'));
      const metas = new Map();
      for (const category of categories) {
        for (const file of filesOf(join(ROOT, PACKAGE, category.id))) {
          metas.set(file.slice(0, -4), metaOf(readFileSync(join(ROOT, PACKAGE, category.id, file), 'utf8')));
        }
      }
      for (const { rule, card } of lean.uses ?? []) {
        if (metas.get(rule)?.entry === 'rule' && metas.get(card)?.entry === 'notation') relate(rule, card);
      }
      for (const [card, meta] of metas) for (const rule of meta.rules ?? []) relate(rule, card);
      for (const entry of Object.values(info)) entry.rules?.sort((a, b) => (position[a] ?? Infinity) - (position[b] ?? Infinity));
      for (const category of categories) {
        const directory = join(ROOT, PACKAGE, category.id);
        // Vite's dev server resolves every watched path as an import of this module, and a
        // directory does not resolve, so watch the card files themselves.
        for (const file of filesOf(directory)) this.addWatchFile(join(directory, file));
        const cards = filesOf(directory)
          .map(file => ({ id: file.slice(0, -4), ...metaOf(readFileSync(join(directory, file), 'utf8')) }));
        const rows = cards.filter(card => card.entry === 'notation').map(card => {
          const entry = info[card.id] ??= {};
          entry.symbol = tex(lean.symbols?.[card.id] ?? card.symbol);
          if (card.width) entry.width = tex(card.width);
          return { id: card.id, order: card.order, name: inline(card.label), symbol: entry.symbol, summary: inline(card.summary) };
        });
        // A paper's own object can be a row too, when its meta names a place in the appendix: the
        // row is a view of that object, not a second card for it.
        for (const [key, record] of registry.objects) {
          const row = record.meta?.notation;
          if (!row || row.category !== category.id) continue;
          const id = localKey({ home: record.home, id: key.slice(key.indexOf(':') + 1) }, paper);
          const entry = info[id] ??= {};
          const symbol = lean.symbols?.[key.slice(key.indexOf(':') + 1)] ?? row.symbol;
          if (symbol) entry.symbol = tex(symbol);
          rows.push({ id, order: row.order, name: inline(row.name), symbol: entry.symbol, summary: inline(row.summary) });
        }
        category.entries = rows.sort((a, b) => a.order - b.order).map(({ order, ...row }) => row);
      }
      // Where each object is used: the places in this paper, and a count for each other paper.
      for (const [target, places] of usesOf(registry)) {
        const [home, id] = target.includes(':') ? [target.slice(0, target.indexOf(':')), target.slice(target.indexOf(':') + 1)] : [PACKAGE, target];
        const entry = info[localKey({ home, id }, paper)] ??= {};
        for (const place of places) {
          if (place.paper === paper || place.paper === PACKAGE) {
            const at = place.chapter ? { chapter: place.chapter }
              : { to: localKey(place.object.includes(':') ? { home: place.paper, id: place.object.slice(place.object.indexOf(':') + 1) }
                : { home: PACKAGE, id: place.object }, paper) + (place.part ? '#' + place.part : '') };
            (entry.usedBy ??= []).push(at);
          } else {
            (entry.elsewhere ??= {})[place.paper] = (entry.elsewhere[place.paper] ?? 0) + 1;
          }
        }
      }
      const relations = { subseteq: tex('\\subseteq'), le: tex('\\le') };
      return 'export default ' + JSON.stringify({ paper, packageIds: [...registry.packageIds], aliases: registry.aliases,
        categories, relations, realized, info });
    },
  };
}

// `virtual:catalog`: the MDX modules a paper shows besides its own: the cards of the notation
// package, and the cards it borrows from the other paper together with their parts, proofs and
// setups. Both are derived from the registry; no paper lists them by hand.
export function catalogPlugin({ paper }) {
  const id = 'virtual:catalog';
  return {
    name: 'catalog',
    resolveId: source => source === id ? '\0' + id : null,
    load(source) {
      if (source !== '\0' + id) return;
      const registry = buildRegistry();
      const imports = [];
      const module = path => { imports.push(path); return 'm' + (imports.length - 1); };
      const entries = (rows, star) => '{' + rows.map(([key, path]) => JSON.stringify(key) + ':' + module(path) + (star ? '' : '.default')).join(',') + '}';
      const pkg = [], cards = [], proofs = [], parts = [], setups = [];
      for (const record of registry.objects.values()) {
        if (record.home === PACKAGE) pkg.push(['./objects/' + record.id + '.mdx', join(ROOT, record.source)]);
      }
      const readings = [];
      for (const other of PAPERS.filter(p => p !== paper)) {
        const { borrowed, setups: used } = registry.borrowed[paper][other];
        const src = join(ROOT, 'papers', other, 'mdx/src');
        for (const local of borrowed) {
          const record = registry.objects.get(other + ':' + local);
          if (record.kind === 'reading') { readings.push(local); continue; }
          if (record.kind === 'term') continue;
          const directory = record.source.split('/').at(-2);
          cards.push([other + ':' + local, join(ROOT, record.source), directory]);
          for (const name of record.parts) parts.push(['./parts/' + other + ':' + local + '/' + name + '.mdx', join(src, 'parts', local, name + '.mdx')]);
          if (record.proof) proofs.push(['./proofs/' + other + ':' + local + '.mdx', join(src, 'proofs', local + '.mdx')]);
        }
        for (const setup of used) setups.push(['./contexts/' + other + ':' + setup + '.mdx', join(src, 'contexts', setup + '.mdx')]);
      }
      const body = [
        'export const packageModules = ' + entries(pkg, true) + ';',
        'export const borrowedCards = {' + cards.map(([key, path, directory]) =>
          JSON.stringify(key) + ':{directory:' + JSON.stringify(directory) + ',entry:' + module(path) + '}').join(',') + '};',
        'export const borrowedProofs = ' + entries(proofs) + ';',
        'export const borrowedParts = ' + entries(parts, true) + ';',
        'export const borrowedSetups = ' + entries(setups) + ';',
        'export const borrowedReadings = ' + JSON.stringify(readings) + ';',
      ];
      return imports.map((path, i) => 'import * as m' + i + ' from ' + JSON.stringify(path) + ';').join('\n') + '\n' + body.join('\n');
    },
  };
}

/** The formula readings a paper borrows, for the reading plugin of the paper they come from. */
export function borrowedReadings(paper) {
  const registry = buildRegistry();
  return Object.values(registry.borrowed[paper]).flatMap(({ borrowed }) =>
    [...borrowed].filter(local => [...registry.objects.values()].some(r => r.kind === 'reading' && r.id.endsWith(':' + local))));
}
