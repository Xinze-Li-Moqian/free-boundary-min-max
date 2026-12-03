import {paperHref} from './paperHref.js';
import {citedDefinitions, files, proofs, summaries, setups, parts, termDefinitions, readings} from '@paper/catalog.js';
import {canonicalObjectId as paperCanonicalId} from '@paper/pages/chapter-route.js';
import notation from 'virtual:notation-index';

// Notation cards come from the shared upstream package; a paper prefix on them is redundant.
const upstream = new Set(notation.ids);
const withoutPaper = id => id.slice(id.indexOf(':') + 1);
const isUpstream = id => upstream.has(withoutPaper(id).split('#')[0]);
// A reference qualified by the current paper's own name is a local reference.
const ownPrefix = __PAPER__ + ':';
const canonicalObjectId = id => isUpstream(id) || id.startsWith(ownPrefix) ? paperCanonicalId(withoutPaper(id)) : paperCanonicalId(id);

const objects = new Map();
for (const [path, entry] of [...Object.entries(files), ...Object.entries(termDefinitions)]) {
  const [, directory, filename] = path.split('/');
  const id = filename.slice(0, -'.mdx'.length);
  if (objects.has(id)) throw Error('Duplicate paper object: ' + id);
  objects.set(id, { directory, entry });
}

for (const [id, {directory, entry}] of Object.entries(citedDefinitions)) {
  const [paper, sourceId] = id.split(':');
  objects.set(id, {directory, entry, paper, sourceId});
}

// Resolve unqualified references inside a borrowed card in its author's namespace.
export function relativeObjectId(owner, to) {
  if (isUpstream(to)) return withoutPaper(to);
  const colon = owner?.indexOf(':') ?? -1;
  return colon < 0 || to.includes(':') ? to : owner.slice(0, colon + 1) + to;
}

export function hasObject(to) {
  return objects.has(canonicalObjectId(to.split('#')[0]));
}

for (const [id, entry] of Object.entries(readings)) {
  if (!entry.meta) {
    const equation = objects.get(id);
    if (equation?.directory !== 'equations') throw Error('Missing numbered equation: ' + id);
    equation.Reading = entry.default;
  } else {
    if (objects.has(id)) throw Error('Duplicate reading: ' + id);
    objects.set(id, { directory: 'objects', entry });
  }
}

export function objectSection(id) {
  return objects.get(canonicalObjectId(id))?.entry.meta.section;
}

export function getSetup(id) {
  const Body = setups[`./contexts/${id}.mdx`];
  if (!Body) throw Error('Unknown mathematical setup: ' + id);
  return Body;
}

export function getStatementPart(id, name) {
  const piece = parts[`./parts/${id}/${name}.mdx`];
  if (!piece) throw Error('Unknown statement part: ' + id + '/' + name);
  return piece;
}

export function getObject(to) {
  const [key, requested, extra] = to.split('#');
  const id = canonicalObjectId(key);
  const object = objects.get(id);
  if (!object || extra !== undefined) throw Error('Unknown reference: ' + to);
  const { directory, entry, paper, sourceId = id } = object;
  const { default: Body } = entry;
  const meta = paper && entry.meta.setup ? {...entry.meta, setup: paper + ':' + entry.meta.setup} : entry.meta;
  const section = requested === 'proof' ? (meta.proofSection ?? meta.section) : meta.section;
  const sourceHref = anchor => paper ? paperHref(paper, section, anchor) : `#/s/${section}/${anchor}`;

  if (directory !== 'statements') {
    if (requested !== undefined) throw Error('Unknown object part: ' + to);
    const equation = directory === 'equations';
    const kind = equation ? 'Equation' : meta.kind;
    const label = meta.label ?? (equation ? `Equation (${meta.number})` : `${kind} ${meta.number}`);
    return { id, part: 'body', meta: { ...meta, kind }, Body, label, Reading: object.Reading,
      href: sourceHref(meta.place ?? sourceId) };
  }

  const part = requested ?? 'statement';
  const Proof = proofs[`./proofs/${id}.mdx`];
  let piece, anchor = sourceId;
  if (part === 'proof' && Proof) {
    anchor = 'proof-' + sourceId;
  } else if (part.startsWith('statement.')) {
    const name = part.slice('statement.'.length);
    piece = getStatementPart(id, name);
    anchor = `part-${sourceId}-${name}`;
  } else if (part !== 'statement') {
    throw Error('Unknown reference: ' + to);
  }
  return { id, part, piece, meta, Body, Proof, Summary: summaries[`./summaries/${id}.mdx`],
    label: meta.label ?? `${meta.kind} ${meta.number}`, href: sourceHref(anchor) };
}
