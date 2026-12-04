// `\card{id}` in a formula: the object's own symbol, linked to its card. `\card{id}{tex}` shows
// `tex` instead, for an object without a symbol or a use that is not its symbol.
//
// The symbol comes from the registry, so a formula never repeats it. The plugin runs first, right
// after remark-math, and turns each `\card` into the internal `\objref{id}{tex}` that the later
// plugins and KaTeX understand. Formula readings are keyed by the formula as written.

import { buildRegistry, symbolsOf } from './registry.mjs';

/** Each `\card` of a formula: its id, its written display if any, and where it stands. */
export function cardsIn(tex) {
  const cards = [];
  for (let at = tex.indexOf('\\card{'); at >= 0; at = tex.indexOf('\\card{', at + 1)) {
    const close = tex.indexOf('}', at + 6);
    const id = tex.slice(at + 6, close);
    let end = close + 1, display;
    if (tex[end] === '{') {
      let depth = 0, i = end;
      for (; i < tex.length; i++) {
        if (tex[i] === '\\') { i++; continue; }
        if (tex[i] === '{') depth++;
        else if (tex[i] === '}' && --depth === 0) break;
      }
      display = tex.slice(end + 1, i);
      end = i + 1;
    }
    cards.push({ id, display, start: at, end });
  }
  return cards;
}

export function cardMath() {
  const symbols = symbolsOf(buildRegistry());
  return (tree, file) => {
    function expand(tex) {
      let out = '', last = 0;
      for (const { id, display, start, end } of cardsIn(tex)) {
        if (start < last) continue;   // inside a display already expanded
        const shown = display ?? symbols[id];
        if (shown === undefined) file.fail(`\\card{${id}}: this object has no symbol, so the formula must say what to show`);
        out += tex.slice(last, start) + `\\objref{${id}}{${expand(shown)}}`;
        last = end;
      }
      return out + tex.slice(last);
    }
    function visit(node) {
      const inline = node.type === 'inlineMath', display = node.type === 'math';
      if ((inline || display) && node.value.includes('\\card{')) {
        const written = node.value;
        node.value = expand(node.value);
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
