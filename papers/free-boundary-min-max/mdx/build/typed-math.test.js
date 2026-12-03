import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import { compactBackgroundModel, withMetric } from '../math-terms.js';
import { annotateMath } from './typed-math.js';
import { allowMathObject } from './math-objects.js';

const tex = String.raw;
const metric = token => '{\\objref{riemannian-metric}{' + token + '}}';
const background = '{\\objref{localization-background-metric}{h}}';
const arrow = token => '\\mathrel{\\objref{smooth-convergence-of-metrics}{' + token + '}}';
const options = { macros: { '\\objref': '\\href{paper-object:#1}{#2}' }, trust: allowMathObject };

test('a new ordinary formula inherits its terms and the declared topology', () => {
  assert.equal(annotateMath(tex`b \to h`, 'deformation'), [metric('b'), arrow(tex`\to`), background].join(' '));
  assert.equal(annotateMath(tex`h \to 0`, 'deformation'), background + tex` \to 0`);
  assert.equal(annotateMath(tex`b \to h`, 'exhaustion'), tex`b \to h`);
  assert.equal(annotateMath('k', 'realization'), metric('k'));
  assert.equal(annotateMath('k', 'ambient'), 'k');
});

test('indexed and accented metrics retain their TeX and their own click target', () => {
  const model = tex`\widetilde{h}_{j}`;
  assert.equal(annotateMath(model + tex`\longrightarrow g`, 'compactModels'),
    metric(model) + arrow(tex`\longrightarrow`) + ' ' + metric('g'));
  const ext = tex`g_{\mathrm{ext}}`;
  assert.equal(annotateMath(ext, 'ambient'), metric(ext));
  assert.equal(annotateMath(tex`h_s^{-1}`, 'deformation'), '{\\objref{deformed-metric-h-s}{h_s}}^{-1}');
  assert.equal(annotateMath(tex`V_b`, 'deformation'), 'V_' + metric('b'));
});

test('unrelated decoration, embedded text and explicit object links keep their meaning', () => {
  const formula = tex`h_i + \widehat{h} + \text{both} + \operatorname{h} + \objref{other}{b}`;
  assert.equal(annotateMath(formula, 'deformation', options), formula);
  assert.doesNotThrow(() => katex.renderToString(annotateMath(tex`g_j\to g`, 'exhaustion', options), options));
});

test('a deformed metric has its own card for the chosen base and parameter', () => {
  for (const base of ['b', 'h']) {
    for (const parameter of ['s', 't', 'a']) {
      const input = `${base}_{${parameter}}`;
      assert.equal(annotateMath(input, 'deformation'), `{\\objref{deformed-metric-${base}-${parameter}}{${input}}}`);
    }
  }
  assert.equal(annotateMath('h_t', 'compactModels'), 'h_t');
  assert.equal(annotateMath('h_j', 'compactModels'), metric('h_j'));
  assert.equal(annotateMath('t', 'deformation'), 't'); // May denote sweepout time.
});

test('the multiplier is a term in the expanded expression', () => {
  const factor = tex`(1+t\psi)^{2/n}`;
  assert.equal(annotateMath(factor + 'h', 'deformation'),
    `{\\objref{deformation-factor-t}{${factor}}}` + background);
  const unrelated = tex`(1+t\psi_j)^{2/n}`;
  assert.equal(annotateMath(unrelated, 'compactModels'), unrelated);
});

test('the compact model is one scoped pair with two independently referenceable members', () => {
  const pair = '(X, h)';
  assert.equal(annotateMath(pair, 'deformation'), `{\\objref{compact-background-model}{${pair}}}`);
  assert.equal(annotateMath('X', 'deformation'), '{\\objref{localization-space}{X}}');
  assert.equal(annotateMath('h', 'deformation'), background);
  assert.equal(annotateMath(pair, 'exhaustion'), pair);
  assert.doesNotMatch(annotateMath('F(X,h)', 'deformation'), /compact-background-model/);
  assert.throws(() => withMetric({ tex: 'X' }, compactBackgroundModel.metric, 'other'), /metric on the first/);
});

test('an aligned display preserves both rows and annotates the metric', () => {
  const formula = tex`\begin{aligned}A_g&\le H,\\ I_g&\le1.\end{aligned}`;
  const annotated = annotateMath(formula, 'ambient', options);
  assert.equal(annotated, formula.replaceAll('_g', '_' + metric('g')));
  assert.doesNotThrow(() => katex.renderToString(annotated, {...options, displayMode: true}));
});
