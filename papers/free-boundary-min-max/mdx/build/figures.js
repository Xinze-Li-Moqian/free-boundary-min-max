import { readFile } from 'node:fs/promises';
import { fromHtml } from 'hast-util-from-html';
import { toEstree } from 'hast-util-to-estree';
import { toJs, jsx } from 'estree-util-to-js';
import { figureInk, forScreen } from './figure-palette.js';

function prepareGroup(node, marked = false) {
  if (node.type !== 'element') return;
  const target = node.properties.dataObject;
  const interactive = marked || Boolean(target);
  node.children = node.children.flatMap(child => {
    prepareGroup(child, interactive);
    if (!interactive || child.tagName !== 'path' || child.properties.fill !== 'none') return [child];
    const hit = { type: 'element', tagName: 'path', properties: {
      d: child.properties.d, transform: child.properties.transform, className: ['diagram-hit'],
    }, children: [] };
    return [hit, child];
  });
  if (!target) return;
  if (node.tagName !== 'g') throw Error('A diagram object must be an SVG group: ' + target);
  const { dataObject, dataPlace, ...properties } = node.properties;
  const drawing = { ...node, properties };
  node.tagName = 'Ref';
  node.properties = { to: target, diagram: true };
  if (dataPlace) node.properties.place = dataPlace;
  node.children = [drawing];
}

function compileDiagram(source) {
  const tree = fromHtml(source.slice(source.indexOf('<svg')), { fragment: true });
  const root = tree.children.find(n => n.tagName === 'svg');
  root.properties.fill ??= figureInk;
  root.properties.role = 'group';
  root.properties.className = ['object-diagram'];
  prepareGroup(root);
  const ast = toEstree(root);
  const svg = ast.body[0].expression;
  svg.openingElement.attributes.push({ type: 'JSXAttribute', name: { type: 'JSXIdentifier', name: 'aria-label' },
    value: { type: 'JSXExpressionContainer', expression: { type: 'Identifier', name: 'label' } } });
  // Glyphs, gradients and clip paths have local IDs in TikZ. Scope them per mount.
  function scopeIds(el) {
    if (el.type !== 'JSXElement') return;
    for (const attr of el.openingElement.attributes) {
      const value = attr.value?.value;
      if (typeof value !== 'string') continue;
      const name = attr.name.name;
      const url = value.match(/^url\(#([^)]+)\)$/);
      const link = ['href', 'xlinkHref'].includes(name) && value.startsWith('#');
      if (name !== 'id' && !link && !url) continue;
      const key = url ? url[1] : link ? value.slice(1) : value;
      const prefix = url ? 'url(#' : link ? '#' : '';
      attr.value = { type: 'JSXExpressionContainer', expression: { type: 'CallExpression',
        callee: { type: 'Identifier', name: 'local' }, arguments: [key, prefix, url ? ')' : ''].map(s => ({ type: 'Literal', value: s })) } };
    }
    el.children.forEach(scopeIds);
  }
  scopeIds(svg);
  return `import { useId } from 'react';
import { Ref } from '@reader/components/ReadingCard.jsx';
export default function ObjectDiagram({ label }) {
  const scope = useId();
  const local = (id, prefix, suffix) => prefix + scope + '-' + id + suffix;
  return ${toJs(ast, { handlers: jsx }).value}
}`;
}

export function paperFigures() {
  return {
    name: 'paper-figures', enforce: 'pre',
    async resolveId(id, importer) {
      // React Fast Refresh imports the generated component from its own module.
      if (id === importer && id.endsWith('.svg.paper-diagram.jsx')) return id;
      const match = id.match(/^(.*\.svg)\?paper-(diagram|image)$/);
      if (!match) return;
      const file = await this.resolve(match[1], importer, { skipSelf: true });
      if (!file) throw Error('Missing paper figure: ' + match[1]);
      return file.id + '.paper-' + match[2] + (match[2] === 'diagram' ? '.jsx' : '.js');
    },
    async load(id) {
      const match = id.match(/^(.*\.svg)\.paper-(diagram|image)\.jsx?$/);
      if (!match) return;
      this.addWatchFile(match[1]);
      const source = forScreen(await readFile(match[1], 'utf8'));
      if (match[2] === 'diagram') return compileDiagram(source);
      return 'export default ' + JSON.stringify('data:image/svg+xml;base64,' + Buffer.from(source).toString('base64'));
    },
  };
}
