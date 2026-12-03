import {components as shared} from '../../../../free-boundary-min-max/mdx/src/components/mdx.jsx';
import {getObject} from '@reader/paperObjects.js';
import {useContentId} from '@reader/components/ContentScope.jsx';

import {placements} from 'virtual:sharp-numbering';
import {chapters} from '../notes/chapters.js';

function Subsection({id, children}) {
  return <h2 id={useContentId(id)}>{placements[id].number}. {children}</h2>;
}

function ChapterRef({id}) {
  const chapter = chapters.find(entry => entry.id === id);
  return <a href={'#/s/' + id}>Section {chapter.number}</a>;
}

function ObjectLabel({to}) {
  return getObject(to).label;
}

function ObjectNumber({to}) {
  return getObject(to).meta.number;
}

function CardEntry({id}) {
  const {Body, Proof} = getObject(id);
  const place = useContentId(id), proofPlace = useContentId('proof-' + id);
  return <section id={place}>
    <Body />
    {Proof && <details className="statement-proof" id={proofPlace}>
      <summary>Proof</summary>
      <div className="proof-body"><Proof /></div>
    </details>}
  </section>;
}

function PlacedProof({id}) {
  const {Proof} = getObject(id + '#proof');
  return <div id={useContentId('proof-' + id)}><Proof /></div>;
}

export const components = {...shared, Subsection, ChapterRef, ObjectLabel, ObjectNumber, CardEntry, PlacedProof};
