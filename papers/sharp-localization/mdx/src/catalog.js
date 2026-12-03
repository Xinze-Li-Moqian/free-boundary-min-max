import smoothCompetitorProof from '../../../free-boundary-min-max/mdx/src/proofs/lem-smooth-obstacles.mdx';
import indexSetup from '../../../free-boundary-min-max/mdx/src/contexts/morse-index-setup.mdx';
import consequencesProof from '../../../free-boundary-min-max/mdx/src/proofs/lem-sweepout-consequences.mdx';
import embeddedSetup from '../../../free-boundary-min-max/mdx/src/contexts/embedded-hypersurface.mdx';
import sourceReadings from 'virtual:formula-readings';

import {placements} from 'virtual:sharp-numbering';

// Notation cards live in the shared package and register as ordinary objects.
const notation = import.meta.glob('../../../../notation/*/*.mdx', { eager: true });
const localModules = {
  ...import.meta.glob(['./statements/*.mdx', './equations/*.mdx', './objects/*.mdx'], { eager: true }),
  ...Object.fromEntries(Object.entries(notation).map(([path, entry]) => ['./objects/' + path.split('/').pop(), entry])),
};
export const files = Object.fromEntries(Object.entries(localModules).map(([path, entry]) => {
  const id = path.split('/').pop().slice(0, -4);
  return [path, {...entry, meta: {...entry.meta, ...placements[id]}}];
}));
export const proofs = import.meta.glob('./proofs/*.mdx', { eager: true, import: 'default' });
proofs['./proofs/free-boundary-min-max:lem-smooth-obstacles.mdx'] = smoothCompetitorProof;
proofs['./proofs/free-boundary-min-max:lem-sweepout-consequences.mdx'] = consequencesProof;
export const summaries = import.meta.glob('./summaries/*.mdx', { eager: true, import: 'default' });
export const setups = import.meta.glob('./contexts/*.mdx', { eager: true, import: 'default' });
setups['./contexts/free-boundary-min-max:embedded-hypersurface.mdx'] = embeddedSetup;
setups['./contexts/free-boundary-min-max:morse-index-setup.mdx'] = indexSetup;
export const parts = import.meta.glob('./parts/*/*.mdx', { eager: true });
const citedParts = import.meta.glob('../../../free-boundary-min-max/mdx/src/parts/{def-sweepout,def-stationary}/*.mdx', {eager: true});
for (const [path, entry] of Object.entries(citedParts)) {
  const [id, file] = path.split('/').slice(-2);
  parts['./parts/free-boundary-min-max:' + id + '/' + file] = entry;
}

export const readings = {};
export const termDefinitions = {};

// Cited cards keep their source paper's labels, parts and canonical chapter anchors.
const citedModules = import.meta.glob([
  '../../../free-boundary-min-max/mdx/src/statements/{lem-smooth-obstacles,def-filling-path-class,def-width,def-boundary-decomposition,def-morse-index,def-good-sweepout,def-good-set,def-nested-sweepout,def-relative-sweepout,def-varifold,def-relative-perimeter,def-mass-equivalence-class,def-canonical-rep,def-F-metric,def-first-variation,def-sweepout,def-stationary,def-almost-proper,lem-sweepout-consequences}.mdx',
  '../../../free-boundary-min-max/mdx/src/objects/{filling-distance,path-restriction,path-reversal,path-concatenation,path-concatenation-height,path-singleton-width,path-competitor-inclusion,path-fixed-join-width,path-endpoint-bound,sweepout-classes,path-operations,path-interval,annulus,bv-trace,fermi-half-ball,radon-measure,endpoint-gap,inclusion-width,exact-endpoint-width,inside-sweepout,inside-width,proofs-prop-pt-minimizing-flow-for-the-chosen-pair,proofs-prop-pt-minimizing-weight-the-difference-on-the-indexed-test,filling-path,morse-index-touching-set,statements-def-almost-proper-a-smooth-hypersurface-together-with-its-own,relatively-open-convention,smooth-relative-domain,good-set-interior-face,free-boundary-orthogonality,free-boundary-minimal-hypersurface,vector-field-flow,fig-boundary-behavior}.mdx',
  '../../../free-boundary-min-max/mdx/src/equations/{eq-boundary-tangent-fields,eq-fixed-class-width,morse-index-second-variation}.mdx',
], {eager: true});

const sourcePaper = 'free-boundary-min-max';
export const citedDefinitions = {};
for (const [path, entry] of Object.entries(citedModules)) {
  const [directory, file] = path.split('/').slice(-2);
  citedDefinitions[sourcePaper + ':' + file.slice(0, -4)] = {directory, entry};
}
for (const [id, entry] of Object.entries(sourceReadings)) {
  citedDefinitions[sourcePaper + ':' + id] = {directory: 'objects', entry};
}
