import { Ref } from './ReadingCard.jsx';
import { Statement, Setup, Part } from './Results.jsx';
import { Place, Figure } from './ContentScope.jsx';
import { Equation, EquationRef } from './Equation.jsx';
import { sources } from '../notes/references.mdx';

function Citation({ work, title, children }) {
  const href = sources[work];
  if (!href) throw new Error(`Missing source URL for citation ${work}`);
  return <a href={href} title={title} data-citation={work} target="_blank" rel="noopener noreferrer">{children}</a>;
}

export const components = { Statement, Setup, Part, Ref, Place, Figure, Citation, Equation, EquationRef };
