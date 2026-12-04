import { SECTIONS } from '@paper/notes/index.js';
import { getObject, hasObject, notation, objectInfo } from '../paperObjects.js';
import { paperHref } from '../paperHref.js';
import { Ref } from './ReadingCard.jsx';

const PAPERS = { 'free-boundary-min-max': 'Free Boundary', 'sharp-localization': 'Sharp' };
const chapterIndex = Object.fromEntries(SECTIONS.map((section, i) => [section.id, i]));
const numberOf = number => String(number ?? '').split(/[.\s]/).map(Number).filter(Number.isFinite);
const compare = (a, b) => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? -1) !== (b[i] ?? -1)) return (a[i] ?? -1) - (b[i] ?? -1);
  return 0;
};

// Where an object is used: the chapters, statements and proofs of this paper that cite it, in
// reading order, and a count for each other paper. Generated from the registry, never written.
export function UsedIn({ object }) {
  const { usedBy = [], elsewhere = {} } = objectInfo(object.id);
  const items = usedBy.flatMap(place => {
    if (place.chapter) {
      const index = chapterIndex[place.chapter];
      if (index === undefined) return [];
      const { number, title } = SECTIONS[index];
      return [{ key: place.chapter, rank: [index, -1],
        node: <a href={'#/s/' + place.chapter}>{(number ? '§' + number + ' ' : '') + (title ?? place.chapter)}</a> }];
    }
    if (!hasObject(place.to)) return [];
    const target = getObject(place.to);
    const label = place.to.endsWith('#proof') ? 'Proof of ' + target.label : target.label;
    return [{ key: place.to, rank: [chapterIndex[target.meta.section] ?? SECTIONS.length, ...numberOf(target.meta.number)],
      node: <Ref to={place.to}>{label.replace(/\.$/, '')}</Ref> }];
  }).sort((a, b) => compare(a.rank, b.rank));
  const others = Object.entries(elsewhere);
  if (!items.length && !others.length) return null;
  const inPackage = notation.packageIds.includes(object.id);
  return <details className="reading-disclosure used-in" data-part="used-in">
    <summary>Used in · {items.length + others.reduce((n, [, count]) => n + count, 0)}</summary>
    <div>
      {items.length > 0 && <ul className="notation-rules">{items.map(item => <li key={item.key}>{item.node}</li>)}</ul>}
      {others.map(([paper, count]) => <p className="used-in-elsewhere" key={paper}>
        Also used in {inPackage ? <a href={paperHref(paper, 'sweepout-notation', object.id)}>{PAPERS[paper] ?? paper}</a> : PAPERS[paper] ?? paper}
        {' '}({count} {count === 1 ? 'place' : 'places'})
      </p>)}
    </div>
  </details>;
}
