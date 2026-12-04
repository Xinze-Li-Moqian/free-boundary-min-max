// Markup the build adds to every MDX file, so that authors write plain text and tags.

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

// Every <summary> starts with the shared disclosure arrow, as the readers' own disclosures do.
export function summaryIcons() {
  const arrow = { type: 'mdxJsxTextElement', name: 'Icon', attributes: [{ type: 'mdxJsxAttribute', name: 'name', value: 'disclosure' }], children: [] };
  return tree => {
    function visit(node) {
      if (node.name === 'summary' && node.children?.[0]?.name !== 'Icon') {
        const first = node.children?.[0];
        // A summary written on its own lines holds a paragraph; the arrow goes inside it.
        const host = first?.type === 'paragraph' ? first : node;
        host.children = [structuredClone(arrow), ...(host.children ?? [])];
      }
      node.children?.forEach(visit);
    }
    visit(tree);
  };
}
