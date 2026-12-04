import { paperFigures } from './build/figures.js';
import { allowMathObject, mathObjects } from './build/math-objects.js';
import { formulaReadings, linkReadings, readingComponents } from './build/formula-readings.js';
import { termCards } from './build/term-cards.js';
import { typedMath } from './build/typed-math.js';
import macros from './math-macros.json' with { type: 'json' };
import {paperReader} from '../../../reader/vite.js';

const mathMacros = { ...macros, '\\objref': '\\href{paper-object:#1}{#2}', '\\card': '\\objref{#1}{#2}' };

export default paperReader(import.meta.url, {
  katex: {macros: mathMacros, trust: allowMathObject},
  plugins: [paperFigures(), termCards(), formulaReadings()],
  remark: [[typedMath, {macros: mathMacros}], [readingComponents, {macros: mathMacros}]],
  rehype: [mathObjects, linkReadings],
});
