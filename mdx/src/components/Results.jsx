import { useState } from 'react';
import { useContentId } from './ContentScope.jsx';

const files = import.meta.glob('../statements/*.mdx', { eager: true });
const proofs = import.meta.glob('../proofs/*.mdx', { eager: true, import: 'default' });
const summaries = import.meta.glob('../summaries/*.mdx', { eager: true, import: 'default' });
const setups = import.meta.glob('../contexts/*.mdx', { eager: true, import: 'default' });

const parts = import.meta.glob('../parts/*/*.mdx', { eager: true });

export function Part({ of, name }) {
  const content = parts[`../parts/${of}/${name}.mdx`];
  const id = useContentId(`part-${of}-${name}`);
  if (!content) throw Error('Unknown statement part: ' + of + '/' + name);
  return <div id={id}><content.default /></div>;
}

export function getResult(to) {
  const [id, part = 'statement', extra] = to.split('#');
  const entry = files[`../statements/${id}.mdx`];
  const Proof = proofs[`../proofs/${id}.mdx`];
  const name = part.startsWith('statement.') ? part.slice('statement.'.length) : null;
  const piece = name && parts[`../parts/${id}/${name}.mdx`];
  if (extra !== undefined || !entry || (!piece && !['statement', 'proof'].includes(part)) || (part === 'proof' && !Proof)) {
    throw Error('Unknown reference: ' + to);
  }
  const anchor = piece ? `part-${id}-${name}` : (part === 'proof' ? 'proof-' + id : id);
  const { meta, default: Body } = entry;
  return { id, part, piece, meta, Body, Proof, Summary: summaries[`../summaries/${id}.mdx`],
    label: `${meta.kind} ${meta.number}`, href: `#/s/${meta.section}/${anchor}` };
}

export function Setup({ id }) {
  const Body = setups[`../contexts/${id}.mdx`];
  if (!Body) throw Error('Unknown mathematical setup: ' + id);
  return <Body />;
}

export function Statement({ id }) {
  const { Body, meta, Proof, label } = getResult(id);
  const place = useContentId(id), proofPlace = useContentId('proof-' + id);
  return (
    <section id={place} className="note-def" data-kind={meta.kind}>
      <div className="statement-body"><Body /></div>
      {Proof && <details className="statement-proof" id={proofPlace}>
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

export function ResultContents({ to }) {
  const { Body, Summary, Proof, meta, label, part, piece } = getResult(to);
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
