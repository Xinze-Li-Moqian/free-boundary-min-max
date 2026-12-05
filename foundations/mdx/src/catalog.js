import sourceReadings from 'virtual:formula-readings';
import { borrowedCards, borrowedParts, borrowedProofs, borrowedSetups, packageModules } from 'virtual:catalog';

// The notation package's cards, and the paper objects they name with their proofs, parts and setups,
// all derived from the object registry.
export const files = {...packageModules};
export const proofs = {...borrowedProofs};
export const summaries = {};
export const setups = {...borrowedSetups};
export const parts = {...borrowedParts};

export const readings = {};
export const termDefinitions = {};

// Borrowed cards keep their source paper's labels, parts and canonical chapter anchors.
export const citedDefinitions = {...borrowedCards};
for (const [id, entry] of Object.entries(sourceReadings)) {
  citedDefinitions['free-boundary-min-max:' + id] = {directory: 'objects', entry};
}
