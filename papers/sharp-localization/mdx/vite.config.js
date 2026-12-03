import macros from './math-macros.json' with {type: 'json'};
import sourceMacros from '../../free-boundary-min-max/mdx/math-macros.json' with {type: 'json'};
import {formulaReadings} from '../../free-boundary-min-max/mdx/build/formula-readings.js';
import {allowMathObject, mathObjects} from '../../free-boundary-min-max/mdx/build/math-objects.js';
import {paperFigures} from '../../free-boundary-min-max/mdx/build/figures.js';
import {paperReader} from '../../../reader/vite.js';

import {fileURLToPath} from 'node:url';
import {sharpNumbering} from './build/numbering.js';

const numbering = sharpNumbering(fileURLToPath(new URL('./src', import.meta.url)));
const citedReadings = [
  'negative-first-variation-on-a-pair-neighborhood',
  'pair-metric-test-family',
  'proofs-prop-pt-minimizing-a-distance-on-the-space-of-pairs',
  'proofs-prop-pt-minimizing-distance-to-the-inactive-set',
  'proofs-prop-pt-minimizing-mass-change-under-tightening',
  'proofs-prop-pt-minimizing-the-uniform-sizes-of-the-field-and',
  'recorded-mass',
  'usual-topology-real-line',
  'varifold-mass-pair-convergence',
  'notes-preliminaries-caccioppoli-set',
  'notes-preliminaries-reduced-boundary',
  'notes-preliminaries-varifold-of-a-slice',
  'filling-boundary-varifold',
  'gauss-green-flux',
  'outward-gauss-green-measure',
  'indicator-distributional-derivative',
  'statements-lem-sweepout-consequences-common-compact-support',
  'statements-rem-free-boundary-cost-convergence-of-fillings-in-volume',
  'local-varifold-convergence',
  'morse-index-test-section',
  'statements-def-sweepout-sweepout-height',
  'notes-introduction-physical-boundary',
  'statements-def-varifold-grassmann-bundle',
  'true-hypersurface-boundary-point',
  'statements-def-almost-proper-false-boundary-point',
  'notes-preliminaries-boundary-relative-to-the-manifold',
  'notes-preliminaries-boundaryless-extension',
  'fillings-modulo-null-sets',
  'interior-wall-tangency',
];

export default paperReader(import.meta.url, {
  katex: {macros: {...sourceMacros, ...macros, '\\objref': '\\href{paper-object:#1}{#2}'}, strict: 'ignore', trust: allowMathObject},
  plugins: [numbering, paperFigures(), formulaReadings({include: citedReadings})],
  rehype: [mathObjects],
});
