import katex from 'katex';
import { notationScopes, riemannianManifold, smoothMetricConvergence } from '../math-terms.js';
import { allowMathObject } from './math-objects.js';

// Compare mathematical atoms in KaTeX's parse tree, including their scripts
// and accents. Braces around a subscript do not create a new term.
function spelling(node) {
  if (!node) return;
  switch (node.type) {
    case 'mathord': case 'textord': return node.text;
    case 'ordgroup': {
      const contents = node.body.map(spelling);
      if (contents.every(part => part !== undefined)) return contents.join('');
      break;
    }
    case 'accent': return node.label + ' ' + spelling(node.base);
    case 'font': return '\\' + node.font + '{' + spelling(node.body) + '}';
    case 'supsub':
      if (node.sub && !node.sup) return spelling(node.base) + '_{' + spelling(node.sub) + '}';
  }
}

// Only wrap text actually written by the author. An expansion can carry
// locations in a macro definition instead of in this formula.
export function sourceSpan(node, tex) {
  const loc = node.loc;
  if (loc?.lexer.input === tex) return [loc.start, loc.end];
  if (node.type === 'supsub' && node.base) {
    const base = sourceSpan(node.base, tex);
    const scripts = [node.sub, node.sup].filter(Boolean).map(script => sourceSpan(script, tex));
    if (base && scripts.length && scripts.every(Boolean)) return [base[0], Math.max(...scripts.map(span => span[1]))];
  }
  if (node.type === 'accent') {
    const base = sourceSpan(node.base, tex);
    if (!base) return;
    const start = tex.slice(0, base[0]).trimEnd();
    if (start.endsWith(node.label)) return [start.length - node.label.length, base[1]];
    // KaTeX may unwrap a one-letter braced argument.
    const prefix = start.replace(/\{\s*$/, '').trimEnd();
    const close = /^\s*\}/.exec(tex.slice(base[1]));
    if (start.endsWith('{') && prefix.endsWith(node.label) && close) {
      return [prefix.length - node.label.length, base[1] + close[0].length];
    }
  }
}

// Ignore source offsets when comparing an author's expression to a declared one.
const atomKey = node => JSON.stringify(node, (key, value) => key === 'loc' ? undefined : value);

function compileScope(scope) {
  const symbols = new Map();
  for (const term of scope.terms) {
    const atoms = katex.__parse(term.tex);
    const key = atoms.length === 1 && spelling(atoms[0]);
    if (!key || symbols.has(key)) throw Error('Invalid or duplicate term: ' + term.tex);
    symbols.set(key, term);
  }
  for (const { left, right } of scope.smoothLimits ?? []) {
    if (!scope.terms.includes(left) || !scope.terms.includes(right)) {
      throw Error('Both sides of a declared limit must belong to its notation scope');
    }
  }
  const expressions = (scope.expressions ?? []).map(term => {
    const atoms = katex.__parse(term.tex);
    return { term, first: atoms[0].type, keys: atoms.map(atomKey) };
  }).sort((a, b) => b.keys.length - a.keys.length);
  return { symbols, expressions, smoothLimits: scope.smoothLimits ?? [] };
}

const scopes = new Map(Object.entries(notationScopes).map(([name, scope]) => [name, compileScope(scope)]));

export function annotateMath(tex, scopeName, options) {
  const scope = scopes.get(scopeName);
  if (!scope) throw Error('Unknown mathematical notation scope: ' + scopeName);
  const edits = new Map();
  function recordSpan(span, card, relation = false) {
    if (!span) return;
    const [start, end] = span;
    const token = tex.slice(start, end).trimEnd();
    const link = '\\objref{' + card + '}{' + token + '}';
    edits.set(start, { end: start + token.length, replacement: relation ? '\\mathrel{' + link + '}' : '{' + link + '}' });
  }
  function visit(node) {
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        const atom = node[i];
        if (atom == null) continue; // KaTeX alignment metadata can contain empty slots.
        const previous = node[i - 1];
        const canStartPair = !previous || ['open', 'punct', 'rel', 'bin'].includes(previous.family);
        const expression = scope.expressions.find(({ term, first, keys }) =>
          atom.type === first && (term.type !== riemannianManifold || canStartPair) &&
          keys.every((key, j) => node[i + j] && atomKey(node[i + j]) === key));
        if (expression) {
          const last = i + expression.keys.length - 1;
          const start = sourceSpan(atom, tex), end = sourceSpan(node[last], tex);
          if (start && end) {
            recordSpan([start[0], end[1]], expression.term.card);
            i = last;
            continue;
          }
        }
        if (atom.family === 'rel' && ['\\to', '\\longrightarrow'].includes(atom.text)) {
          const left = scope.symbols.get(spelling(node[i - 1]));
          const right = scope.symbols.get(spelling(node[i + 1]));
          if (scope.smoothLimits.some(pair => left === pair.left && right === pair.right)) {
            recordSpan(sourceSpan(atom, tex), smoothMetricConvergence.card, true);
          }
        }
        visit(atom);
      }
      return;
    }
    if (!node?.type) return;
    const term = scope.symbols.get(spelling(node));
    if (term && node.type !== 'ordgroup') {
      recordSpan(sourceSpan(node, tex), term.card ?? term.type.card);
      return;
    }
    if (node.type === 'supsub' && node.sub && node.sup) {
      // In h_s^{-1}, the declared metric is h_s. The exponent is independent.
      const indexed = { ...node, sup: undefined };
      const term = scope.symbols.get(spelling(indexed));
      const base = term && sourceSpan(indexed, tex), power = sourceSpan(node.sup, tex);
      if (base && power && base[1] <= power[0]) {
        recordSpan(base, term.card ?? term.type.card);
        visit(node.sup);
        return;
      }
    }
    // Text, formatted names and existing links own their contents. A different
    // decorated variable is distinct; its script may still contain a metric.
    if (['text', 'operatorname', 'font', 'href', 'accent', 'url', 'html'].includes(node.type)) return;
    for (const [key, child] of Object.entries(node)) {
      if (key === 'loc' || (key === 'base' && node.type === 'supsub' && node.sub)) continue;
      if (Array.isArray(child) || child?.type) visit(child);
    }
  }
  visit(katex.__parse(tex, options));
  for (const [start, { end, replacement }] of [...edits].sort(([a], [b]) => b - a)) {
    tex = tex.slice(0, start) + replacement + tex.slice(end);
  }
  return tex;
}

export function typedMath({ macros }) {
  return (tree, file) => {
    const exports = tree.children.flatMap(n => n.data?.estree?.body ?? []);
    const declaration = exports.flatMap(n => n.declaration?.declarations ?? [])
      .find(d => d.id.name === 'notation');
    if (!declaration) return;
    const scopeName = declaration.init?.value;
    if (!scopes.has(scopeName)) file.fail('Unknown mathematical notation scope', tree);
    function visit(node) {
      if (node.name === 'Ref' || node.name === 'a' || node.type === 'link' || node.type === 'linkReference') return;
      const inline = node.type === 'inlineMath', display = node.type === 'math';
      const fenced = node.type === 'code' && node.lang === 'math';
      if (inline || display || fenced) {
        const before = node.value;
        const original = file.data.originalMath?.get(before) ?? before;
        node.value = annotateMath(before, scopeName, { macros, trust: allowMathObject, displayMode: !inline });
        if (node.value !== before) {
          file.data.originalMath ??= new Map();
          file.data.originalMath.set(node.value, original);
        }
        if (inline) node.data.hChildren[0].value = node.value;
        if (display) node.data.hChildren[0].children[0].value = node.value;
      } else node.children?.forEach(visit);
    }
    visit(tree);
  };
}
