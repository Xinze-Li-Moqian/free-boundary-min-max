import { useContext, useState } from 'react';
import { CurrentObject, useContentId } from './ContentScope.jsx';
import { embedKind, getObject, getSetup, getStatementPart, relativeObjectId } from '../paperObjects.js';
import { PaperObject } from './PaperObjects.jsx';
import { CardButton } from './CardView.jsx';

function Part({ of, name }) {
  const owner = useContext(CurrentObject);
  const { default: Body } = getStatementPart(relativeObjectId(owner, of), name);
  const id = useContentId(`part-${of}-${name}`);
  return <div id={id}><Body /></div>;
}

function Setup({ id }) {
  const Body = getSetup(id);
  return <Body />;
}

function Statement({ id, outlineId, children: outline }) {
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

function ProofLink({ id, outlineId, children: outline }) {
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

// A proof placed apart from its statement.
function PlacedProof({ id }) {
  const { Proof } = getObject(id + '#proof');
  return <div id={useContentId('proof-' + id)}><Proof /></div>;
}

// Every object shown in the text is written <Embed id="…">: how it is shown follows from what it is.
// A statement with a number of its own is a framed statement; `id#statement.name` is one part of a
// statement, `id#proof` a proof placed apart, and anything else its body.
export function Embed({ id, outlineId, children }) {
  const kind = embedKind(id);
  if (kind === 'setup') return <Setup id={id} />;
  if (kind === 'part') return <Part of={id.split('#')[0]} name={id.split('#statement.')[1]} />;
  if (kind === 'proof') return <PlacedProof id={id.split('#')[0]} />;
  if (kind === 'statements') return <Statement id={id} outlineId={outlineId}>{children}</Statement>;
  return <PaperObject id={id} />;
}
