import { readFileSync, readdirSync } from 'node:fs';
import { bindComponents, compileComponents, localTermCandidates, sameFormula } from './reading-components.js';
import { paperTerms, scopedTerms, sectionTerms, readingWords } from './reading-terms.js';
import { annotateMath } from './typed-math.js';
import { allowMathObject } from './math-objects.js';
import { relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../src/', import.meta.url));
const directory = new URL('../readings/', import.meta.url);
const registry = 'virtual:formula-readings';
const prefix = 'virtual:formula-reading/';
const records = new Map();
const bindings = new Map();
const key = (file, tex) => file + '\n' + tex;

const localTerms = new Map();
const compiled = new Map();
const vocabulary = new RegExp('\\b('+Object.keys(readingWords).sort((a,b)=>b.length-a.length).join('|')+')\\b','gi');
const wordTargets = new Map(Object.entries(readingWords).map(([w,to])=>[w.toLowerCase(),to]));
function readingText(text, id) {
  // Preserve written references. Only link the first use of an established term.
  const used = new Set([id]);
  const pieces=text.split(/(<Ref\b[^>]*\/>|<Ref\b[^>]*>.*?<\/Ref>)/g);
  return pieces.map((piece,i)=>{
    if(i%2) return piece;
    return piece.replace(vocabulary,word=>{
      const to=wordTargets.get(word.toLowerCase());
      if(used.has(to)) return word;
      used.add(to);
      return '<Ref to="'+to+'">'+word+'</Ref>';
    });
  }).join('');
}

function loadReadings() {
  localTerms.clear();
  compiled.clear();
  records.clear();
  bindings.clear();
  for (const file of readdirSync(directory).filter(p => p.endsWith('.json'))) {
    const section = file.slice(0,-5);
    const scopes = JSON.parse(readFileSync(new URL(file,directory),'utf8'));
    for (const [scope, rows] of Object.entries(scopes)) {
      const original = readFileSync(resolve(source, scope), 'utf8');
      const notation = original.match(/^export const notation = "([\w-]+)";/m)?.[1];
      const named = localTermCandidates(Object.entries(rows).map(([tex,v])=>[tex,typeof v==='string'?v:v[0]]),scope);
      localTerms.set(scope, [...named, ...(sectionTerms[section] ?? [])]);
      for (const [tex, value] of Object.entries(rows)) {
        if (typeof value === 'string') {
          bindings.set(key(scope,tex), {to:value, section});
          continue;
        }
        const [id, title, prose, place] = value;
        if (records.has(id)) throw Error('Duplicate formula reading: '+id);
        const numbered = scope.startsWith('equations/');
        const record = {to:id, section, scope, tex, title, prose, place, numbered, notation};
        records.set(id,record);
        bindings.set(key(scope,tex),record);
      }
    }
  }
}

export function formulaReadings({ include } = {}) {
  loadReadings();
  return {
    name:'manuscript-formula-readings',
    buildStart() { this.addWatchFile(fileURLToPath(directory)); },
    handleHotUpdate({file,server}) {
      if (file.startsWith(fileURLToPath(directory))) {
        loadReadings();
        server.moduleGraph.invalidateAll();
        server.ws.send({type:'full-reload'});
        return [];
      }
    },
    watchChange(path) { if(path.startsWith(fileURLToPath(directory))) loadReadings(); },
    resolveId(id) {
      if(id===registry) return '\0'+registry;
      if(id.startsWith(prefix) && records.has(id.slice(prefix.length,-4))) return id;
    },
    load(id) {
      if(id==='\0'+registry) {
        const keys=include ?? [...records.keys()];
        for (const key of keys) if (!records.has(key)) throw Error('Unknown cited formula reading: '+key);
        return keys.map((k,i)=>'import * as r'+i+' from '+JSON.stringify(prefix+k+'.mdx')+';').join('\n')
          +'\nexport default {'+keys.map((k,i)=>JSON.stringify(k)+':r'+i).join(',')+'};';
      }
      if(!id.startsWith(prefix)) return;
      const row=records.get(id.slice(prefix.length,-4));
      if(!row) return;
      const meta={section:row.section,kind:'Notation',label:row.title,place:row.place??row.to};
      if(row.numbered) return readingText(row.prose,row.to);
      const expression = '$$\n'+row.tex+'\n$$';
      let body;
      if (typeof row.prose === 'string') {
        body = expression+'\n\n'+readingText(row.prose,row.to);
      } else {
        const template = readFileSync(new URL(row.prose.template, directory), 'utf8');
        const parts = template.split('<ReadingExpression />');
        if (parts.length !== 2) throw Error('Expected one formula slot in '+row.prose.template);
        body = parts[0]+expression+parts[1];
      }
      const notation = row.notation ? 'export const notation = '+JSON.stringify(row.notation)+';' : '';
      return 'export const meta = '+JSON.stringify(meta)+';\n\n'+notation+'\n\n'+body+'\n';
    },
  };
}

export function readingComponents({macros}) {
  return (tree,file)=>{
    const name=file.path??'';
    const virtual=name.includes(prefix) ? records.get(name.split(prefix).at(-1).slice(0,-4)) : null;
    const scope=virtual?.scope??relative(source,name).split(sep).join('/');
    if(!localTerms.has(scope)) return;
    const options={macros,trust:allowMathObject,displayMode:true};
    function termsFor(scope) {
      if (!compiled.has(scope)) {
        compiled.set(scope, compileComponents([
          ...(scopedTerms[scope] ?? []), ...localTerms.get(scope), ...paperTerms,
        ], options));
      }
      return compiled.get(scope);
    }
    function visit(node) {
      if(node.name==='Ref'||node.name==='Link'||node.name==='Citation'||node.type==='link'||node.name==='a') return;
      const display=node.type==='math'||(node.type==='code'&&node.lang==='math');
      if(display || node.type==='inlineMath') {
        const before=node.value;
        const original=file.data.originalMath?.get(before)??before;
        const binding = bindings.get(key(scope, original));
        const to = virtual?.to ?? binding?.to;
        node.value = bindComponents(before, termsFor(scope), options, to, virtual ? undefined : to);
        const target = !virtual && binding && !binding.scope && records.get(to);
        if (target && !target.numbered && sameFormula(original, target.tex, options)) {
          // Give local operands precedence; fill any remaining unbound tokens
          // from the definition before using this single rendering in the card.
          if (target.notation) node.value = annotateMath(node.value, target.notation, options);
          node.value = bindComponents(node.value, termsFor(target.scope), options, to);
          file.data.sameReadingFormula ??= new Set();
          file.data.sameReadingFormula.add(original);
        }
        if(before!==node.value) {
          file.data.originalMath??=new Map();
          file.data.originalMath.set(node.value,original);
          if(node.type==='math') node.data.hChildren[0].children[0].value=node.value;
          if(node.type==='inlineMath') node.data.hChildren[0].value=node.value;
        }
      } else node.children?.forEach(visit);
    }
    visit(tree);
  };
}

const jsx=(name,props,children)=>({type:'mdxJsxTextElement',name,
  attributes:Object.entries(props).filter(([,v])=>v!==undefined).map(([name,value])=>({type:'mdxJsxAttribute',name,value})),children});
function descend(node, predicate) {
  if(predicate(node)) return node;
  for(const child of node.children??[]) { const found=descend(child,predicate); if(found) return found; }
}

// A source formula is one link. Its KaTeX operand nodes render as plain
// glyphs there and become links when the expanded expression is displayed.
export function linkReadings() {
  return (tree, file) => {
    const path = relative(source, file.path ?? '').split(sep).join('/');
    const seen = new Set();

    function formula(node) {
      const classes = node.properties?.className ?? [];
      if (!classes.includes('katex-display') && !classes.includes('katex')) return;
      const tex = descend(node, n => n.tagName === 'annotation')?.children[0]?.value;
      // Only the defining expression may be replaced by an occurrence's local operands.
      if (file.path?.includes(prefix) && classes.includes('katex-display')) {
        const record = records.get(file.path.split(prefix).at(-1).slice(0,-4));
        if (tex === record?.tex) return jsx('ReadingExpression', {}, [node]);
      }
      // The annotation shows a copied formula as plain TeX; a reading is keyed by the formula as
      // written, with its \card references. Look a formula up under either.
      const written = [...(file.data?.plainMath ?? [])].filter(([, plain]) => plain === tex).map(([w]) => w);
      const item = [tex, ...written].map(t => bindings.get(key(path, t))).find(Boolean);
      if (!item) return;

      const mode = classes.includes('katex-display') ? 'display' : 'inline';
      const place = !item.numbered && !item.place && item.scope === path && !seen.has(item.to) ? item.to : undefined;
      if (place) seen.add(place);
      // An alias can lead to a general definition with a different expansion.
      // Bring this occurrence's operands into that card with their local scope.
      const otherOperand = n => n.name === 'MathOperand' && n.attributes.some(a => a.name === 'to' && a.value !== item.to);
      const showOperands = !item.scope && descend(node, otherOperand)
        ? (file.data?.sameReadingFormula?.has(tex) ? 'replace' : 'prepend')
        : undefined;
      return jsx('FormulaLink', {to: item.to, mode, place, showOperands}, [node]);
    }

    function isReference(node) {
      return node.name === 'Ref' || node.name === 'Link' || node.name === 'Citation' || node.name === 'a' || node.tagName === 'a';
    }

    function wrap(node, children, keepPlace) {
      const copy = {...node, children};
      if (!keepPlace && node.attributes) copy.attributes = node.attributes.filter(a => a.name !== 'place' && a.name !== 'id');
      if (!keepPlace && node.properties?.id) {
        copy.properties = {...node.properties};
        delete copy.properties.id;
      }
      return copy;
    }

    // A citation title or a linked phrase can contain a formula of its own.
    // Preserve the surrounding destination on the text on each side.
    function splitReference(node) {
      function segments(child) {
        if (child.name === 'FormulaLink') return [{formula: true, nodes: [child]}];
        if (!descend(child, n => n.name === 'FormulaLink')) return [{formula: false, nodes: [child]}];
        return group(child.children).map(({formula, nodes}, i) => ({
          formula, nodes: [wrap(child, nodes, i === 0)],
        }));
      }
      function group(children) {
        const groups = [];
        for (const part of children.flatMap(segments)) {
          if (groups.at(-1)?.formula === part.formula) groups.at(-1).nodes.push(...part.nodes);
          else groups.push(part);
        }
        return groups;
      }
      const pieces = group(node.children);
      return jsx('span', {'data-split-reference': ''}, pieces.flatMap(({formula, nodes}, i) =>
        formula ? nodes : [wrap(node, nodes, i === 0)]));
    }

    function visit(node) {
      if (node.name === 'MathOperand' || (node.name === 'Ref' && node.attributes.some(a => a.name === 'symbol'))) return node;
      const whole = formula(node);
      if (whole) return whole;
      if (!node.children) return node;
      node.children = node.children.flatMap(visit);
      if (isReference(node) && descend(node, n => n.name === 'FormulaLink')) return splitReference(node);
      return node;
    }
    visit(tree);
  };
}
