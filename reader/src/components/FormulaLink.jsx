import { createContext, useContext } from 'react';
import { Ref } from './ReadingCard.jsx';
import { CurrentObject } from './ContentScope.jsx';

const InsideWholeFormula = createContext(false);

// A linked symbol inside a linked formula stays live: hovering or clicking it opens its own card,
// and the rest of the formula opens the formula's.
export function MathOperand({ to, children, symbol, appearance }) {
  const covered = useContext(InsideWholeFormula);
  const current = useContext(CurrentObject);
  if (current === to) return children;
  return <Ref to={to} symbol={symbol} appearance={appearance} nested={covered}>{children}</Ref>;
}

export function FormulaLink({ to, mode, place, appearance, showOperands, children }) {
  const current = useContext(CurrentObject);
  // The numbered equation's own card uses its original display. Here the
  // components become live, just as in a generated formula definition.
  if (current === to) return children;

  const preview = showOperands && {
    expression: <div className="formula-operands">{children}</div>,
    replacesExpression: showOperands === 'replace',
  };
  return <Ref to={to} place={place} appearance={appearance} symbol formula={mode} operandPreview={preview}>
    <InsideWholeFormula.Provider value={true}>{children}</InsideWholeFormula.Provider>
  </Ref>;
}
