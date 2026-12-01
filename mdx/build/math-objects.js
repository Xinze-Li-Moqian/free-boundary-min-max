// Convert only the author's explicit symbol links. Identical glyphs can have
// different meanings in different statements.
const scheme = 'paper-object:';
export const allowMathObject = context => context.command === '\\href'
  && /^paper-object:[\w-]+(?:#[\w.-]+)?$/.test(context.url);

export function mathObjects() {
  return tree => {
    function visit(node) {
      if (node.properties?.className?.includes('katex')) {
        const visual = node.children.find(n => n.properties?.className?.includes('katex-html'));
        const semantic = node.children.find(n => n.properties?.className?.includes('katex-mathml'));
        if (visual && exposeLinks(visual)) removePrivateLinks(semantic);
        return;
      }
      node.children?.forEach(visit);
    }
    visit(tree);
  };
}

function removePrivateLinks(node) {
  if (node?.properties?.href?.startsWith(scheme)) delete node.properties.href;
  node?.children?.forEach(removePrivateLinks);
}

function exposeLinks(node) {
  const href = node.properties?.href;
  if (node.tagName === 'a' && href?.startsWith(scheme)) {
    node.type = 'mdxJsxTextElement';
    node.name = 'Ref';
    node.attributes = [{ type: 'mdxJsxAttribute', name: 'to', value: href.slice(scheme.length) },
      { type: 'mdxJsxAttribute', name: 'symbol', value: null }];
    return true;
  }
  const children = node.children ?? [];
  const contains = children.map(exposeLinks);
  if (!contains.some(Boolean)) return false;
  // MathML still reads the entire formula. Expose just the interactive tokens
  // in the visual branch so their links are also reachable by assistive tech.
  delete node.properties.ariaHidden;
  children.forEach((child, index) => {
    if (!contains[index] && child.properties) child.properties.ariaHidden = true;
  });
  return true;
}
