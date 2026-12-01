import { PaperObject } from './PaperObjects.jsx';
import { FormulaLink, MathOperand } from './FormulaLink.jsx';
import { Ref } from './ReadingCard.jsx';
import { Statement, Setup, Part } from './Results.jsx';
import { Place, Figure } from './ContentScope.jsx';
import { sources } from '../notes/references.mdx';

function Citation({ work, title, children }) {
  const href = sources[work];
  if (!href) throw new Error(`Missing source URL for citation ${work}`);
  return <a href={href} title={title} data-citation={work} target="_blank" rel="noopener noreferrer">{children}</a>;
}

function EquationRef({ id }) {
  return <Ref to={id} equation />;
}

export const components = { MathOperand, FormulaLink, PaperObject, Statement, Setup, Part, Ref, Place, Figure, Citation, Equation: PaperObject, EquationRef };
