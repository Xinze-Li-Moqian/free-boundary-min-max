import { createContext, useContext } from 'react';
import { Ref } from './ReadingCard.jsx';
import { CurrentObject } from './ContentScope.jsx';

const InsideWholeFormula = createContext(false);

export function MathOperand({ to, children, symbol }) {
  const covered = useContext(InsideWholeFormula);
  const current = useContext(CurrentObject);
  if (covered || current === to) return children;
  return <Ref to={to} symbol={symbol}>{children}</Ref>;
}

export function FormulaLink({ to, mode, place, showOperands, children }) {
  const current = useContext(CurrentObject);
  // The numbered equation's own card uses its original display. Here the
  // components become live, just as in a generated formula definition.
  if (current === to) return children;

  const preview = showOperands ? <div className="formula-operands">{children}</div> : undefined;
  return <Ref to={to} place={place} symbol formula={mode} operandPreview={preview}>
    <InsideWholeFormula.Provider value={true}>{children}</InsideWholeFormula.Provider>
  </Ref>;
}
