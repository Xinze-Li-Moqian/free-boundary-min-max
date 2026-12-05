// Check the object graph offline: every reference in the package, both papers, the formula
// readings and the Lean sources resolves to an object, and no id is defined twice.
//
//   node reader/registry/check.mjs           summary, errors and warnings
//   node reader/registry/check.mjs --json    the full report as JSON

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { buildRegistry, referencesIn, resolve, symbolsOf, PACKAGE, PAPERS, READERS, ROOT } from './registry.mjs';
import { cardsIn } from './card-math.mjs';
import { termCards } from '../../papers/free-boundary-min-max/mdx/build/term-cards.js';

const registry = buildRegistry();
const { objects, files, bindings, readingKeys, problems } = registry;

// Free Boundary's generated term cards are cards too.
const terms = termCards();
for (const [, id] of terms.load('\0virtual:paper-term-cards').matchAll(/"virtual:paper-term\/([^"]+)\.mdx"/g)) {
  objects.set('free-boundary-min-max:' + id, { id: 'free-boundary-min-max:' + id, home: 'free-boundary-min-max', kind: 'term', parts: new Set(), proof: false });
}

const errors = [...problems.filter(p => p.level === 'error')];
const warnings = [...problems.filter(p => p.level !== 'error')];
const counts = { references: 0, card: 0, link: 0 };

function checkReference(to, home, source) {
  counts.references++;
  // A package file is shown in every reader, so it must resolve in each.
  for (const paper of home === PACKAGE ? READERS : [home]) {
    const result = resolve(registry, to, home, paper);
    if (result.status === 'setup') continue;   // a setup shown in place
    if (result.status === 'card' || result.status === 'link') counts[result.status]++;
    else errors.push({ kind: result.status, reference: to, in: source, paper, ...result });
  }
}

for (const { path, home, text } of files) {
  const source = relative(ROOT, path);
  for (const to of referencesIn(text)) checkReference(to, home, source);
}
for (const { to, source } of bindings) checkReference(to, 'free-boundary-min-max', source);

// A formula reading row takes effect where its scope writes that whole formula, or, for a named
// local term, wherever the term occurs in its scope. A row that takes effect nowhere survives only
// while something still opens its reading by id.
const opened = new Set(files.flatMap(({ text }) => referencesIn(text)).map(to => to.split('#')[0].replace(/^free-boundary-min-max:/, '')));
const formulasOf = text => {
  const displays = [...text.matchAll(/\$\$([\s\S]*?)\$\$|```math\n([\s\S]*?)```/g)].map(m => (m[1] ?? m[2]).trim());
  const inline = [...text.replace(/\$\$[\s\S]*?\$\$|```math\n[\s\S]*?```/g, '').matchAll(/\$([^$]+)\$/g)].map(m => m[1].trim());
  return new Set([...displays, ...inline]);
};
const scopes = new Map();
for (const { scope, tex, id, local, source } of readingKeys) {
  if (!scopes.has(scope)) {
    const path = join(ROOT, 'papers/free-boundary-min-max/mdx/src', scope);
    const text = existsSync(path) ? readFileSync(path, 'utf8') : '';
    scopes.set(scope, { text, formulas: formulasOf(text) });
  }
  const { text, formulas } = scopes.get(scope);
  // An equation's reading shows the equation, so it must be the equation, whoever cites it.
  const isEquation = scope.startsWith('equations/');
  if (formulas.has(tex.trim()) || (!isEquation && ((local && text.includes(local)) || (id && opened.has(id))))) continue;
  errors.push({ kind: 'stale-reading', reference: tex, in: source + ' › ' + scope });
}

// A number is the object's place in the article, as LaTeX counts it: the reader's meta and title
// must carry the number of the matching label (`lem-x` ↔ `lem:x`). Claims number inside their theorem.
const aux = join(ROOT, 'papers/free-boundary-min-max/build/latex/main.aux');
if (existsSync(aux)) {
  const counted = new Map([...readFileSync(aux, 'utf8').matchAll(/\\newlabel\{([^}]*)\}\{\{([^}]*)\}/g)].map(m => [m[1], m[2]]));
  for (const record of registry.objects.values()) {
    const number = record.meta?.number;
    if (record.home !== 'free-boundary-min-max' || !number || record.meta.kind === 'Claim') continue;
    const placed = counted.get(record.id.replace('-', ':')) ?? counted.get(record.id);
    if (placed === undefined) continue;
    if (placed !== number) errors.push({ kind: 'number-out-of-place', reference: `${record.id} ${number} (LaTeX: ${placed})`, in: record.source });
    const title = record.text.match(/<Title>[A-Za-z]+ ([\dA-Z.]+)/)?.[1];
    if (title && title !== placed) errors.push({ kind: 'title-number', reference: `${record.id} ${title} (LaTeX: ${placed})`, in: record.source });
  }
}

// One place for interface icons: components/Icon.jsx draws them, icons.css styles them, and the
// Lean wordmark is icons/lean-wordmark.svg. A component that draws its own is an error.
const ICON_GLYPHS = /[⧉▸▾▴◂‹›✕←→↩⊢]/;
const componentFiles = ['reader/src', ...PAPERS.map(p => `papers/${p}/mdx/src/components`)]
  .flatMap(dir => readdirSync(join(ROOT, dir), { recursive: true }).map(file => join(ROOT, dir, file)))
  .filter(path => /\.jsx?$/.test(path) && !path.endsWith('components/Icon.jsx'));
for (const path of componentFiles) {
  const code = readFileSync(path, 'utf8').replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, '');
  if (/<svg\b/.test(code)) errors.push({ kind: 'icon-outside-registry', reference: '<svg>', in: relative(ROOT, path) });
  const glyph = code.match(ICON_GLYPHS);
  if (glyph) errors.push({ kind: 'icon-outside-registry', reference: glyph[0], in: relative(ROOT, path) });
}

// One way to write each thing. A reference in prose is <Ref>, in a formula \card, an object shown in
// place is <Embed>, and a link to a place in the text is <Link>. The forms these replaced are errors.
const RETIRED = [
  [/<(?:PaperObject|Statement|Equation|Part|Setup|CardEntry|PlacedProof|ObjectLabel|ObjectNumber|EquationRef|ProofLink)\b/g, 'retired-component'],
  [/\\\\?objref\{/g, 'objref-written'],
  [/\]\(@[\w:.#-]+\)/g, 'at-link'],
  [/<a href=\\?["']#\//g, 'place-anchor'],
  [/<b className=\\?["']note-def-title/g, 'title-markup'],
];
const sourceFiles = [
  ...[PACKAGE, ...PAPERS.map(p => `papers/${p}/mdx/src`), 'papers/free-boundary-min-max/mdx/readings']
    .flatMap(dir => readdirSync(join(ROOT, dir), { recursive: true }).map(file => join(ROOT, dir, file)))
    .filter(path => /\.(mdx|json)$/.test(path)),
  ...PAPERS.map(p => join(ROOT, `papers/${p}/mdx/math-macros.json`)),
];
for (const path of sourceFiles) {
  const text = readFileSync(path, 'utf8');
  for (const [pattern, kind] of RETIRED) {
    for (const match of text.matchAll(pattern)) errors.push({ kind, reference: match[0], in: relative(ROOT, path) });
  }
}

// Views: `\card{id}` and `<Ref view="symbol">` need a card with a symbol, `\card{id}{tex}` must
// show something other than the symbol, and a view must be known.
const symbols = symbolsOf(registry);
const VIEWS = new Set(['label', 'name', 'number', 'symbol']);
const checkCards = (tex, source) => {
  for (const { id, display } of cardsIn(tex)) {
    // A link cannot hold another link in a typeset formula: write the two cards side by side.
    if (display?.includes('\\card{')) errors.push({ kind: 'card-inside-card', reference: id, in: source });
    const symbol = symbols[id.replace(/^.*:/, '')];
    if (display === undefined && !symbol) errors.push({ kind: 'no-symbol-view', reference: id, in: source });
    if (display !== undefined && symbol && display.replace(/\s/g, '') === symbol.replace(/\s/g, '')) {
      errors.push({ kind: 'symbol-written-out', reference: id, in: source });
    }
  }
};
for (const { tex, source } of bindings) checkCards(tex, source);
for (const { path, text } of files) {
  const source = relative(ROOT, path);
  checkCards(text, source);
  for (const [tag] of text.matchAll(/<Ref\b[^>]*\bview=["'][^"']*["'][^>]*>/g)) {
    const to = tag.match(/\bto=["']([^"']+)["']/)?.[1], view = tag.match(/\bview=["']([^"']+)["']/)[1];
    if (!VIEWS.has(view)) errors.push({ kind: 'unknown-view', reference: to + ' view=' + view, in: source });
    else if (view === 'symbol' && !symbols[to]) errors.push({ kind: 'no-symbol-view', reference: to, in: source });
  }
}
for (const paper of PAPERS) {
  const math = JSON.parse(readFileSync(join(ROOT, 'papers', paper, 'mdx/math-macros.json'), 'utf8'));
  for (const to of referencesIn(Object.values(math).join(' '))) checkReference(to, paper, `papers/${paper}/mdx/math-macros.json`);
}

// Package metadata: rules, places and the inclusion chains.
for (const [id, record] of objects) {
  if (record.home !== PACKAGE) continue;
  for (const rule of record.meta.rules ?? []) checkReference(rule, PACKAGE, record.source + ' (rules)');
  if (record.meta.place) checkReference(record.meta.place, PACKAGE, record.source + ' (place)');
}
const categories = JSON.parse(readFileSync(join(ROOT, PACKAGE, 'categories.json'), 'utf8'));
for (const category of categories) {
  for (const id of [...(category.chains ?? []).flat(), category.chainRule].filter(Boolean)) {
    checkReference(id, PACKAGE, 'notation/categories.json');
  }
}

// Lean: every `Card:` tag names an object.
const lean = join(ROOT, 'lean/FBMinMax');
for (const file of readdirSync(lean, { recursive: true }).filter(f => f.endsWith('.lean'))) {
  const text = readFileSync(join(lean, file), 'utf8');
  for (const [, tags] of text.matchAll(/\/--[^]*?Card:((?:\s*`[\w:-]+`,?)+)/g)) {
    for (const [, card] of tags.matchAll(/`([\w:-]+)`/g)) {
      const home = card.includes(':') ? card.split(':')[0] : objects.get(card)?.home === PACKAGE ? PACKAGE : 'free-boundary-min-max';
      const result = resolve(registry, card, home, home === PACKAGE ? PAPERS[0] : home);
      if (result.status !== 'card' && result.status !== 'link') errors.push({ kind: 'lean-' + result.status, reference: card, in: 'lean/FBMinMax/' + file });
    }
  }
}

// A package card must not shadow an object of a paper.
for (const [id, record] of objects) {
  if (record.home !== PACKAGE) continue;
  for (const paper of PAPERS) {
    if (objects.has(paper + ':' + id)) warnings.push({ kind: 'shadowed', id, paper, sources: [record.source, objects.get(paper + ':' + id).source] });
  }
}

// One symbol per object: Lean's card symbol and a hand-written meta.symbol disagree in source.
const exported = JSON.parse(readFileSync(join(ROOT, 'lean/notation-tex.json'), 'utf8'));
for (const id of Object.keys(exported.symbols)) {
  if (objects.get(id)?.meta?.symbol) errors.push({ kind: 'symbol-twice', id, sources: [objects.get(id).source, 'lean'] });
}
// A rule that Lean already relates to a card is not listed by hand.
const derived = new Set((exported.uses ?? []).map(({ rule, card }) => card + ' ' + rule));
for (const [id, record] of objects) {
  for (const rule of record.home === PACKAGE ? record.meta.rules ?? [] : []) {
    if (derived.has(id + ' ' + rule)) errors.push({ kind: 'rule-twice', id: id + ' → ' + rule, sources: [record.source, 'lean'] });
  }
}
// Every notation row has exactly one symbol.
for (const [id, record] of objects) {
  if (record.home === PACKAGE && record.kind === 'notation' && !record.meta.symbol && !exported.symbols[id]) {
    errors.push({ kind: 'no-symbol', id, sources: [record.source] });
  }
}

const kinds = {};
for (const record of objects.values()) kinds[record.home + ' ' + record.kind] = (kinds[record.home + ' ' + record.kind] ?? 0) + 1;

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ objects: kinds, counts, errors, warnings }, null, 2));
} else {
  console.log('Objects');
  for (const [key, n] of Object.entries(kinds).sort()) console.log('  ' + key.padEnd(40) + n);
  console.log(`References  ${counts.references} checked: ${counts.card} open as cards, ${counts.link} link to the other paper`);
  const group = list => Object.entries(Object.groupBy(list, x => x.kind)).map(([k, v]) => `${k} ${v.length}`).join(', ') || 'none';
  console.log(`Errors      ${errors.length} (${group(errors)})`);
  console.log(`Warnings    ${warnings.length} (${group(warnings)})`);
  for (const e of errors.slice(0, 40)) console.log('  ✖ ' + e.kind.padEnd(16) + (e.reference ?? e.id) + (e.in ? '  in ' + e.in : '') + (e.paper ? '  [' + e.paper + ']' : '') + (e.sources ? '  ' + e.sources.join(' | ') : ''));
  if (errors.length > 40) console.log(`  … ${errors.length - 40} more (use --json)`);
  for (const w of warnings.slice(0, 20)) console.log('  ⚠ ' + w.kind.padEnd(16) + w.id + (w.paper ? '  [' + w.paper + ']' : '') + '  ' + w.sources.join(' | '));
}
process.exitCode = errors.length ? 1 : 0;
