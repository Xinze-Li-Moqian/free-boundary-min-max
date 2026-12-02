import katex from 'katex';
import { sourceSpan } from './typed-math.js';

// Terms offered as components must be named objects in the source, with no
// comparison or arithmetic operation at the top level. A different subscript
// or accent is a different object. Keep variables in text and limits private.
const identifier = /^(?:[A-Za-z]|\\[A-Za-z]+)(?:[_^](?:[A-Za-z0-9]|\{[^{}]+\}))*$/;
const keys = node => JSON.stringify(node, (key, value) => key === 'loc' ? undefined : value);
// Source whitespace outside text does not change a parsed formula.
export function sameFormula(left, right, options) {
  return left === right || keys(katex.__parse(left, options)) === keys(katex.__parse(right, options));
}

const simpleName = tex => identifier.test(tex) && !/^\\(?:to|partial|Rightarrow|infty)$/.test(tex);
const unstableIndices = new Set(['t','s','i','j','k','r','n','x','y','p','a','b','0','1']);

export function compileComponents(terms, options) {
  const index = new Map();
  for (const [tex, to, config] of terms) {
    const atoms = katex.__parse(tex, options);
    if (!atoms.length) continue;
    const signature = atoms.map(keys);
    const list = index.get(signature[0]) ?? [];
    if (!list.some(item => item.signature.join() === signature.join())) {
      list.push({ to, signature, spelling: config?.exactSource ? tex : undefined });
      index.set(signature[0], list);
    }
  }
  for (const list of index.values()) list.sort((a,b) => b.signature.length - a.signature.length);
  return index;
}

// Local declarations supply named terms, including the left side of :=.
// Only accept a single named atom or its function application. Delimited
// tuples, predicates and lists of arguments cannot declare a new variable.
export function localTermCandidates(rows, scope) {
  const terms=[];
  const named=/^(?:(?:\\(?:widehat|hat|widetilde|tilde|check|overline|bar|mathcal|mathbf|mathfrak|mathbb)\s*)?(?:[A-Za-z]|\\[A-Za-z]+|\{(?:[A-Za-z]|\\[A-Za-z]+)\}))(?:'|[_^](?:\\[A-Za-z]+|[A-Za-z0-9]|\{[^{}]+\}))*$/;
  for(const [source,to] of rows) {
    const tex=source.split(/:=|\\colon\b/)[0].trim();
    const application=/^(.+?)\(([^()]*)\)$/.exec(tex);
    const head=application?application[1]:tex;
    if(!simpleName(head) && !named.test(head)) continue;
    if(unstableIndices.has(head) || (!application && /^\\(?:to|partial|Rightarrow|infty)$/.test(head))) continue;
    if(scope==='proofs/thm-prescribed-realization.mdx' && /^[A-Za-z]$/.test(tex)) continue;
    terms.push([tex,to]);
  }
  return terms;
}

function componentSpan(node, tex) {
  const span=sourceSpan(node,tex);
  if(span) return span;
  if(node.type==='supsub') {
    const base=componentSpan(node.base,tex);
    const scripts=[node.sub,node.sup].filter(Boolean).map(n=>componentSpan(n,tex));
    if(base && scripts.length && scripts.every(Boolean)) return [base[0],Math.max(...scripts.map(s=>s[1]))];
    // KaTeX expands literal primes to a synthetic superscript.
    const primes=node.sup?.type==='ordgroup' && node.sup.body.every(n=>n.text==='\\prime');
    if(base && !node.sub && primes && tex.slice(base[1]).startsWith("'".repeat(node.sup.body.length)))
      return [base[0],base[1]+node.sup.body.length];
  }
  // KaTeX locates the characters of a text command, but omits the command's own span.
  if (node.type === 'text' && node.font === '\\text' && node.body.length) {
    const first = sourceSpan(node.body[0], tex);
    const last = sourceSpan(node.body.at(-1), tex);
    const prefix = '\\text{';
    if (first && last && tex.slice(0, first[0]).endsWith(prefix) && tex[last[1]] === '}') {
      return [first[0] - prefix.length, last[1] + 1];
    }
  }
  if(node.type==='font' || node.type==='overline') {
    const child=componentSpan(node.body,tex);
    if(!child) return;
    const prefix=tex.slice(0,child[0]).trimEnd();
    const command='\\'+(node.font??node.type);
    if(prefix.endsWith(command)) return [prefix.length-command.length,child[1]];
    const start=prefix.replace(/\{\s*$/,'').trimEnd();
    const close=/^\s*\}/.exec(tex.slice(child[1]));
    if(prefix.endsWith('{') && start.endsWith(command) && close)
      return [start.length-command.length,child[1]+close[0].length];
  }
}

export function bindComponents(tex, index, options, ownId, relationId) {
  const changes = [];
  function visitList(nodes) {
    const signatures = nodes.map(keys);
    for (let i=0; i<nodes.length; i++) {
      const node=nodes[i];
      const match=index.get(signatures[i])?.find(({to,signature}) => to!==ownId
        && signature.every((k,j)=>signatures[i+j]===k));
      if (match) {
        const last=i+match.signature.length-1;
        const end=componentSpan(nodes[last],tex);
        let start=componentSpan(node,tex)?.[0];
        // An operator macro can have no source location after KaTeX expansion.
        // Recover its registered spelling only at the end of the matched AST span.
        if(start===undefined && end && match.spelling && tex.slice(0,end[1]).endsWith(match.spelling))
          start=end[1]-match.spelling.length;
        if(start!==undefined && end) {
          const raw=tex.slice(start,end[1]).trimEnd();
          // An expanded macro or a stripped brace may have supplied only a
          // partial span. Never recreate math from the spelling of a declaration.
          let parsed;
          try { parsed=katex.__parse(raw,options).map(keys); } catch { /* incomplete source span */ }
          if(parsed?.length===match.signature.length && parsed.every((k,j)=>k===match.signature[j])) {
            changes.push([start,start+raw.length,'{\\objref{'+match.to+'}{'+raw+'}}']);
            i=last;
            continue;
          }
        }
      }
      // Contents of scripted variables, words, explicit refs and typography
      // are not independent occurrences of an identically spelled variable.
      if (node.type==='supsub') {
        if (node.base?.type==='op' || node.base?.type==='operatorname') {
          for (const arg of [node.sub,node.sup]) if(arg?.type==='ordgroup') visitList(arg.body);
        }
      } else if (node.type === 'leftright' && node.left === '\\{' && node.right === '.' && node.body[0]?.type === 'array') {
        for (const row of node.body[0].body) {
          for (const cell of row) visitList([cell]);
        }
      } else if(['ordgroup','overline','leftright','sqrt','sizing','styling'].includes(node.type)) {
        if(Array.isArray(node.body)) visitList(node.body);
        else if(node.body?.type==='ordgroup') visitList(node.body.body);
      } else if(node.type==='genfrac') {
        for(const arg of [node.numer,node.denom]) if(arg.type==='ordgroup') visitList(arg.body);
      } else if(node.type==='tag') visitList(node.body);
    }
  }
  const atoms=katex.__parse(tex,options);
  visitList(atoms);
  // Open the reading of this particular relation. The arrow in an existing
  // typed metric limit already opens its more precise topology definition.
  const body=atoms.length===1 && atoms[0].type==='tag'?atoms[0].body:atoms;
  const relations=body.filter(atom=>atom.type==='atom' && atom.family==='rel');
  if(relationId && relations.length===1) {
    const span=sourceSpan(relations[0],tex);
    if(span && !changes.some(([start,end])=>start<span[1] && span[0]<end)) {
      const raw=tex.slice(...span).trimEnd();
      changes.push([span[0],span[0]+raw.length,'\\mathrel{\\objref{'+relationId+'}{'+raw+'}}']);
    }
  }
  for(const [start,end,value] of changes.sort((a,b)=>b[0]-a[0])) tex=tex.slice(0,start)+value+tex.slice(end);
  return tex;
}
