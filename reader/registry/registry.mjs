// The object registry: every mathematical object of the notation package and of both papers,
// gathered from its sources into one table, with every reference between objects. The foundations
// reader owns no objects: it shows the package, and the paper objects the package names.
//
// An object has a global id: a package object keeps its bare id (`path-interval`), a paper
// object is `paper:id` (`sharp-localization:prop-monotone-filling-paths`). A reference is written relative to
// the file that contains it and is resolved here by the same rule the reader uses.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { globalId, resolveReference, PACKAGE } from './resolve.js';
import { localTermCandidates } from '../../papers/free-boundary-min-max/mdx/build/reading-components.js';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export { PACKAGE };
export const PAPERS = ['free-boundary-min-max', 'sharp-localization'];
export const FOUNDATIONS = 'foundations';
export const READERS = [...PAPERS, FOUNDATIONS];
const SOURCE = 'free-boundary-min-max';
const DIRECTORIES = ['statements', 'equations', 'objects', 'contexts', 'proofs', 'parts', 'notes', 'summaries', 'figures'];

const read = path => readFileSync(path, 'utf8');
const mdxFiles = dir => existsSync(dir)
  ? readdirSync(dir, { recursive: true }).filter(f => f.endsWith('.mdx')).map(f => join(dir, f)) : [];
const srcOf = paper => join(ROOT, 'papers', paper, 'mdx/src');
const stem = file => basename(file, '.mdx');

// `export const meta = {...};` written as JSON or as a JS object literal.
export function metaOf(text) {
  const literal = text.match(/^export const meta = (\{.*?\});?$/m)?.[1];
  if (!literal) return {};
  try { return JSON.parse(literal); } catch {}
  // Some meta literals compute values from imports; the registry only needs the plain fields.
  try { return Function('return ' + literal)(); } catch { return {}; }
}

// The alias tables of a paper's chapter routes, read from their source.
function aliasesOf(paper) {
  const text = read(join(srcOf(paper), 'pages/chapter-route.js'));
  const literal = text.match(/const (?:previousDefinitions|objectAliases) = (\{[\s\S]*?\n\});/)?.[1];
  return literal ? Function('return ' + literal)() : {};
}

export function buildRegistry() {
  const objects = new Map();
  const files = [];   // [{ path, home, text }]: every source whose references are checked
  const problems = [];

  const add = (id, record) => {
    if (objects.has(id)) problems.push({ level: 'error', kind: 'duplicate', id, sources: [objects.get(id).source, record.source] });
    else objects.set(id, { id, ...record, parts: new Set(), proof: false });
  };
  const rel = path => relative(ROOT, path);

  // The package.
  for (const file of mdxFiles(join(ROOT, PACKAGE))) {
    const text = read(file);
    files.push({ path: file, home: PACKAGE, text });
    if (dirname(file) === join(ROOT, PACKAGE)) continue;   // the appendix page itself
    const meta = metaOf(text);
    add(stem(file), { home: PACKAGE, kind: meta.entry ?? 'card', label: meta.label, meta, source: rel(file), text });
  }

  // The papers.
  for (const paper of PAPERS) {
    const src = srcOf(paper);
    for (const dir of DIRECTORIES) {
      for (const file of mdxFiles(join(src, dir))) {
        const text = read(file);
        files.push({ path: file, home: paper, text });
        const id = stem(file);
        if (dir === 'statements' || dir === 'equations' || dir === 'objects') {
          const meta = metaOf(text);
          add(paper + ':' + id, { home: paper, kind: dir === 'equations' ? 'equation' : dir === 'statements' ? 'statement' : 'card',
            label: meta.label, meta, source: rel(file), text });
        } else if (dir === 'contexts') {
          add(paper + ':setup:' + id, { home: paper, kind: 'setup', source: rel(file), text });
        }
      }
    }
    for (const file of mdxFiles(join(src, 'proofs'))) {
      const record = objects.get(paper + ':' + stem(file));
      if (record) { record.proof = true; record.proofText = read(file); }
    }
    for (const file of mdxFiles(join(src, 'parts'))) {
      const record = objects.get(paper + ':' + basename(dirname(file)));
      if (record) { record.parts.add(stem(file)); record.text += '\n' + read(file); }
    }
  }

  // Free Boundary's formula readings: each defining row is a card of its own.
  const readings = join(ROOT, 'papers', SOURCE, 'mdx/readings');
  const bindings = [];   // [{ scope, tex, to }]
  const readingKeys = [];   // [{ scope, tex, id, source }]: the formula each reading row is keyed by
  for (const name of readdirSync(readings)) {
    const path = join(readings, name);
    if (name.endsWith('.mdx')) { files.push({ path, home: SOURCE, text: read(path) }); continue; }
    if (!name.endsWith('.json')) continue;
    for (const [scope, rows] of Object.entries(JSON.parse(read(path)))) {
      if (!existsSync(join(srcOf(SOURCE), scope))) problems.push({ level: 'error', kind: 'reading-scope', id: scope, sources: [rel(path)] });
      for (const [tex, value] of Object.entries(rows)) {
        const [local] = localTermCandidates([[tex, null]], scope)[0] ?? [];
        readingKeys.push({ scope, tex, id: typeof value === 'string' ? undefined : value[0], local, source: rel(path) });
        if (typeof value === 'string') { bindings.push({ scope, tex, to: value, source: rel(path) }); continue; }
        const [id, title, prose] = value;
        const text = typeof prose === 'string' ? prose
          : prose?.template ? read(join(readings, prose.template)) : '';
        if (!scope.startsWith('equations/')) add(SOURCE + ':' + id, { home: SOURCE, kind: 'reading', label: title, source: rel(path), text: tex + '\n' + text });
        if (typeof prose === 'string') files.push({ path, home: SOURCE, text });
        for (const [, target] of tex.matchAll(/\\card\{([^}]+)\}/g)) bindings.push({ scope, tex, to: target, source: rel(path) });
      }
    }
  }

  // The foundations reader's chapters.
  for (const file of mdxFiles(join(ROOT, FOUNDATIONS, 'mdx/src/notes'))) files.push({ path: file, home: FOUNDATIONS, text: read(file) });

  const aliases = Object.fromEntries(PAPERS.map(paper => [paper, aliasesOf(paper)]));
  const packageIds = new Set([...objects.values()].filter(r => r.home === PACKAGE).map(r => r.id));
  const registry = { objects, files, bindings, readingKeys, problems, aliases, packageIds };
  registry.borrowed = Object.fromEntries(READERS.map(paper => [paper,
    Object.fromEntries(PAPERS.filter(other => other !== paper).map(other => [other, borrowedBy(registry, paper, other)]))]));
  return registry;
}

// The references written in a source text.
// A tag's attributes, in whatever order they are written.
const TAG = /<(Ref|Embed)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
const attributesOf = text => Object.fromEntries([...text.matchAll(/([\w-]+)=(?:"([^"]*)"|'([^']*)')/g)].map(m => [m[1], m[2] ?? m[3]]));
function tagsIn(text) {
  return [...text.matchAll(TAG)].map(m => ({ name: m[1], ...attributesOf(m[2]) }));
}

/** Every object a text names: references in prose, `\card` in formulas, and embedded objects. */
export const referencesIn = text => [
  ...tagsIn(text).flatMap(tag => tag.name === 'Ref' ? [tag.to] : [tag.id]).filter(Boolean),
  ...[...text.matchAll(/\\card\{([^}]+)\}/g)].map(m => m[1]),
];

/** The objects a text renders in place: unlike a reference, an embedded object must be present.
 *  A reference that shows the object's label, number or symbol needs the object itself. */
export const embedsIn = text => tagsIn(text)
  .flatMap(tag => tag.name === 'Embed' ? [tag.id] : tag.view !== undefined ? [tag.to] : []).filter(Boolean);

/** The objects of `source` that the reader of `paper` shows as cards: every object of `source`
 *  reached from the paper's own files and the package, following the statements, parts and
 *  readings of the borrowed cards, with the setups they use. A borrowed statement brings its
 *  proof; the objects that proof embeds come too, while its references stay links. */
export function borrowedBy(registry, paper, source) {
  const roots = registry.files.filter(f => f.home === paper || f.home === PACKAGE);
  const borrowed = new Set(), setups = new Set();
  const visit = (text, home, find = referencesIn) => {
    for (const to of find(text)) {
      const ref = resolveReference(to, { owner: null, paper: home === PACKAGE ? paper : home,
        packageIds: registry.packageIds, aliases: registry.aliases });
      if (ref.home !== source || borrowed.has(ref.id)) continue;
      const record = registry.objects.get(globalId(ref));
      if (!record) continue;
      borrowed.add(ref.id);
      if (typeof record.meta?.setup === 'string') setups.add(record.meta.setup);
      // A borrowed card shows what it embeds, so an embedded equation comes with it.
      visit(record.text ?? '', source, text => [...referencesIn(text), ...embedsIn(text)]);
      if (record.proofText) visit(record.proofText, source, embedsIn);
    }
  };
  for (const { text, home } of roots) visit(text, home);
  // An object that is also a row of the shared notation appendix is shown by every paper.
  for (const [key, record] of registry.objects) {
    if (record.home === source && record.meta?.notation) visit(`<Ref to="${key}" />`, PACKAGE);
  }
  return { borrowed, setups };
}

/** The TeX symbol of each object that has one: Lean's card symbol, else the card's `meta.symbol`.
 *  A package object is keyed by its id; a Free Boundary object, which a bare Lean tag names, by its
 *  id and by its qualified id. */
export function symbolsOf(registry) {
  const exportFile = join(ROOT, 'lean/notation-tex.json');
  const lean = existsSync(exportFile) ? JSON.parse(read(exportFile)).symbols ?? {} : {};
  const symbols = {};
  for (const [key, record] of registry.objects) {
    if (record.home === PACKAGE) {
      const symbol = lean[record.id] ?? record.meta?.symbol;
      if (symbol) symbols[record.id] = symbol;
    } else if (record.home === 'free-boundary-min-max') {
      const id = key.slice(key.indexOf(':') + 1), symbol = lean[id];
      if (symbol) symbols[id] = symbols[key] = symbol;
    }
  }
  return symbols;
}

// Where a source file sits in the documents: the object or the chapter its text belongs to.
function placeOf(path, home) {
  if (home === FOUNDATIONS) return null;
  const parts = relative(ROOT, path).split('/');
  if (home === PACKAGE) return parts.length === 3 ? { object: parts[2].slice(0, -4) } : null;
  const [dir, ...rest] = parts.slice(4);
  const name = rest.at(-1)?.slice(0, -4);
  if (dir === 'notes') return { chapter: name };
  if (dir === 'statements' || dir === 'objects' || dir === 'equations') return { object: home + ':' + name };
  if (dir === 'proofs') return { object: home + ':' + name, part: 'proof' };
  if (dir === 'parts') return { object: home + ':' + rest[0] };
  return null;
}

/** Every place that refers to an object, keyed by the object's global id: the citing object
 *  (with `part: 'proof'` inside a proof) or the chapter whose text cites it, and its paper. */
export function usesOf(registry) {
  const uses = new Map();
  for (const { path, home, text } of registry.files) {
    const place = placeOf(path, home);
    if (!place) continue;
    for (const to of new Set(referencesIn(text))) {
      const ref = resolveReference(to, { owner: null, paper: home === PACKAGE ? PAPERS[0] : home,
        packageIds: registry.packageIds, aliases: registry.aliases });
      const target = globalId(ref);
      if (!registry.objects.has(target) || target === place.object) continue;
      const list = uses.get(target) ?? uses.set(target, []).get(target);
      if (!list.some(u => u.object === place.object && u.chapter === place.chapter && u.part === place.part)) {
        list.push({ ...place, paper: home });
      }
    }
  }
  return uses;
}

// Resolve a reference written in a file of `home`, as seen by a reader of `paper`.
export function resolve(registry, to, home, paper) {
  const ref = resolveReference(to, { owner: null, paper: home === PACKAGE ? paper : home,
    packageIds: registry.packageIds, aliases: registry.aliases });
  if (ref.home !== PACKAGE && !PAPERS.includes(ref.home)) return { status: 'unknown-paper', target: ref.home };
  const record = registry.objects.get(globalId(ref)) ?? registry.objects.get(ref.home + ':setup:' + ref.id);
  if (!record) return { status: 'missing', id: globalId(ref) };
  if (record.kind === 'setup') return { status: 'setup' };
  return check(registry, record, ref.part, paper);
}

function check(registry, record, part, paper) {
  if (part === 'proof' && !record.proof) return { status: 'missing-proof', id: record.id };
  if (part?.startsWith('statement.') && !record.parts.has(part.slice(10))) return { status: 'missing-part', id: record.id, part };
  const shown = record.home === PACKAGE || record.home === paper
    || registry.borrowed[paper][record.home]?.borrowed.has(record.id.slice(record.home.length + 1));
  return { status: shown ? 'card' : 'link', id: record.id };
}
