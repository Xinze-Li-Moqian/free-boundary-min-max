import './derivation.css';

export function Derivation({ children }) {
  return <div className="trace-calculation"><div className="trace-lines">{children}</div></div>;
}

export function Step({ children }) {
  return <div className="trace-step">{children}</div>;
}

export function From({ children }) {
  return <span className="trace-start">{children}</span>;
}

export function Bound({ relation = '≤', children }) {
  return <>
    <span className="trace-relation">{relation}</span>
    <span className="trace-value">{children}</span>
  </>;
}

export function Reason({ children }) {
  return <span className="trace-reason">({children})</span>;
}
