// `\card{id}` in a formula: the object's own symbol, linked to its card.
//
// The symbol comes from the registry, so a formula never repeats it. The plugin runs first, right
// after remark-math. It records the formula as an author would have written it by hand, with the
// symbol in place of `\card{id}`, so that formula readings still match their TeX and a copied
// formula is plain TeX.

import { buildRegistry, symbolsOf } from './registry.mjs';

const CARD = /\\card\{([^}]+)\}/g;

export function cardMath() {
  const symbols = symbolsOf(buildRegistry());
  const symbolOf = (id, file) => {
    const symbol = symbols[id];
    if (!symbol) file.fail(`\\card{${id}}: no card with a symbol has this id`);
    return symbol;
  };
  return (tree, file) => {
    function visit(node) {
      const inline = node.type === 'inlineMath', display = node.type === 'math';
      if ((inline || display) && node.value.includes('\\card{')) {
        const written = node.value.replace(CARD, (_, id) => symbolOf(id, file));
        node.value = node.value.replace(CARD, (_, id) => `\\objref{${id}}{${symbolOf(id, file)}}`);
        file.data.originalMath ??= new Map();
        file.data.originalMath.set(node.value, written);
        if (inline) node.data.hChildren[0].value = node.value;
        if (display) node.data.hChildren[0].children[0].value = node.value;
      }
      node.children?.forEach(visit);
    }
    visit(tree);
  };
}

// `<Ref to="id">` inside the file of object `id` itself, such as a statement's own title, names
// the object without linking to it.
export function selfReferences() {
  return (tree, file) => {
    const own = file.path?.match(/\/([^/]+)\.mdx$/)?.[1];
    if (!own) return;
    function visit(node) {
      if (node.name === 'Ref') {
        const to = node.attributes?.find(a => a.name === 'to')?.value;
        if (typeof to === 'string' && to.split('#')[0].replace(/^.*:/, '') === own) {
          node.attributes.push({ type: 'mdxJsxAttribute', name: 'self', value: null });
        }
      }
      node.children?.forEach(visit);
    }
    visit(tree);
  };
}
