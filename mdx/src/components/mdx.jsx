import { Fragment } from 'react';
import { ManuscriptLink } from './ManuscriptLink.jsx';
import { PaperObject } from './PaperObjects.jsx';
import { FormulaLink, MathOperand } from './FormulaLink.jsx';
import { Ref } from './ReadingCard.jsx';
import { Statement, Setup, Part } from './Results.jsx';
import { Place, Figure } from './ContentScope.jsx';
import { sources } from '../notes/references.mdx';

function Citation({ work, title, appearance, children }) {
  const href = sources[work];
  if (!href) throw new Error(`Missing source URL for citation ${work}`);
  return <ManuscriptLink appearance={appearance} href={href} title={title} data-citation={work} target="_blank" rel="noopener noreferrer">{children}</ManuscriptLink>;
}

function EquationRef({ id, appearance }) {
  return <Ref to={id} equation appearance={appearance} />;
}

export const components = { Link: ManuscriptLink, ReadingExpression: Fragment, MathOperand, FormulaLink, PaperObject, Statement, Setup, Part, Ref, Place, Figure, Citation, Equation: PaperObject, EquationRef };
