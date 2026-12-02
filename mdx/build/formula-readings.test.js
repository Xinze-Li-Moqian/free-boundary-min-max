import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { bindComponents, compileComponents, localTermCandidates } from './reading-components.js';
import { fixedClassTerms, sectionTerms } from './reading-terms.js';
import { formulaReadings, linkReadings } from './formula-readings.js';
import macros from '../math-macros.json' with { type: 'json' };

const options = {macros: {...macros, '\\objref': '\\href{paper-object:#1}{#2}'}, trust: true};
const tex = String.raw;

test('the membership, path and time evaluation in the fixed class retain their own meanings', () => {
  const index = compileComponents(fixedClassTerms, options);
  const value = bindComponents(tex`\Phi_i(t)\in\Pi`, index, options, 'membership', 'membership');
  assert.match(value, /objref\{competing-path-filling\}/);
  assert.match(value, /mathrel\{\\objref\{membership\}\{\\in\}/);
  assert.match(value, /objref\{contexts-metric-deformation-fixed-class-of-filling-paths\}/);
});

test('accented variables and pre-existing operand links keep their bindings', () => {
  const index=compileComponents([['T','cycle'],['X','manifold']],options);
  const value=tex`\widehat T + T_j + \objref{model}{X} + T`;
  assert.equal(bindComponents(value,index,options),value.slice(0,-1)+tex`{\objref{cycle}{T}}`);
  for (const scope of ['proofs/thm-prescribed-realization.mdx','proofs/claim-realization-boundary-cover.mdx']) {
    assert.deepEqual(localTermCandidates([['T','cycle'],['r','restriction']],scope), []);
  }
});

test('the fixed-domain perimeter keeps its complete source span in Section 7', () => {
  const index=compileComponents(sectionTerms['localization'],options);
  const target='notes-no-escape-to-infinity-interior-face-mass';
  const sample=tex`\min\br{\eps,2\,\Per(U)}+\Per(\widehat U)`;
  const linked=bindComponents(sample,index,options,'estimate');
  assert.equal(linked,sample.replace(tex`\Per(U)`,'{\\objref{'+target+'}{\\Per(U)}}'));
  assert.equal(bindComponents(sample,index,options,target),sample);
});

test('a scalar limit opens its own reading and a preview never relinks its own relation', () => {
  const index=compileComponents([],options);
  assert.equal(bindComponents(tex`t_j\to t`,index,options,'scalar','scalar'),tex`t_j\mathrel{\objref{scalar}{\to}} t`);
  assert.equal(bindComponents(tex`t_j\to t`,index,options,'scalar'),tex`t_j\to t`);
});

test('the numbered width reading links the competing objects in quantifier order', () => {
  const prose=formulaReadings().load('virtual:formula-reading/eq-fixed-class-width.mdx');
  assert.match(prose,/maximum[\s\S]*relative perimeter[\s\S]*limit superior[\s\S]*infimum/);
  for(const id of ['contexts-metric-deformation-fixed-class-of-filling-paths','competing-path-filling','def-relative-perimeter'])
    assert.ok(prose.includes('to="'+id+'"'));
});

test('a formatted measure keeps its own dimension and a primed filling keeps its own name', () => {
  const index = compileComponents([
    [tex`\mathcal H^n`, 'area'],
    [tex`\mathcal H^{n+1}`, 'volume'],
    [tex`\Omega'`, 'competitor'],
  ], options);
  const text = bindComponents(tex`\mathcal{H}^n(\Omega') + \mathcal H^{n+1}(\Omega)`, index, options);
  assert.match(text, /objref\{area\}\{\\mathcal\{H\}\^n\}/);
  assert.match(text, /objref\{volume\}\{\\mathcal H\^\{n\+1\}\}/);
  assert.equal(text.match(/objref\{competitor\}/g)?.length, 1);
});

// Use the final, typeset representation so these tests exercise the same
// transformation as both the chapter and the copied proof in a card.
function typeset(tex, display = false) {
  return {type: 'element', tagName: 'span', properties: {className: [display ? 'katex-display' : 'katex']},
    children: [{type: 'element', tagName: 'annotation', children: [{type: 'text', value: tex}]}]};
}

test('the complete display including its number has one opening target', () => {
  formulaReadings();
  const src = new URL('../src/equations/eq-fixed-class-width.mdx', import.meta.url);
  const tex = readFileSync(src, 'utf8').split('$$')[1].trim();
  const math = typeset(tex, true);
  math.children.push({tagName: 'span', properties: {className: ['tag']}, children: []});
  const tree = {children: [math]};
  linkReadings()(tree, {path: fileURLToPath(src)});
  assert.equal(tree.children[0].name, 'FormulaLink');
  assert.ok(tree.children[0].attributes.some(a=>a.name==='to' && a.value==='eq-fixed-class-width'));
  assert.deepEqual(tree.children[0].children, [math]);
});

test('formatted math inside a citation has its own target and keeps both surrounding citation fragments', () => {
  formulaReadings();
  const src = new URL('../src/notes/references.mdx', import.meta.url);
  const citation = {name: 'Citation', attributes: [{name:'work',value:'WangEquiv'}], children: [
    {tagName:'em', children:[{type:'text',value:'boundary '},typeset('G'),{type:'text',value:'-invariant'}]},
  ]};
  const tree = {children:[citation]};
  linkReadings()(tree, {path:fileURLToPath(src)});
  const [before, math, after] = tree.children[0].children;
  assert.equal(before.name, 'Citation');
  assert.equal(after.name, 'Citation');
  assert.equal(math.tagName, 'em');
  assert.equal(math.children[0].name, 'FormulaLink');
});

test('aligned rows keep separate operands in a numbered equation card', () => {
  const index = compileComponents([['v', 'normal-section'], ['H', 'wall-form']], options);
  const math = tex`\begin{aligned}Q(v,v)&=v\\ &-H\end{aligned}\tag{2.3}`;
  const bound = bindComponents(math, index, {...options, displayMode: true});
  assert.equal(bound, math.replaceAll('v', tex`{\objref{normal-section}{v}}`).replace('-H', tex`-{\objref{wall-form}{H}}`));
});
