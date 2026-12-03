import { useState } from 'react';
import { useContentId } from './ContentScope.jsx';
import { getObject, getSetup, getStatementPart } from '../paperObjects.js';

export function Part({ of, name }) {
  const { default: Body } = getStatementPart(of, name);
  const id = useContentId(`part-${of}-${name}`);
  return <div id={id}><Body /></div>;
}

export function Setup({ id }) {
  const Body = getSetup(id);
  return <Body />;
}

export function Statement({ id }) {
  const { Body, meta, Proof, label, part } = getObject(id);
  if (part === 'body') throw Error('Expected a statement: ' + id);
  const place = useContentId(id), proofPlace = useContentId('proof-' + id);
  return (
    <section id={place} className="note-def" data-kind={meta.kind}>
      <div className="statement-body"><Body /></div>
      {Proof && meta.proofSection && <a className="detached-proof" href={"#/s/" + meta.proofSection + "/proof-" + id}>Proof of {label} →</a>}
      {Proof && !meta.proofSection && <details className="statement-proof" id={proofPlace}>
        <summary aria-label={'Proof of ' + label}>Proof</summary>
        <div className="proof-body"><Proof /></div>
      </details>}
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

export function ProofAt({ id }) {
  const { Proof, label } = getObject(id);
  return <details className="statement-proof detached" id={useContentId('proof-' + id)}>
    <summary>Proof of {label}</summary>
    <div className="proof-body"><Proof /></div>
  </details>;
}
