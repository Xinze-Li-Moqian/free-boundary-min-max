import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import paths from './paths.cjs';
import { createHash } from 'node:crypto';
import { createProcessor } from '@mdx-js/mdx';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import katex from 'katex';
import macros from '../../papers/free-boundary-min-max/mdx/math-macros.json' with {type:'json'};
import { termCards } from '../../papers/free-boundary-min-max/mdx/build/term-cards.js';

import { typedMath } from '../../papers/free-boundary-min-max/mdx/build/typed-math.js';
import { formulaReadings, readingComponents } from '../../papers/free-boundary-min-max/mdx/build/formula-readings.js';

const mathMacros = {...macros, '\\objref':'\\href{paper-object:#1}{#2}'};
const read = path => readFileSync(path, 'utf8');
const root = paths.paperFile('mdx/src') + '/';
// The file an <Embed id="…"> shows.
const embedFile = id => {
  const [base, part] = id.split('#');
  if (part?.startsWith('statement.')) return 'parts/' + base + '/' + part.slice('statement.'.length) + '.mdx';
  if (part === 'proof') return 'proofs/' + base + '.mdx';
  const directory = ['statements', 'equations', 'contexts'].find(d => existsSync(root + d + '/' + base + '.mdx')) ?? 'objects';
  return directory + '/' + base + '.mdx';
};
const hash = s => createHash('sha256').update(s).digest('hex').slice(0,16);
const processor = createProcessor({remarkPlugins:[remarkMath, remarkGfm]});
const sections = [...read(root+'notes/index.js').matchAll(/"id": "([^"]+)"/g)].map(m=>m[1]);
const sources = new Map();
const edges = new Map();
const entries = [];
const generated = termCards();
const virtualIds = [...generated.load('\0virtual:paper-term-cards').matchAll(/"virtual:paper-term\/([^"]+)"/g)].map(m=>m[1]);
const dirs = ['notes','statements','proofs','equations','contexts','parts','summaries','objects'];
mkdirSync(paths.reportsDir, {recursive: true});
const store = resolve(paths.reportsDir, 'coverage.jsonl');
const previous = existsSync(store) ? new Map(read(store).trim().split('\n').filter(Boolean).map(line=>{const x=JSON.parse(line); return [x.key,x]})) : new Map();
for(const dir of dirs) for(const name of readdirSync(root+dir,{recursive:true}).filter(p=>p.endsWith('.mdx'))) sources.set(dir+'/'+name,read(root+dir+'/'+name));
for(const id of virtualIds) sources.set('term-cards/'+id,generated.load('virtual:paper-term/'+id));
const readings = formulaReadings();
const virtualOrigins = new Map();
const handbook = new Map();
for (const name of readdirSync(paths.paperFile('mdx/readings')).filter(n=>n.endsWith('.json'))) {
  for (const [file, bindings] of Object.entries(JSON.parse(read(paths.paperFile('mdx/readings',name))))) {
    handbook.set(file, bindings);
    for (const value of Object.values(bindings)) {
      if (typeof value==='string') continue;
      const fileName = value[0]+'.mdx';
      virtualOrigins.set('reading-cards/'+fileName,{file,section: name.slice(0,-5)});
      sources.set('reading-cards/'+fileName, readings.load('virtual:formula-reading/'+fileName));
    }
  }
}
function mathTargets(value, displayMode) {
  const ids = new Set();
  function visit(n) {
    if (Array.isArray(n)) { n.forEach(visit); return; }
    if (!n?.type) return;
    if (n.type==='href' && n.href.startsWith('paper-object:')) ids.add(n.href.slice(13));
    for (const [k,v] of Object.entries(n)) if (k!=='loc' && typeof v==='object') visit(v);
  }
  visit(katex.__parse(value,{displayMode,macros:mathMacros,trust:true}));
  return [...ids];
}
function metadata(tree, name) {
  return tree.children.flatMap(n=>n.data?.estree?.body??[]).flatMap(n=>n.declaration?.declarations??[]).find(d=>d.id.name===name)?.init;
}
const files = new Map();
for(const [file,source] of sources) {
  const tree=processor.parse(source), meta=metadata(tree,'meta');
  const fields=Object.fromEntries((meta?.properties??[]).map(p=>[p.key.name??p.key.value,p.value.value]));
  const id=basename(file,'.mdx'), dir=file.split('/')[0], edgesHere=[];
  const origin=virtualOrigins.get(file);
  if(origin) fields.section??=origin.section;
  const scope=metadata(tree,'notation')?.value??origin?.file??file;
  const resource = {path:origin?'virtual:formula-reading/'+id+'.mdx':resolve(root,file),data:{}};
  typedMath({macros:mathMacros})(tree,resource);
  readingComponents({macros:mathMacros})(tree,resource);
  files.set(file,{fields,id,dir,scope,readers:new Set()}); edges.set(file,edgesHere);
  const counts = new Map();
  function add(kind,original,node,targets=[]) {
    const prefix=[file,kind,hash(original)].join(':'), repeat=counts.get(prefix)??0;
    counts.set(prefix,repeat+1);
    const key=prefix+':'+repeat, line=node.position.start.line;
    entries.push({key,file,line,offset:node.position.start.offset,scope,kind,original,targets,status:'pending'});
  }
  function walk(node, explicit) {
    const attr = Object.fromEntries((node.attributes??[]).map(a=>[a.name,typeof a.value==="object" ? a.value?.data?.estree?.body?.[0]?.expression?.value : a.value]));
    if(node.name==='Ref' && node.attributes.some(a=>a.name==='symbol')) explicit=attr.to;
    if(node.attributes?.some(a=>a.value?.value==='meta.operandType')) attr.to='riemannian-metric';    const math=node.type==='math'||node.type==='inlineMath'||(node.type==='code'&&node.lang==='math');
    if(math) {
      const inline=node.type==='inlineMath';
      const original=resource.data.originalMath?.get(node.value)??node.value;
      const binding=handbook.get(file)?.[original];
      const owner=explicit??(Array.isArray(binding)?binding[0]:binding)??(['term-cards','reading-cards'].includes(dir)?id:undefined);
      const operands=mathTargets(node.value,!inline);
      add(inline?'inline':'display',original,node,[...new Set([owner,...operands].filter(Boolean))]);
      Object.assign(entries.at(-1),{whole:owner,operands});
    }
    if(node.type==='paragraph' || node.name==='figcaption') {
      const paragraph=source.slice(node.position.start.offset,node.position.end.offset);
      if(node.name==='figcaption'||/\b(?:let|fix|write|denote|call|define|choose|set|denotes|defined|means|consists of|we use|we take|throughout|we say|we refer to|we identify|we consider|denoted|called|is said to|are understood|is understood|stands for|by convention)\b/i.test(paragraph))
        add(node.name==='figcaption'?'caption':'convention',paragraph,node);
    }
    if(node.name==='Embed') edgesHere.push(embedFile(attr.id));
    if(node.name==='Citation') add(dir==='notes' && id==='references'?'bibliography':'citation',attr.work,node,['bib-'+attr.work]);
    if(['Ref','FigureKey'].includes(node.name)) add('reference',attr.to??attr.id,node,[attr.to??attr.id]);
    node.children?.forEach(child=>walk(child,explicit));
  }
  if(dir==='statements'){
    for(const dep of ['proofs','summaries']) if(sources.has(dep+'/'+id+'.mdx')) edgesHere.push(dep+'/'+id+'.mdx');
    if(fields.setup) edgesHere.push('contexts/'+fields.setup+'.mdx');
    if(fields.kind==='Definition') add('definition',fields.kind+' '+fields.number,tree,[id]);
  }
  if (['objects','term-cards','reading-cards'].includes(dir)) add('card',fields.label??id,tree,[id]);
  walk(tree);
}
function descend(file,section,ancestors=[]) {
  if(ancestors.includes(file)) throw Error('Recursive inclusion '+[...ancestors,file]);
  const info=files.get(file);
  if(!info) throw Error('Missing inclusion '+file);
  if(info.readers.has(section)) return;
  info.readers.add(section);
  for(const dep of edges.get(file)) descend(dep,section,[...ancestors,file]);
}
for(const section of sections) descend('notes/'+section+'.mdx',section);
for(const [file,info] of files) if(!info.readers.size && info.fields.section) descend(file,info.fields.section);
const callers = new Map();
for (const row of entries.filter(e=>['reference','inline','display'].includes(e.kind))) {
  for(const target of row.targets) {
    const pages = callers.get(target)??new Set();
    for (const page of files.get(row.file).readers) pages.add(page);
    callers.set(target,pages);
  }
}
const definitions=new Map();
for (const [f,info] of files) if(['statements','objects','term-cards','reading-cards','equations'].includes(info.dir)) {
  const src=(definitions.get(info.id)??'')+sources.get(f);
  definitions.set(info.id,src);
}
// Fingerprint the content that opens for each target, including disclosed
// proofs, named parts and setups. Cycles through Ref are interaction paths,
// not transclusions, and never expand during this dependency check.
const dependencyDigests=new Map();
function targetDigest(target) {
  if(dependencyDigests.has(target)) return dependencyDigests.get(target);
  const [id,part]=target.split('#');
  const statement='statements/'+id+'.mdx';
  const material=[definitions.get(id)??id];
  function include(file) {
    material.push(sources.get(file));
    for(const child of edges.get(file)??[]) include(child);
  }
  if(sources.has(statement)) {
    if(part==='proof') include('proofs/'+id+'.mdx');
    else if(part?.startsWith('statement.')) include('parts/'+id+'/'+part.slice(10)+'.mdx');
    else include(statement);
  }
  const digest=hash(material.join('\n'));
  dependencyDigests.set(target,digest);
  return digest;
}
const perFile=new Map();
for(const row of entries) {
  if(!perFile.has(row.file)) perFile.set(row.file,[]);
  perFile.get(row.file).push(row);
}
for(const item of entries) {
  const info=files.get(item.file);
  item.pages=[...info.readers];
  if(!item.pages.length) throw Error('Unplaced '+item.file);
  item.section=info.fields.section??item.pages[0];
  if(item.kind==='card') item.place=info.fields.place??info.id;
  item.canonical=virtualOrigins.get(item.file)?.file??item.file;
  const part=info.dir==='proofs'?'#proof':info.dir==='parts'?'#statement.'+info.id:'';
  const object=info.dir==='parts'?item.file.split('/')[1]:info.id;
  item.referencedFrom=[...new Set([...(callers.get(object+part)??[]),...(callers.get(object)??[]),...item.pages])];
  item.sourceHash=hash(sources.get(item.file));
  if(['convention','caption'].includes(item.kind)) {
    const children=perFile.get(item.file).filter(r=>['inline','display','reference'].includes(r.kind)
      && item.offset<=r.offset && r.offset<item.offset+item.original.length);
    item.targets=children.length?[...new Set(children.flatMap(r=>r.targets))]:previous.get(item.key)?.targets??[];
  }
  item.dependencyHash=hash(JSON.stringify(item.targets.map(t=>[t,targetDigest(t)])));
  const old=previous.get(item.key);
  if(old?.sourceHash===item.sourceHash && old.dependencyHash===item.dependencyHash) { item.status=old.status; item.evidence=old.evidence;
    if(old.manuscript) item.manuscript=old.manuscript;
    if(old.readerOnly) item.readerOnly=old.readerOnly; }
}
writeFileSync(store,entries.map(e=>JSON.stringify(e)).join('\n')+'\n');
for(const section of sections) {
 const items=entries.filter(e=>e.section===section), math=items.filter(e=>['inline','display'].includes(e.kind));
 console.log(section,items.length,math.length,math.filter(e=>e.kind==='display').length,new Set(math.map(e=>e.original)).size);
}
