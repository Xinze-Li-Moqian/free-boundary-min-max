import macros from './math-macros.json' with {type: 'json'};
import sourceMacros from '../../free-boundary-min-max/mdx/math-macros.json' with {type: 'json'};
import {formulaReadings} from '../../free-boundary-min-max/mdx/build/formula-readings.js';
import {allowMathObject, mathObjects} from '../../free-boundary-min-max/mdx/build/math-objects.js';
import {paperFigures} from '../../free-boundary-min-max/mdx/build/figures.js';
import {paperReader} from '../../../reader/vite.js';
import {borrowedReadings} from '../../../reader/registry/plugin.mjs';

import {fileURLToPath} from 'node:url';
import {sharpNumbering} from './build/numbering.js';

const numbering = sharpNumbering(fileURLToPath(new URL('./src', import.meta.url)));
// The readings Sharp borrows from Free Boundary are derived from the object registry.
const citedReadings = borrowedReadings('sharp-localization');

export default paperReader(import.meta.url, {
  katex: {macros: {...sourceMacros, ...macros, '\\objref': '\\href{paper-object:#1}{#2}', '\\card': '\\objref{#1}{#2}'}, strict: 'ignore', trust: allowMathObject},
  plugins: [numbering, paperFigures(), formulaReadings({include: citedReadings})],
  rehype: [mathObjects],
});
