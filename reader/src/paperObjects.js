import {paperHref} from './paperHref.js';
import {citedDefinitions, files, proofs, summaries, setups, parts, termDefinitions, readings} from '@paper/catalog.js';
import objectData from 'virtual:objects';
import {localKey, resolveReference} from '../registry/resolve.js';

// Every reference resolves by the one rule shared with the build-time registry.
const context = {paper: objectData.paper, packageIds: new Set(objectData.packageIds), aliases: objectData.aliases};

/** The key under which this reader holds the object a reference names, written inside `owner`. */
export function relativeObjectId(owner, to) {
  const ref = resolveReference(to, {...context, owner});
  return localKey(ref, context.paper) + (ref.part === undefined ? '' : '#' + ref.part);
}
const keyOf = to => relativeObjectId(null, to).split('#')[0];

/** Everything known about an object beyond its MDX: its symbol, its Lean source and status. */
export const objectInfo = key => objectData.info[key] ?? {};
export const notation = objectData;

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

export function hasObject(to) {
  return objects.has(keyOf(to));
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
  return objects.get(keyOf(id))?.entry.meta.section;
}

export function getSetup(id) {
  const Body = setups[`./contexts/${id}.mdx`];
  if (!Body) throw Error('Unknown mathematical setup: ' + id);
  return Body;
}

/** How an embedded object is shown: a setup, a statement part, a proof, or an object's directory. */
export function embedKind(to) {
  const [id, part] = to.split('#');
  if (part?.startsWith('statement.')) return 'part';
  if (part === 'proof') return 'proof';
  if (part !== undefined) throw Error('Unknown embedded part: ' + to);
  if (setups[`./contexts/${id}.mdx`]) return 'setup';
  const object = objects.get(keyOf(id));
  if (!object) throw Error('Unknown embedded object: ' + to);
  return object.directory;
}

export function getStatementPart(id, name) {
  const piece = parts[`./parts/${id}/${name}.mdx`];
  if (!piece) throw Error('Unknown statement part: ' + id + '/' + name);
  return piece;
}

export function getObject(to) {
  const [, requested, extra] = to.split('#');
  const id = keyOf(to);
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
