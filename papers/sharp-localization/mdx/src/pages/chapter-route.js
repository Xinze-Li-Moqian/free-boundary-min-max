export const canonicalObjectId = id => id === 'not-target' ? 'prop-target' : id;

const oldChapters = {
  'appendix-norm-bridge': ['regularity', 'prop-norm-bridge'],
  'appendix-mass-continuous': ['sharp-non-escape', 'prop-mass-preparation'],
  interpolation: ['sweepout-constructions'],
  'min-max': ['pull-tight'],
  index: ['pull-tight', 'ch-index'],
  'proof-of-main-theorem': ['regularity', 'proof-thm-main'],
};

const movedPlaces = {
  'ch-interpolation': ['sweepout-constructions', 'ch-interpolation'],
  'ch-min-max': ['pull-tight', 'ch-min-max'],
  'ch-index': ['pull-tight', 'ch-index'],
  'ch-proof': ['regularity', 'proof-thm-main'],
  'proof-thm-main': ['regularity', 'proof-thm-main'],
  'app-mass': ['sharp-non-escape', 'prop-mass-preparation'],
  'app-norm-bridge': ['regularity', 'prop-norm-bridge'],
  'proof-of-mass-preparation': ['sharp-non-escape', 'proof-of-mass-preparation'],
  'proof-lem-hopf-rinow': ['preliminaries', 'lem-hopf-rinow'],
  '3-3-monotonization': ['sweepout-constructions', '3-4-monotonization'],
  '4-1-the-target-and-the-level': ['sweepout-constructions', '3-3-choosing-the-target-component'],
  '4-2-endpoint-caps-with-volume-control': ['sharp-non-escape', '5-1-endpoint-caps-with-volume-control'],
  '4-3-paired-ends-and-the-good-class': ['sweepout-constructions', '3-5-paired-ends-and-the-good-class'],
  '4-4-the-non-escape-theorem': ['sharp-non-escape', 'cor-closed-non-escape'],
  '5-1-relative-boundaries-and-mass-continuous-paths': ['sharp-non-escape', 'localized-selection'],
  '5-2-augmented-states-and-pull-tight': ['pull-tight', '4-1-augmented-states-and-stationarity'],
  '5-3-almost-minimizing-slices': ['sharp-non-escape', 'def-am'],
};

export function canonicalChapter(section, place, objectSection) {
  if (section === 'introduction' && place === 'contents') return [section];
  if (!place) return oldChapters[section] ?? [section];
  if (movedPlaces[place]) return movedPlaces[place];
  const id = canonicalObjectId(place);
  const owner = id.startsWith('proof-') ? id.slice(6) : id;
  return [objectSection(owner) ?? oldChapters[section]?.[0] ?? section, id];
}
