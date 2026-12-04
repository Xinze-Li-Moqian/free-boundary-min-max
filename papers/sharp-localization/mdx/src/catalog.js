import sourceReadings from 'virtual:formula-readings';
import { borrowedCards, borrowedParts, borrowedProofs, borrowedSetups, packageModules } from 'virtual:catalog';
import {placements} from 'virtual:sharp-numbering';

// Sharp's own cards and the notation package's, placed by Sharp's numbering. The cards borrowed
// from Free Boundary, with their proofs, parts and setups, come from the object registry.
const localModules = {
  ...import.meta.glob(['./statements/*.mdx', './equations/*.mdx', './objects/*.mdx'], { eager: true }),
  ...packageModules,
};
export const files = Object.fromEntries(Object.entries(localModules).map(([path, entry]) => {
  const id = path.split('/').pop().slice(0, -4);
  return [path, {...entry, meta: {...entry.meta, ...placements[id]}}];
}));
export const proofs = {...import.meta.glob('./proofs/*.mdx', { eager: true, import: 'default' }), ...borrowedProofs};
export const summaries = import.meta.glob('./summaries/*.mdx', { eager: true, import: 'default' });
export const setups = {...import.meta.glob('./contexts/*.mdx', { eager: true, import: 'default' }), ...borrowedSetups};
export const parts = {...import.meta.glob('./parts/*/*.mdx', { eager: true }), ...borrowedParts};

export const readings = {};
export const termDefinitions = {};

// Borrowed cards keep their source paper's labels, parts and canonical chapter anchors.
export const citedDefinitions = {...borrowedCards};
for (const [id, entry] of Object.entries(sourceReadings)) {
  citedDefinitions['free-boundary-min-max:' + id] = {directory: 'objects', entry};
}
