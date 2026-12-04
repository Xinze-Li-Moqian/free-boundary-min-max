// Published links used the old chapter of an object. Resolve the place before
// mounting the chapter, so bookmarks can also open a proof inside a disclosure.
const previousHeadings = {
  '6-1-constants-attached-to-a-good-set': '7-1-1-constants-attached-to-a-good-set',
  '6-2-regularization-of-a-good-sweepout': '7-1-2-regularization-of-a-good-sweepout',
  '6-3-proof-of-proposition-6-1': 'proof-prop-non-escape',
};

const previousDefinitions = {
  'proofs-thm-prescribed-realization-residual-set-of-metrics-on-the-original': 'generic-metrics',
  'free-boundary-jacobi-field': 'free-boundary-jacobi-field',
  'nondegenerate-free-boundary-hypersurface': 'nondegenerate-free-boundary-hypersurface',
  'contexts-metric-deformation-fixed-class-of-filling-paths': 'def-filling-path-class',
  'statements-thm-prescribed-realization-prescribed-filling-class': 'def-filling-path-class',
  'proofs-thm-prescribed-realization-strong-distance': 'filling-distance',
  'proofs-thm-prescribed-realization-add-symmetric-difference-volume-of-the-fillings-to': 'filling-distance',
  'eq-caps': 'eq-chosen-fillings',
};

export function canonicalObjectId(id) {
  return Object.hasOwn(previousDefinitions, id) ? previousDefinitions[id] : id;
}

export function canonicalChapter(section, place, objectSection) {
  if (section === 'preliminaries' && place === '2-2-sweepouts-width-and-good-sets') return [section, 'sec-sweepouts'];
  if (section === 'localization' || section === 'appendix') {
    const target = previousDefinitions[place];
    if (Object.hasOwn(previousDefinitions, place)) return [objectSection(target), target];
  }
  if (section === 'appendix') {
    const id = place ?? 'app-realization';
    return [objectSection(id.replace(/^proof-/, '')) ?? 'localization', id];
  }

  if (section === 'no-escape-to-infinity') {
    return ['localization', previousHeadings[place] ?? place ?? 'ch-no-escape-to-infinity'];
  }
  if (section === 'localization' && place) {
    if (place === '7-1-pull-tight-with-possible-loss-of-mass-at-infinity') return ['tightening','sec-pull-tight'];
    if (place === 'sec-pull-tight' || objectSection(place.replace(/^proof-/, '')) === 'tightening') {
      return ['tightening', place];
    }
  }
  if (section === 'nested-sweepouts' && ['5-2-local-monotonization', 'sec-local-monotonization'].includes(place)) {
    return [section, 'proof-prop-nested-sweepout'];
  }
  return [section, place];
}
