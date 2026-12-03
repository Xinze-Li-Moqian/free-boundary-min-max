import * as goodSet from '../../../free-boundary-min-max/mdx/src/statements/def-good-set.mdx';
import * as relativeWidth from '../../../free-boundary-min-max/mdx/src/statements/def-relative-sweepout.mdx';

export const citedDefinitions = {
  'free-boundary-min-max:def-good-set': goodSet,
  'free-boundary-min-max:def-relative-sweepout': relativeWidth,
};

export const files = import.meta.glob(['./statements/*.mdx', './equations/*.mdx', './objects/*.mdx'], { eager: true });
export const proofs = import.meta.glob('./proofs/*.mdx', { eager: true, import: 'default' });
export const summaries = import.meta.glob('./summaries/*.mdx', { eager: true, import: 'default' });
export const setups = import.meta.glob('./contexts/*.mdx', { eager: true, import: 'default' });
export const parts = import.meta.glob('./parts/*/*.mdx', { eager: true });


export const readings = {};
export const termDefinitions = {};
