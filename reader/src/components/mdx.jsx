import { Fragment } from 'react';
import { ManuscriptLink } from './ManuscriptLink.jsx';
import { PaperObject } from './PaperObjects.jsx';
import { FormulaLink, MathOperand } from './FormulaLink.jsx';
import { EnclosingLink, Ref } from './ReadingCard.jsx';
import { Conventions, NotationIndex, Remarks } from './NotationIndex.jsx';
import { Statement, Setup, Part } from './Results.jsx';
import { Place, Figure } from './ContentScope.jsx';

// A link to a place in the text. A reference inside it is a nested link.
function Link(props) {
  return <EnclosingLink.Provider value=""><ManuscriptLink {...props} /></EnclosingLink.Provider>;
}

export const components = { Link, ReadingExpression: Fragment, MathOperand, FormulaLink, PaperObject, Statement, Setup, Part, Ref, Place, Figure, Equation: PaperObject, NotationIndex, Conventions, Remarks };
