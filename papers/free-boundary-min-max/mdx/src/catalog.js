// Notation cards live in the shared package and register as ordinary objects.
const notation = import.meta.glob('../../../../notation/*/*.mdx', { eager: true });
export const files = {
  ...import.meta.glob(['./statements/*.mdx', './equations/*.mdx', './objects/*.mdx'], { eager: true }),
  ...Object.fromEntries(Object.entries(notation).map(([path, entry]) => ['./objects/' + path.split('/').pop(), entry])),
};
export const proofs = import.meta.glob('./proofs/*.mdx', { eager: true, import: 'default' });
export const summaries = import.meta.glob('./summaries/*.mdx', { eager: true, import: 'default' });
export const setups = import.meta.glob('./contexts/*.mdx', { eager: true, import: 'default' });
export const parts = import.meta.glob('./parts/*/*.mdx', { eager: true });


export {default as readings} from 'virtual:formula-readings';
export {default as termDefinitions} from 'virtual:paper-term-cards';

export const citedDefinitions = {};
