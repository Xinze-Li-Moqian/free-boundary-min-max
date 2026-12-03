const {paperFile} = require('./paths.cjs');
// Project the revised filling conventions onto the frozen edition in memory.
// New definitions and estimates are rendered independently from the printed paper.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const katex = require('katex');
const macros = require('../../papers/free-boundary-min-max/mdx/math-macros.json');
const read = name => fs.readFileSync(paperFile('tex/'+name+'.tex'),'utf8');
const pre = read('2-preliminaries');
const compact = read('7-localization-and-no-escape');
const R = String.raw;
function between(source, start, end) {
  const a=source.indexOf(start), b=source.indexOf(end,a+start.length);
  assert.ok(a>=0 && b>a,'Missing print passage: '+start);
  return source.slice(a,b).trim();
}
function render(source) {
  let ordinal=0;
  const prose = source.trim()
    .replace(/\\hypertarget\{[^}]+\}\{\}/g,'')
    .replace(/\\hypertarget\{filling-path\}\{\\emph\{filling path\}\}/g,'filling path')
    .replace(/\\(?:hyperref\[[^\]]+\]|hyperlink\{[^}]+\}|emph)\{([^{}]*)\}/g,'$1')
    .replace(/\\begin\{enumerate\}\[[^\n]+\]|\\end\{enumerate\}/g,'')
    .replace(/\\item(?:\\label\{[^}]+\})?/g,()=>['(i)','(ii)','(iii)'][ordinal++])
    .replace(/~?\\ref\{sw:(continuity|boundary)\}/g,(_,s)=>s==='continuity'?' (sw2)':' (sw1)')
    .replace('Definition~\\ref{critical-set-of-paths}','Definition 7.6')
    .replace('Definition~\\ref{def:filling-path-class}','Definition 7.5')
    .replace(R`Figure~\ref{fig:localization-after-pull-tight}\protect\subref{panel:localization-escape}`,'Figure 6.1(a)')
    .replace('Zhou~\\cite[\\S1, Notations]{Zho20}','Zhou [Zho20, §1, Notations]')
    .replace(/\\cite\[([^\]]+)\]\{WangEquiv\}/g,(_,loc)=>'[Wan23, '+loc.replaceAll('~',' ').replaceAll('--','–')+']')
    .replaceAll('``','“').replaceAll("''",'”').replaceAll('--','–');
  return prose.replace(/\\\[([\s\S]*?)\\\]|\$([^$]+)\$/g,(_,d,i)=>katex.renderToString((d??i).trim(),{
    macros:{...macros,'\\objref':'\\href{paper-object:#1}{#2}'},trust:true,strict:'ignore',displayMode:d!==undefined,
  }));
}
function statement(tex, kind, label, number) {
  const start=tex.indexOf('\\label{'+label+'}'), pos=tex.lastIndexOf('\\begin{'+kind+'}[',start);
  const title=tex.slice(pos,start).match(/\[([^\]]+)\]$/)[1];
  const body=between(tex.slice(start),'\\label{'+label+'}','\\end{'+kind+'}').slice(('\\label{'+label+'}').length);
  return '<b class="note-def-title">'+kind[0].toUpperCase()+kind.slice(1)+' '+number+' ('+title+').</b> '+render(body);
}
const readingDistance = between(pre,'For fillings $E,F$ in the background','Finally, we recall')
  .replace(R`\operatorname{Vol}(E\triangle F)+\mathbf F\bigl(V_E,V_F\bigr)`,
    R`\objref{fillings-modulo-null-sets}{\operatorname{Vol}(E\triangle F)}+\objref{def-F-metric}{\mathbf F\bigl(V_E,V_F\bigr)}`);
const passages = {
  generic:render(between(pre,'Throughout, ``generic', '\n\n')),
  derivative:render(between(pre,'For a set $E$ of finite perimeter','\\begin{proposition}')),
  identified:render(between(pre,'We identify Caccioppoli sets by','\n')),
  associated:render(between(pre,'For a filling $E$, the interior boundary','\\end{definition}')),
  perimeter:render(between(pre.slice(pre.indexOf('\\label{def:relative-perimeter}')),'For a measurable set','Equivalently,')
    .replace('of the interior boundary assigns','of the interior boundary varifold assigns')),
  distance:render(readingDistance),
  annular:statement(pre,'definition','def:annular-almost-minimizing','2.19'),
  perimeterIdentity:render(between(pre,'Here $\\Per(U)=\\mathbf M(\\partial_IU)$.',' We first prove')),
  widthEndpoints:render(between(pre,'For a smooth target, prescribing','\n')),
  path:render(between(pre,'A \\hypertarget{filling-path}', '\n')),
  covariance:render(between(read('5-nested-sweepout'),'For each initial slice','Fix $\\beta')),
  pathClass:statement(compact,'definition','def:filling-path-class','7.5'),
  widthLead:render(between(compact,'On compact $X$ the topology of','\\begin{equation}')),
  critical:statement(compact,'definition','critical-set-of-paths','7.6'),
  mass:statement(compact,'lemma','lem:critical-varifold-mass','7.7'),
  massProof:render(between(compact,'By Definition~\\ref{critical-set-of-paths}, there are','\\end{proof}')),
  escape:render(between(compact,'For local varifold convergence on a noncompact','\n')),
  realization:render(between(compact,'There exists a \\hyperlink{generic-metrics}','If\n')),
};

function revisedFormula(section, tex) {
  if (section==='preliminaries' || section==='no-escape-to-infinity') {
    tex=tex.replaceAll('\\abs{\\mu_\\Omega}','\\abs{D\\chi_\\Omega}')
      .replace(/\\Per\((\\Omega(?:_t)?|E(?:\\cap F|\\cup F)?|F),\s*(?=A\)|U\)|D\)|U_i\)|B_r\(x\))/g,'\\Per($1;')
      .replaceAll('|\\partial_I\\Omega_t|','V_{\\Omega_t}').replace('\\mapstoV','\\mapsto V');
  }
  if (section==='preliminaries'||section==='localization')
    tex=tex.replace(/(?<![a-zA-Z\\])F\((?=S(?:_j)?\)|\\\{\\(?:Omega|Gamma)_t)/g,'\\mathcal H(');
  if (section==='nested-sweepouts')
    tex=tex.replace(/\\mu_([st])/g,'\\|V_{\\Omega_$1}\\|').replaceAll('\\|\\partial_I G_i\\|','\\|V_{G_i}\\|').replaceAll('|\\partial_I E|','V_E');
  return tex;
}

async function projectFillingRevision(page,section) {
  if(!['preliminaries','nested-sweepouts','no-escape-to-infinity','localization','references'].includes(section))return;
  await page.evaluate(({section,p})=>{
    const root=document.querySelector('article .note-body');
    const el=id=>root.querySelector('#'+id);
    const paragraph=text=>{
      const result=[...root.querySelectorAll('p')].find(e=>e.textContent.includes(text));
      if(!result) throw Error('Missing frozen paragraph: '+text);
      return result;
    };
    // Locate text boundaries without flattening the surrounding links or math.
    function offset(node,word) {
      const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
      while(walker.nextNode()) {
        const n=walker.currentNode,i=n.textContent.indexOf(word);
        if(i>=0&&!n.parentElement.closest('.katex'))return [n,i];
      }
      throw Error('Missing frozen text: '+word);
    }
    function replace(node,from,to,html){
      const range=new Range();range.selectNodeContents(node);
      if(from)range.setStart(...offset(node,from));
      if(to)range.setEnd(...offset(node,to));
      range.deleteContents();range.insertNode(range.createContextualFragment(html));
    }
    const add=(node,where,html)=>node.insertAdjacentHTML(where,' '+html+' ');
    if(section==='preliminaries'){
      const penalty=paragraph('We first prove the upper bound directly for good sweepouts');
      replace(penalty,'Write ', 'We first prove', p.perimeterIdentity+' ');
      add(el('def-width').querySelector('.statement-body'),'beforeend', p.widthEndpoints);

      add(paragraph('We denote by'),'beforebegin',p.generic);
      add(el('prop-cacc-cycle'),'beforebegin',p.derivative);
      const total=paragraph('Gauss–Green measure satisfies');
      replace(total,'Gauss–Green measure satisfies','satisfies','total variation ');
      replace(paragraph('Given a Caccioppoli set'),' For ', 'For ', ' '+p.identified+' ');
      add(el('def-boundary-decomposition').querySelector('.statement-body'),'beforeend',p.associated);
      const body=el('def-relative-perimeter').querySelector('.statement-body');
      replace(body,'For a measurable set','Equivalently,',p.perimeter+' ');
      add(el('def-F-metric'),'afterend',p.distance);
      add(el('support-index'),'afterend',p.annular);
      add(el('def-sweepout'),'afterend',p.path);
    }
    if(section==='nested-sweepouts'){
      const lead=paragraph('We control the integrals against both');
      replace(lead,'Write ','Fix ',p.covariance+' ');
    }
    if(section==='localization'){
      const lead=paragraph('Use the following relative class');
      replace(lead,'Use the following relative class',null,p.pathClass+' '+p.widthLead);
      add(el('lem-metric-width-gap'),'beforebegin',p.critical+' '+p.mass+'Proof'+p.massProof+' □ '+p.escape);
      el('lem-metric-width-gap').querySelector('.note-def-title').textContent='Lemma 7.8 (Width gap under local metric deformation).';
      const body=el('thm-prescribed-realization').querySelector('.statement-body');
      body.querySelector('.note-def-title').textContent='Theorem 7.9 (Min-max realization with prescribed endpoint fillings).';
      replace(body,'There is a residual','If',p.realization+' ');
    }
    if(section==='references'){
      add(paragraph('Department of Mathematics'),'beforebegin','<span id="bib-Zho20">[Zho20]</span> Xin Zhou, <a href="https://arxiv.org/pdf/1901.01173">On the multiplicity one conjecture in min-max theory</a>, Annals of Mathematics 192 (2020), no. 3, 767–820.');
      add(root,'beforeend','Source audit for Theorem 7.9 (中文)');
    }
  },{section,p:passages});
  const formulas=await page.$$eval('article .note-body .katex',nodes=>nodes.map(el=>[el.querySelector('annotation').textContent,!!el.closest('.katex-display'),Boolean(el.closest('#def-sweepout')),Boolean(el.closest('#def-width'))]));
  const changes=formulas.map(([tex,displayMode,sweepout,width])=>{
    let revised=revisedFormula(section,tex);
    if(section==='preliminaries'){
      if(sweepout && revised==='\\{\\Omega_t\\}_{t \\in [0,1]}') revised='S='+revised;
      if(sweepout && revised.startsWith('\\mathcal H(\\{\\Omega_t\\}) :=')) revised=revised.replace('\\{\\Omega_t\\}','S');
      if(width && revised.startsWith('W(U) :=')) revised=revised.replaceAll('\\{\\Omega_t\\}','S');
      revised=revised.replaceAll('P_U','\\Per(U)');
    }
    return revised===tex?null:katex.renderToString(revised,{displayMode,macros});
  });
  await page.evaluate(changes=>{
    const formulas=document.querySelectorAll('article .note-body .katex');
    changes.forEach((html,i)=>{
      if(!html)return;
      const el=formulas[i].closest('.katex-display')??formulas[i];
      el.outerHTML=html;
    });
  },changes);
}
module.exports={projectFillingRevision};
