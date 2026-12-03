import { useContext } from 'react';
import notation from 'virtual:notation-index';
import leanCards from 'virtual:lean-cards';
import { getObject, relativeObjectId } from '../paperObjects.js';
import { CurrentObject } from './ContentScope.jsx';
import { Ref } from './ReadingCard.jsx';
import './notation.css';

// Notation cards are owned by one paper's namespace; the package itself uses bare ids.
const bareId = id => id.slice(id.indexOf(':') + 1);

// Formalized cards carry a mark; the status comes from the Lean sources, not from the card.
export function LeanMark({ id }) {
  const lean = leanCards[relativeObjectId(useContext(CurrentObject), id)];
  if (!lean) return null;
  const tip = 'Formalized in Lean: ' + lean.map(d => d.name.replace(/^FBMinMax\./, '')).join(', ');
  return <span className="lean-mark" tabIndex="0" role="img" aria-label={tip} data-tip={tip}>⊢</span>;
}

export function NotationIndex({ only }) {
  return notation.categories.filter(c => !only || only.includes(c.id)).map(category =>
    <section key={category.id} className="notation-category">
      <h2 id={'notation-' + category.id}>{category.title}</h2>
      <div className="notation-rows">
        {category.entries.map(({ id, name, symbol, summary }) =>
          <div className="notation-row" key={id} id={id}>
            <Ref to={id}><span className="notation-symbol" dangerouslySetInnerHTML={{ __html: symbol }} /></Ref>
            <div className="notation-text">
              <span className="notation-name">{name}</span>
              <span dangerouslySetInnerHTML={{ __html: summary }} />
            </div>
            <LeanMark id={id} />
          </div>)}
      </div>
    </section>);
}

// The fixed frame of a notation or rule card: symbol above the body, rules or owners below it.
export function NotationHeader({ object }) {
  const symbol = notation.symbols[bareId(object.id)];
  return symbol ? <div className="notation-card-symbol" dangerouslySetInnerHTML={{ __html: symbol }} /> : null;
}

export function NotationFooter({ object }) {
  const { rules } = object.meta;
  const owners = notation.owners[bareId(object.id)];
  const generated = notation.statements[bareId(object.id)];
  return <>
    {generated && <div className="notation-block notation-generated">
      <span className="notation-block-title">Statement rendered from <code>lean</code></span>
      {generated.map(({ name, html }) => <div key={name} title={name} dangerouslySetInnerHTML={{ __html: html }} />)}
    </div>}
    {rules ? <CardLinks title="Rules" owner={object.id} ids={rules} />
      : owners && <CardLinks title="About" owner={object.id} ids={owners} />}
  </>;
}

function CardLinks({ title, owner, ids }) {
  return <>
    <span className="notation-block-title">{title}</span>
    <ul className="notation-rules">{ids.map(id => <li key={id}>
      <Ref to={id}>{getObject(relativeObjectId(owner, id)).label}</Ref>
      <LeanMark id={id} />
    </li>)}</ul>
  </>;
}

export function Conventions({ children }) {
  return <div className="notation-block"><span className="notation-block-title">Conventions</span>{children}</div>;
}

export function Remarks({ children }) {
  return <div className="notation-block"><span className="notation-block-title">Remarks</span>{children}</div>;
}
