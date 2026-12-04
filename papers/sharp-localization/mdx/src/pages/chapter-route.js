import {placements} from 'virtual:sharp-numbering';

const objectAliases = {
  'not-target': 'prop-target',
  'lem-augmented': 'claim-sharp-finite-time',
  'prop-caps': 'prop-monotone-filling-paths',
  'claim-non-escape-end-caps': 'claim-non-escape-end-paths',
  'cap-error-tolerance': 'path-error-tolerance',
};

export const canonicalObjectId = id => objectAliases[id] ?? id;

const oldChapters = {
  'appendix-norm-bridge': ['regularity', 'prop-norm-bridge'],
  'appendix-mass-continuous': ['sharp-non-escape', 'prop-mass-preparation'],
  interpolation: ['sweepout-constructions'],
  'min-max': ['pull-tight'],
  index: ['pull-tight', 'ch-index'],
  'proof-of-main-theorem': ['regularity', 'proof-thm-main'],
};

const movedPlaces = {
  'part-def-paths-admissible-path': ['preliminaries', 'def-paths'],
  'ch-interpolation': ['sweepout-constructions', 'ch-interpolation'],
  'ch-min-max': ['pull-tight', 'ch-min-max'],
  'ch-index': ['pull-tight', 'ch-index'],
  'ch-proof': ['regularity', 'proof-thm-main'],
  'app-mass': ['sharp-non-escape', 'prop-mass-preparation'],
  'app-norm-bridge': ['regularity', 'prop-norm-bridge'],
  'proof-of-mass-preparation': ['sharp-non-escape', 'proof-of-mass-preparation'],
  'proof-lem-hopf-rinow': ['preliminaries', 'lem-hopf-rinow'],
  '3-3-monotonization': ['sweepout-constructions', '3-4-monotonization'],
  '4-1-the-target-and-the-level': ['introduction', 'reduction-to-a-connected-target'],
  '3-3-choosing-the-target-component': ['introduction', 'reduction-to-a-connected-target'],
  '4-2-endpoint-caps-with-volume-control': ['sharp-non-escape', '5-1-completing-the-sweepout-at-both-ends'],
  '5-1-endpoint-caps-with-volume-control': ['sharp-non-escape', '5-1-completing-the-sweepout-at-both-ends'],
  'paired-cap-heights': ['sharp-non-escape', 'paired-path-heights'],
  'cap-height-inside-width': ['sharp-non-escape', 'path-height-inside-width'],
  '2-3-paths-and-widths': ['preliminaries', '2-3-sweepouts-and-widths'],
  '3-5-paired-ends-and-the-good-class': ['sweepout-constructions', '3-5-paired-ends-and-the-endpoint-gap'],
  '4-3-paired-ends-and-the-good-class': ['sweepout-constructions', '3-5-paired-ends-and-the-endpoint-gap'],
  '4-4-the-non-escape-theorem': ['sharp-non-escape', 'cor-closed-non-escape'],
  '5-1-relative-boundaries-and-mass-continuous-paths': ['sharp-non-escape', 'localized-selection'],
  '5-2-augmented-states-and-pull-tight': ['pull-tight', '4-1-tightening-a-minimizing-sequence'],
  '4-1-augmented-states-and-stationarity': ['pull-tight', '4-1-tightening-a-minimizing-sequence'],
  'lem-augmented': ['pull-tight', 'state-deformation'],
  'proof-lem-augmented': ['pull-tight', 'proof-claim-sharp-finite-time'],
  '5-3-almost-minimizing-slices': ['sharp-non-escape', 'def-am'],
};

export function canonicalChapter(section, place, objectSection) {
  if (section === 'introduction' && place === 'contents') return [section];
  const destination = movedPlaces[place] ?? (!place && oldChapters[section]);
  if (destination) [section, place] = destination;
  if (!place) return [section];
  const id = canonicalObjectId(place);
  const owner = id.startsWith('proof-') ? id.slice(6) : id;
  if (owner !== id && placements[owner]?.proofSection) return [placements[owner].proofSection, id];
  return [placements[id]?.section ?? objectSection(owner) ?? oldChapters[section]?.[0] ?? section, id];
}
