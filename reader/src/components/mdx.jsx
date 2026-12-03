import { Fragment } from 'react';
import { ManuscriptLink } from './ManuscriptLink.jsx';
import { PaperObject } from './PaperObjects.jsx';
import { FormulaLink, MathOperand } from './FormulaLink.jsx';
import { Ref } from './ReadingCard.jsx';
import { Conventions, NotationIndex, Remarks } from './NotationIndex.jsx';
import { Statement, Setup, Part, ProofLink } from './Results.jsx';
import { Place, Figure } from './ContentScope.jsx';

function EquationRef({ id, appearance }) {
  return <Ref to={id} equation appearance={appearance} />;
}

export const components = { Link: ManuscriptLink, ReadingExpression: Fragment, MathOperand, FormulaLink, PaperObject, Statement, Setup, Part, ProofLink, Ref, Place, Figure, Equation: PaperObject, EquationRef, NotationIndex, Conventions, Remarks };
