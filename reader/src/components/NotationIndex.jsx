import { useContext } from 'react';
import notation from 'virtual:notation-index';
import leanCards from 'virtual:lean-cards';
import { getObject, relativeObjectId } from '../paperObjects.js';
import { CurrentObject } from './ContentScope.jsx';
import { Ref } from './ReadingCard.jsx';
import { CardButton } from './CardView.jsx';
import './notation.css';

// Notation cards are owned by one paper's namespace; the package itself uses bare ids.
const bareId = id => id.slice(id.indexOf(':') + 1);

// Formalized cards carry a mark; the status comes from the Lean sources, not from the card.
// Lean data is keyed by bare ids, or by `paper:id` for a paper's own statements.
const lookup = (table, id) => table[bareId(id)] ?? table[__PAPER__ + ':' + bareId(id)];

export function LeanMark({ id }) {
  const lean = leanCards[relativeObjectId(useContext(CurrentObject), id)];
  if (!lean) return null;
  const names = lean.map(d => d.name.replace(/^FBMinMax\./, '')).join(', ');
  if (lookup(notation.stated, id)) {
    const tip = 'The statement is formalized in Lean (' + names + '); its proof is left as sorry.';
    return <span className="lean-mark lean-mark-assumed" tabIndex="0" role="img" aria-label={tip} data-tip={tip}>⊢</span>;
  }
  const fields = lookup(notation.assumptions, id) ?? [];
  const open = fields.filter(field => !notation.realized[field]);
  const realized = fields.filter(field => notation.realized[field]);
  const tip = 'Formalized in Lean: ' + names + '. '
    + (open.length ? 'Rests on the abstract model fields ' + open.join(', ') + '. ' : fields.length ? '' : 'Proved from the definitions alone. ')
    + (realized.length ? 'Realized in the Euclidean model through TauCeti: ' + realized.map(field => field + ' (' + notation.realized[field] + ')').join(', ') + '.' : '');
  return <span className={'lean-mark' + (open.length ? ' lean-mark-assumed' : '')} tabIndex="0" role="img" aria-label={tip} data-tip={tip}>⊢</span>;
}

export function NotationIndex({ only, headings = true }) {
  return notation.categories.filter(c => !only || only.includes(c.id)).map(category =>
    <section key={category.id} className="notation-category">
      {headings && <h2 id={'notation-' + category.id}>{category.title}</h2>}
      <div className="notation-rows">
        {category.entries.map(({ id, name, symbol, summary }) =>
          <div className="notation-row" key={id} id={headings ? id : undefined}>
            <Ref to={id}><span className="notation-symbol" dangerouslySetInnerHTML={{ __html: symbol }} /></Ref>
            <div className="notation-text">
              <span className="notation-name">{name}</span>
              <span dangerouslySetInnerHTML={{ __html: summary }} />
            </div>
            <CardButton id={id} inline />
          </div>)}
      </div>
      {category.chains && <Chains chains={category.chains} rule={category.chainRule} />}
    </section>);
}

// Inclusions between families, and the reversed inequalities between their widths.
function Chains({ chains, rule }) {
  const link = (id, html) => <Ref to={id}><span dangerouslySetInnerHTML={{ __html: html }} /></Ref>;
  const joined = (items, relation) => items.map((item, i) => <span key={item.id}>
    {i > 0 && <span className="notation-relation" dangerouslySetInnerHTML={{ __html: notation.relations[relation] }} />}
    {link(item.id, item.html)}
  </span>);
  return <div className="notation-chains">
    <span className="notation-block-title notation-chains-title">
      {rule ? <Ref to={rule}>Inclusions</Ref> : 'Inclusions'}{rule && <LeanMark id={rule} />}
    </span>
    {chains.map(chain => {
      const widths = chain.filter(id => notation.widths[id]).reverse().map(id => ({ id, html: notation.widths[id] }));
      return <div className="notation-chain" key={chain.join()}>
        <div>{joined(chain.map(id => ({ id, html: notation.symbols[id] })), 'subseteq')}</div>
        {widths.length > 1 && <div>{joined(widths, 'le')}</div>}
      </div>;
    })}
  </div>;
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

// The Lean declarations of a card, with their source. A proposition defined in Lean but not
// proved is labelled as a formalized statement.
export function LeanSource({ id }) {
  const lean = leanCards[id];
  if (!lean) return null;
  const stated = lookup(notation.stated, id);
  return <details className="reading-disclosure" data-part="lean">
    <summary>lean{stated && <span className="lean-stated"> · statement only</span>}</summary>
    <div>
      {stated && <p className="lean-stated-note">The statement is formalized in Lean; its proof is left as <code>sorry</code>.</p>}
      {lean.map(({ name, html, file, line, href }) => <div className="reading-lean" key={name}>
        <div className="reading-lean-code" dangerouslySetInnerHTML={{ __html: html }} />
        <a href={href} target="_blank" rel="noreferrer">{file}:{line}</a>
      </div>)}
    </div>
  </details>;
}
