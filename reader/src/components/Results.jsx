import { useContext, useState } from 'react';
import { CurrentObject, useContentId } from './ContentScope.jsx';
import { getObject, getSetup, getStatementPart, relativeObjectId } from '../paperObjects.js';
import { CardButton } from './CardView.jsx';

export function Part({ of, name }) {
  const owner = useContext(CurrentObject);
  const { default: Body } = getStatementPart(relativeObjectId(owner, of), name);
  const id = useContentId(`part-${of}-${name}`);
  return <div id={id}><Body /></div>;
}

export function Setup({ id }) {
  const Body = getSetup(id);
  return <Body />;
}

export function Statement({ id, outlineId, children: outline }) {
  const owner = useContext(CurrentObject);
  const { Body, meta, Proof, label, part } = getObject(id);
  if (part === 'body') throw Error('Expected a statement: ' + id);
  const place = useContentId(id), proofPlace = useContentId('proof-' + id);
  return (
    <section id={place} className="note-def" data-kind={meta.kind}>
      <div className="statement-body">
        {!owner && <CardButton id={id} />}
        <Body />
      </div>
      {Proof && (meta.proofSection ? <ProofLink id={id} outlineId={outlineId}>{outline}</ProofLink> : <details className="statement-proof" id={proofPlace}>
        <summary aria-label={'Proof of ' + label}>Proof</summary>
        <div className="proof-body"><Proof /></div>
      </details>)}
    </section>
  );
}

// Preview material is mounted only when a reader opens it.
function Disclosure({ label, children }) {
  const [open, setOpen] = useState(false);
  return <details className="reading-disclosure" data-part={label.toLowerCase()} open={open}
    onToggle={e => { if (e.target === e.currentTarget) setOpen(e.currentTarget.open); }}>
    <summary>{label}</summary>
    {open && <div>{children}</div>}
  </details>;
}

export function ResultContents({ object }) {
  const { Body, Summary, Proof, meta, label, part, piece } = object;
  if (part === 'proof') return <>
    <strong className="note-def-title">Proof of {label}</strong>
    <Disclosure label="Statement"><Body /></Disclosure>
    {meta.setup && <Disclosure label="Setup"><Setup id={meta.setup} /></Disclosure>}
    <Proof />
  </>;
  return <>
    {piece ? <>
      <strong className="note-def-title">{label} · {piece.title}</strong>
      <piece.default />
      {piece.readingNote && <p>{piece.readingNote}</p>}
      <Disclosure label="Statement"><Body /></Disclosure>
    </> : Summary ? <>
      <strong className="note-def-title">{label} · Summary</strong>
      <Summary />
      <Disclosure label="Statement"><Body /></Disclosure>
    </> : <Body />}
    {meta.setup && <Disclosure label="Setup"><Setup id={meta.setup} /></Disclosure>}
    {Proof && <Disclosure label="Proof"><Proof /></Disclosure>}
  </>;
}

export function ProofLink({ id, outlineId, children: outline }) {
  const { href, label } = getObject(id + '#proof');
  const place = useContentId(outlineId);
  if (outline) return (
    <div className="statement-proof-actions">
      <details className="statement-proof">
        <summary><span id={place}>Proof outline</span> <span className="outline-marker" aria-hidden="true">▸</span></summary>
        <div className="proof-body">{outline}</div>
      </details>
      <a className="full-proof-link" href={href}>Read full proof →</a>
    </div>
  );
  return <p><a href={href} data-link-appearance="color">Proof of {label} →</a></p>;
}
