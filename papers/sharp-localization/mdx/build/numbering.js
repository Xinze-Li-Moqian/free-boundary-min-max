import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {basename, join, relative, sep} from 'node:path';
import {createProcessor} from '@mdx-js/mdx';
import remarkMath from 'remark-math';
import {chapters} from '../src/notes/chapters.js';

const processor = createProcessor({remarkPlugins: [remarkMath]});

function visit(node, callback) {
  // A reference can contain a custom label, but never owns the cited passage.
  if (node.name === 'Ref') return;
  callback(node);
  for (const child of node.children ?? []) visit(child, callback);
}

function attribute(node, name) {
  const value = node.attributes?.find(attr => attr.name === name)?.value;
  if (typeof value !== 'string') throw Error('Expected a literal ' + name + ' on ' + node.name);
  return value;
}

export function indexDocument(src, chapterList = chapters) {
  const placements = {};
  const trees = new Map();
  const proofChapters = new Map();
  const claims = new Map();
  // Notation cards live in the shared package beside the papers.
  const notation = join(src, '../../../../notation');
  const upstream = id => readdirSync(notation).map(category => join(notation, category, id + '.mdx')).find(existsSync);
  const pathFor = (dir, id) => {
    const local = join(src, dir, id + '.mdx');
    return dir === 'objects' && !existsSync(local) ? upstream(id) ?? local : local;
  };
  function read(dir, id) {
    const file = pathFor(dir, id);
    if (!trees.has(file)) trees.set(file, processor.parse(readFileSync(file, 'utf8')));
    return trees.get(file);
  }
  function metaField(tree, field) {
    const meta = tree.children.flatMap(node => node.data?.estree?.body ?? [])
      .flatMap(node => node.declaration?.declarations ?? []).find(node => node.id.name === 'meta');
    return meta?.init.properties.find(p => (p.key.name ?? p.key.value) === field)?.value.value;
  }
  const kind = tree => metaField(tree, 'kind');
  // What an <Embed id="…"> shows, from the id and the directory that holds it.
  function embedded(node) {
    if (node.name !== 'Embed') return null;
    const id = attribute(node, 'id');
    const [base, part] = id.split('#');
    if (part === 'proof') return {kind: 'proof', id: base};
    if (part?.startsWith('statement.')) return {kind: 'part', id: base, name: part.slice('statement.'.length)};
    for (const dir of ['statements', 'equations', 'contexts']) if (existsSync(join(src, dir, id + '.mdx'))) return {kind: dir, id};
    return {kind: 'objects', id};
  }
  function place(id, section, number) {
    if (Object.hasOwn(placements, id)) throw Error('Multiple formal placements of ' + id);
    placements[id] = number ? {section, number} : {section};
  }

  // An explicitly placed proof is read at that location, even if its statement is earlier.
  for (const chapter of chapterList) visit(read('notes', chapter.id), node => {
    if (embedded(node)?.kind !== 'proof') return;
    const {id} = embedded(node);
    if (proofChapters.has(id)) throw Error('Multiple formal proofs of ' + id);
    proofChapters.set(id, chapter.id);
  });

  for (const chapter of chapterList) {
    const counts = {statement: 0, equation: 0, figure: 0, subsection: 0};
    const next = series => chapter.number + '.' + ++counts[series];
    function walk(tree, parent) {
      visit(tree, node => {
        const embed = embedded(node);
        if (embed?.kind === 'statements') {
          // A statement with a name of its own, such as a tool lemma, takes no number.
          const {id} = embed, body = read('statements', id);
          let number;
          if (kind(body) === 'Claim') {
            if (!placements[parent]?.number) throw Error('Claim outside a numbered statement: ' + id);
            const ordinal = (claims.get(parent) ?? 0) + 1;
            claims.set(parent, ordinal);
            number = placements[parent].number + '.' + letters(ordinal);
          } else if (!metaField(body, 'label')) {
            number = next('statement');
          }
          place(id, chapter.id, number);
          walk(body, id);
          if (proofChapters.has(id)) placements[id].proofSection = proofChapters.get(id);
          else if (existsSync(pathFor('proofs', id))) walk(read('proofs', id), id);
        } else if (embed?.kind === 'proof') {
          walk(read('proofs', embed.id), embed.id);
        } else if (embed?.kind === 'equations' || embed?.kind === 'objects') {
          const {id} = embed;
          if (embed.kind === 'equations') {
            place(id, chapter.id, next('equation'));
          } else {
            const body = read('objects', id);
            place(id, chapter.id, kind(body) === 'Figure' ? next('figure') : undefined);
            walk(body, parent);
          }
        } else if (node.name === 'Subsection') {
          place(attribute(node, 'id'), chapter.id, next('subsection'));
        } else if (embed?.kind === 'part') {
          const {id, name} = embed;
          place('part-' + id + '-' + name, chapter.id);
          walk(read('parts/' + id, name), parent);
        }
      });
    }
    walk(read('notes', chapter.id));
  }
  for (const directory of ['statements', 'equations']) {
    for (const file of readdirSync(join(src, directory)).filter(name => name.endsWith('.mdx'))) {
      if (!placements[basename(file, '.mdx')]) throw Error('Missing formal placement of ' + file);
    }
  }
  return placements;
}

// Claim labels belong to their parent theorem or proposition.
function letters(ordinal) {
  let result = '';
  while (ordinal > 0) {
    ordinal--;
    result = String.fromCharCode(65 + ordinal % 26) + result;
    ordinal = Math.floor(ordinal / 26);
  }
  return result;
}

export function sharpNumbering(src) {
  const moduleId = 'virtual:sharp-numbering';
  let cached;
  const placements = () => cached ??= indexDocument(src);
  return {
    name: 'sharp-document-numbering',
    enforce: 'pre',
    transform(code, file) {
      // KaTeX typesets its tag at compile time. Resolve it before MDX parses the math.
      if (!file.endsWith('.mdx') || !relative(src, file).startsWith('equations' + sep)) return;
      const {number} = placements()[basename(file, '.mdx')];
      return {code: code.replaceAll('\\tag{auto}', '\\tag{' + number + '}'), map: null};
    },
    resolveId(id) { if (id === moduleId) return '\0' + id; },
    load(id) {
      if (id === '\0' + moduleId) return 'export const placements = ' + JSON.stringify(placements());
    },
    buildStart() { cached = undefined; },
    handleHotUpdate({file, server}) {
      if (!file.startsWith(src + sep) || !file.endsWith('.mdx')) return;
      // A placement edit can change tags in other, already compiled KaTeX modules.
      const previous = cached;
      cached = indexDocument(src);
      if (JSON.stringify(cached) === JSON.stringify(previous)) return;
      server.moduleGraph.invalidateAll();
      server.ws.send({type: 'full-reload'});
      return [];
    },
  };
}
