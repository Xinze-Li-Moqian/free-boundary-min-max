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
  'good-set-wall-face': 'good-set-free-boundary-part',
  'interior-wall-tangency': 'interior-boundary-tangency',
  'morse-index-wall-form': 'morse-index-boundary-second-fundamental-form',
  'notes-abstract-wall-contact': 'notes-abstract-boundary-contact',
  'notes-morse-foliations-a-wall-tangent-field-transverse-to-the-base': 'notes-morse-foliations-a-boundary-tangent-field-transverse-to-the-base',
  'notes-morse-foliations-every-level-meets-the-wall-in-zero': 'notes-morse-foliations-every-level-meets-the-boundary-in-zero',
  'notes-morse-foliations-removing-the-exceptional-points-and-the-wall': 'notes-morse-foliations-removing-the-exceptional-points-and-the-boundary',
  'notes-morse-foliations-the-dimension-of-the-wall-and-of': 'notes-morse-foliations-the-dimension-of-the-boundary-and-of',
  'notes-preliminaries-open-trace-on-the-wall': 'notes-preliminaries-open-trace-on-the-boundary',
  'notes-preliminaries-wall-tangent-variations': 'notes-preliminaries-boundary-tangent-variations',
  'proofs-lem-local-compactness-enlarge-the-wall-chart-to-the-side': 'proofs-lem-local-compactness-enlarge-the-boundary-chart-to-the-side',
  'proofs-lem-local-compactness-for-a-positive-wall-distance-below-the': 'proofs-lem-local-compactness-for-a-positive-boundary-distance-below-the',
  'proofs-lem-local-compactness-half-the-distance-to-the-wall-gives': 'proofs-lem-local-compactness-half-the-distance-to-the-boundary-gives',
  'proofs-lem-local-compactness-in-straightened-wall-coordinates-the-manifold-occupies': 'proofs-lem-local-compactness-in-straightened-boundary-coordinates-the-manifold-occupies',
  'proofs-lem-local-compactness-interior-test-radius-when-wall-distance-is': 'proofs-lem-local-compactness-interior-test-radius-when-boundary-distance-is',
  'proofs-lem-local-compactness-the-wall-tangent-sheet-is-written-as-a': 'proofs-lem-local-compactness-the-boundary-tangent-sheet-is-written-as-a',
  'proofs-lem-local-compactness-wall-distance-threshold-separating-the-two-interior-center-cases': 'proofs-lem-local-compactness-boundary-distance-threshold-separating-the-two-interior-center-cases',
  'proofs-lem-morse-foliation-1-on-the-wall-the-base-coordinate-lies': 'proofs-lem-morse-foliation-1-on-the-boundary-the-base-coordinate-lies',
  'proofs-lem-nested-sweepout-small-intersection-coordinate-balls-or-wall-half-balls-in-the': 'proofs-lem-nested-sweepout-small-intersection-coordinate-balls-or-fermi-half-balls-in-the',
  'proofs-prop-non-escape-the-wall-edges-have-zero-area-in': 'proofs-prop-non-escape-the-boundary-edges-have-zero-area-in',
  'proofs-thm-prescribed-realization-flow-used-to-move-interior-wall-contacts': 'proofs-thm-prescribed-realization-flow-used-to-move-interior-touching-points',
  'proofs-thm-prescribed-realization-the-constraint-hypersurface-is-the-physical-wall': 'proofs-thm-prescribed-realization-the-constraint-hypersurface-is-the-boundary',
  'statements-def-almost-proper-for-a-proper-embedding-the-wall-contact': 'statements-def-almost-proper-for-a-proper-embedding-the-boundary-contact',
  'statements-def-boundary-decomposition-wall-boundary-current': 'statements-def-boundary-decomposition-free-boundary-current',
  'statements-def-boundary-transverse-the-restriction-to-the-physical-wall-must': 'statements-def-boundary-transverse-the-restriction-to-the-boundary-must',
  'statements-def-canonical-rep-restricting-the-canonical-current-to-the-wall': 'statements-def-canonical-rep-restricting-the-canonical-current-to-the-boundary',
  'statements-def-relative-perimeter-the-wall-part-is-a-relative-cycle': 'statements-def-relative-perimeter-the-boundary-part-is-a-relative-cycle',
  'statements-rem-free-boundary-cost-the-part-of-the-wall-in-the': 'statements-rem-free-boundary-cost-the-part-of-the-boundary-in-the',
  'wall-field-boundary-point': 'tangent-field-boundary-point',
  'wall-field-boundary-tangent-space': 'tangent-field-boundary-tangent-space',
  'wall-field-boundary-value': 'tangent-field-boundary-value',
  'wall-field-interior-point': 'tangent-field-interior-point',
  'wall-field-interior-value': 'tangent-field-interior-value',
  'zero-extension-wall-term': 'zero-extension-boundary-term',
};

export function canonicalObjectId(id) {
  return Object.hasOwn(previousDefinitions, id) ? previousDefinitions[id] : id;
}

export function canonicalChapter(section, place, objectSection) {
  if (section === 'preliminaries' && place === '2-2-sweepouts-width-and-good-sets') return [section, 'sec-sweepouts'];
  if (place && Object.hasOwn(previousDefinitions, place)) {
    const target = previousDefinitions[place];
    return [objectSection(target) ?? section, target];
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
