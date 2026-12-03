import {paperHref} from './paperHref.js';
import {citedDefinitions, files, proofs, summaries, setups, parts, termDefinitions, readings} from '@paper/catalog.js';
import {canonicalObjectId} from '@paper/pages/chapter-route.js';

const objects = new Map();
for (const [path, entry] of [...Object.entries(files), ...Object.entries(termDefinitions)]) {
  const [, directory, filename] = path.split('/');
  const id = filename.slice(0, -'.mdx'.length);
  if (objects.has(id)) throw Error('Duplicate paper object: ' + id);
  objects.set(id, { directory, entry });
}

for (const [id, entry] of Object.entries(citedDefinitions)) {
  const [paper, anchor] = id.split(':');
  objects.set(id, { directory: 'statements', entry, sourceHref: paperHref(paper, entry.meta.section, anchor) });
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
  const { directory, entry } = object;
  const { meta, default: Body } = entry;

  if (directory !== 'statements') {
    if (requested !== undefined) throw Error('Unknown object part: ' + to);
    const equation = directory === 'equations';
    const kind = equation ? 'Equation' : meta.kind;
    const label = meta.label ?? (equation ? `Equation (${meta.number})` : `${kind} ${meta.number}`);
    return { id, part: 'body', meta: { ...meta, kind }, Body, label, Reading: object.Reading,
      href: `#/s/${meta.section}/${meta.place ?? id}` };
  }

  const part = requested ?? 'statement';
  const Proof = proofs[`./proofs/${id}.mdx`];
  let piece, anchor = id;
  if (part === 'proof' && Proof) {
    anchor = 'proof-' + id;
  } else if (part.startsWith('statement.')) {
    const name = part.slice('statement.'.length);
    piece = getStatementPart(id, name);
    anchor = `part-${id}-${name}`;
  } else if (part !== 'statement') {
    throw Error('Unknown reference: ' + to);
  }
  return { id, part, piece, meta, Body, Proof, Summary: summaries[`./summaries/${id}.mdx`],
    label: `${meta.kind} ${meta.number}`, href: object.sourceHref ?? `#/s/${meta.section}/${anchor}` };
}
