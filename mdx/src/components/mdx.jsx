import { sources } from '../notes/references.mdx';

const statements = import.meta.glob('../statements/*.mdx', { eager: true });

function Statement({ id }) {
  const { default: Body, meta } = statements['../statements/' + id + '.mdx'];
  return <section id={id} className="note-def" data-kind={meta.kind}><Body /></section>;
}

function Citation({ work, title, children }) {
  const href = sources[work];
  if (!href) throw new Error(`Missing source URL for citation ${work}`);
  return <a href={href} title={title} data-citation={work} target="_blank" rel="noopener noreferrer">{children}</a>;
}

export const components = { Statement, Citation };
