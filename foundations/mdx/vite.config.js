import sourceMacros from '../../papers/free-boundary-min-max/mdx/math-macros.json' with {type: 'json'};
import sharpMacros from '../../papers/sharp-localization/mdx/math-macros.json' with {type: 'json'};
import {formulaReadings} from '../../papers/free-boundary-min-max/mdx/build/formula-readings.js';
import {allowMathObject, mathObjects} from '../../papers/free-boundary-min-max/mdx/build/math-objects.js';
import {paperFigures} from '../../papers/free-boundary-min-max/mdx/build/figures.js';
import {paperReader} from '../../reader/vite.js';
import {borrowedReadings} from '../../reader/registry/plugin.mjs';

// The foundations own no objects: they show the notation package, with the paper objects it names.
const macros = {...sourceMacros, ...sharpMacros, '\\objref': '\\href{paper-object:#1}{#2}', '\\card': '\\objref{#1}{#2}'};

export default paperReader(import.meta.url, {
  katex: {macros, strict: 'ignore', trust: allowMathObject},
  plugins: [paperFigures(), formulaReadings({include: borrowedReadings('foundations')})],
  rehype: [mathObjects],
});
