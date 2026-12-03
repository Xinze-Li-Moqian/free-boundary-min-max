// A term has an identity within its mathematical context. Its TeX spelling is
// only notation: two metrics on different manifolds can both be written b.
export const riemannianManifold = { card: 'riemannian-manifold' };
export const riemannianMetric = { card: 'riemannian-metric' };
export const smoothMetricConvergence = {
  card: 'smooth-convergence-of-metrics',
  operandType: riemannianMetric,
};

const metric = (domain, tex) => ({ type: riemannianMetric, domain, tex });
function smoothLimit(left, right, { identifiedDomains = false } = {}) {
  if (left.type !== smoothMetricConvergence.operandType || right.type !== left.type) {
    throw Error('Smooth convergence requires two Riemannian metrics');
  }
  if (left.domain !== right.domain && !identifiedDomains) {
    throw Error('Metric convergence on different manifolds requires an identification');
  }
  return { left, right };
}

const ambient = metric('M', 'g');
const compactSpace = { tex: 'X', card: 'localization-space' };
const background = { ...metric(compactSpace, 'h'), card: 'localization-background-metric' };

export function withMetric(space, tensor, card) {
  if (tensor.type !== riemannianMetric || tensor.domain !== space) {
    throw Error('The second member must be a Riemannian metric on the first');
  }
  return { type: riemannianManifold, tex: `(${space.tex},${tensor.tex})`, card, space, metric: tensor };
}

export const compactBackgroundModel = withMetric(compactSpace, background, 'compact-background-model');
const perturbed = metric(compactSpace, 'b');
const exhaustion = metric('X_j', 'g_j');
const model = metric('X_j', 'h_j');
const deformedModel = metric('X_j', String.raw`\widetilde h_j`);

// One constructor supplies both the term used in a formula and its unfolding.
const cutoff = { tex: '\\psi', card: 'deformation-cutoff' };
const parameterTerm = (key, tex = key) => ({ key, tex, card: 'deformation-parameter' });
const parameters = [parameterTerm('s'), parameterTerm('t'), parameterTerm('a')];

function conformalFactor(parameter) {
  const formula = render => `(1+${render(parameter)}${render(cutoff)})^{2/n}`;
  return {
    tex: formula(term => term.tex), formula, parameter, cutoff,
    card: 'deformation-factor-' + parameter.key,
  };
}

function deformMetric(base, family, factor) {
  if (base.type !== riemannianMetric) throw Error('A conformal deformation requires a metric');
  return {
    ...metric(base.domain, `${base.tex}_{${factor.parameter.tex}}`),
    card: `deformed-metric-${family}-${factor.parameter.key}`,
    expansion: { factor, base },
  };
}

const factors = parameters.map(conformalFactor);
const deformedMetrics = Object.entries({ h: background, b: perturbed }).flatMap(([family, base]) =>
  factors.map(factor => deformMetric(base, family, factor)));

export const deformation = { factors, metrics: deformedMetrics };

export const notationScopes = {
  ambient: { terms: [ambient, metric('M', 'b'), metric('M_ext', String.raw`g_{\mathrm{ext}}`)] },
  deformation: {
    terms: [compactSpace, background, perturbed, cutoff, ...deformedMetrics],
    expressions: [compactBackgroundModel, ...factors],
    smoothLimits: [smoothLimit(perturbed, background)],
  },
  exhaustion: { terms: [exhaustion, ambient], smoothLimits: [smoothLimit(exhaustion, ambient, { identifiedDomains: true })] },
  compactModels: {
    terms: [ambient, model, deformedModel, metric('X_j', 'b')],
    // Both exhaustion comparisons use the identifications on compact subsets of M.
    smoothLimits: [smoothLimit(deformedModel, ambient, { identifiedDomains: true })],
  },
  realization: { terms: [metric('X', 'k'), metric('Y', 'g')] },
  metricTopology: { terms: ['b', 'b_j', 'h'].map(tex => metric('base manifold', tex)) },
};
