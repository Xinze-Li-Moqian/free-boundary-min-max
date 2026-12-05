// The readers of the workspace, with the directory each is built from.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {READERS, WORKSPACE} from '../reader/src/paperHref.js';

export const ROOT = fileURLToPath(new URL('../', import.meta.url));
export {WORKSPACE};

const rootOf = id => id === 'foundations' ? join(ROOT, 'foundations/mdx') : join(ROOT, 'papers', id, 'mdx');
const titleOf = root => readFileSync(join(root, 'index.html'), 'utf8').match(/<title>(.*?)<\/title>/)[1];

export const readers = READERS.map(reader => {
  const root = rootOf(reader.id);
  return {...reader, root, fullTitle: titleOf(root)};
});

/** The chapters of a reader, as its notes index lists them. */
export function chaptersOf(reader) {
  const file = reader.id === 'sharp-localization' ? 'chapters.js' : 'index.js';
  const text = readFileSync(join(reader.root, 'src/notes', file), 'utf8');
  return [...text.matchAll(/"id": "([^"]+)",\s*"title": "([^"]+)"/g)].map(([, id, title]) => ({id, title}));
}
