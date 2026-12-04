// Both scoped terms and explicit object references use the same reader links.
const scheme = 'paper-object:';
export const allowMathObject = context => context.command === '\\href'
  && /^paper-object:(?:[\w-]+:)?[\w-]+(?:#[\w.-]+)?$/.test(context.url);

export function mathObjects() {
  return (tree, file) => {
    function visit(node) {
      if (node.properties?.className?.includes('katex')) {
        const visual = node.children.find(n => n.properties?.className?.includes('katex-html'));
        const semantic = node.children.find(n => n.properties?.className?.includes('katex-mathml'));
        if (visual && exposeLinks(visual)) removePrivateLinks(semantic);
        const annotation = semantic?.children[0]?.children[0]?.children
          .find(n => n.tagName === 'annotation' && n.properties.encoding === 'application/x-tex');
        const source = annotation?.children[0];
        if (source && file.data.originalMath?.has(source.value)) source.value = file.data.originalMath.get(source.value);
        // A copied formula is plain TeX: what each \card shows stands in its place.
        if (source && file.data.plainMath?.has(source.value)) source.value = file.data.plainMath.get(source.value);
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

function glyphText(node) {
  if (node.type === 'text') return node.value;
  return (node.children ?? []).map(glyphText).join('');
}

function exposeLinks(node) {
  const href = node.properties?.href;
  if (node.tagName === 'a' && href?.startsWith(scheme)) {
    node.type = 'mdxJsxTextElement';
    node.name = 'MathOperand';
    node.attributes = [{ type: 'mdxJsxAttribute', name: 'to', value: href.slice(scheme.length) },
      { type: 'mdxJsxAttribute', name: 'symbol', value: glyphText(node).replace(/\u200b/g, '').trim() || null }];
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
