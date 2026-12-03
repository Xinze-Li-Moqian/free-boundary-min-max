import {components as shared} from '@reader/components/mdx.jsx';
import {ManuscriptLink} from '@reader/components/ManuscriptLink.jsx';
import { sources } from '../notes/references.mdx';

function Citation({ work, title, appearance, children }) {
  const href = sources[work];
  if (!href) throw new Error(`Missing source URL for citation ${work}`);
  return <ManuscriptLink appearance={appearance} href={href} title={title} data-citation={work} target="_blank" rel="noopener noreferrer">{children}</ManuscriptLink>;
}

export const components = {...shared, Citation};
