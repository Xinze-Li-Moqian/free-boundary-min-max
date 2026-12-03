import macros from './math-macros.json' with {type: 'json'};
import {paperReader} from '../../../reader/vite.js';

export default paperReader(import.meta.url, {katex: {macros, strict: 'ignore'}});
