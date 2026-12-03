// Instantiate the MDX definitions at build time, through the same math and
// reference pipeline as the manuscript. The offline reader needs no TeX parser.
import { compactBackgroundModel, deformation } from '../math-terms.js';

const registry = 'virtual:paper-term-cards';
const directory = 'virtual:paper-term/';
const reference = term => `\\objref{${term.card ?? term.type.card}}{${term.tex}}`;

function card(label, body, place = 'conformal-metric-deformation') {
  const meta = { kind: 'Definition', role: 'instance', label, section: 'localization', place };
  return `export const meta = ${JSON.stringify(meta)};\n\n${body}\n`;
}

function metricDefinition(term) {
  const { base, factor } = term.expansion;
  const parameter = reference(factor.parameter);
  const range = factor.parameter.tex === 'a' ? `$${parameter}$ is the fixed endpoint` : `$0\\le ${parameter}\\le a$`;
  return card('Conformally deformed metric', `$$
${term.tex} = ${reference(factor)}\\,${reference(base)} .
$$

Here $${reference(base)}$ is the base <Ref to="${term.type.card}">Riemannian metric</Ref> on $${reference(term.domain)}$, $${reference(factor.cutoff)}$ is the cutoff, and ${range}.`);
}

function factorDefinition(factor) {
  const r = reference(factor.parameter), psi = reference(factor.cutoff);
  return card('Conformal factor', `$$
${factor.formula(reference)}
$$

Multiplying the metric by this positive function multiplies its $n$-dimensional area element by $1+${r}${psi}$.`);
}

function compactModelDefinition(model) {
  const space = reference(model.space), metric = reference(model.metric);
  return card('Compact Riemannian model', `$$
(${space},${metric})
$$

In §7.2, $${space}$ is the smooth compact connected $(n+1)$-manifold with boundary, and $${metric}$ is its fixed background metric. Together they form the <Ref to="${model.type.card}">Riemannian manifold</Ref> on which the initial width and perimeter are measured.`, 'compact-localization-model');
}

export function termCards() {
  const cards = new Map([[compactBackgroundModel.card, compactModelDefinition(compactBackgroundModel)]]);
  for (const term of deformation.metrics) cards.set(term.card, metricDefinition(term));
  for (const factor of deformation.factors) cards.set(factor.card, factorDefinition(factor));
  return {
    name: 'paper-term-cards',
    resolveId(id) {
      if (id === registry) return '\0' + registry;
      if (id.startsWith(directory) && id.endsWith('.mdx') && cards.has(id.slice(directory.length, -4))) return id;
    },
    load(id) {
      if (id === '\0' + registry) {
        const entries = [...cards.keys()];
        const imports = entries.map((key, i) => `import * as c${i} from ${JSON.stringify(directory + key + '.mdx')};`);
        const rows = entries.map((key, i) => `"./objects/${key}.mdx": c${i}`);
        return imports.join('\n') + '\nexport default {' + rows.join(',\n') + '};';
      }
      if (id.startsWith(directory) && id.endsWith('.mdx')) return cards.get(id.slice(directory.length, -4));
    },
  };
}
