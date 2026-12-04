import { Fragment } from 'react';
import { ManuscriptLink } from './ManuscriptLink.jsx';
import { FormulaLink, MathOperand } from './FormulaLink.jsx';
import { EnclosingLink, Ref } from './ReadingCard.jsx';
import { Conventions, NotationIndex, Remarks } from './NotationIndex.jsx';
import { Embed } from './Results.jsx';
import { Place, Figure } from './ContentScope.jsx';

// A link to a place in the text. A reference inside it is a nested link.
function Link(props) {
  return <EnclosingLink.Provider value=""><ManuscriptLink {...props} /></EnclosingLink.Provider>;
}

export const components = { Link, ReadingExpression: Fragment, MathOperand, FormulaLink, Embed, Ref, Place, Figure, NotationIndex, Conventions, Remarks };
