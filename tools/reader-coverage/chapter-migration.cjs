const {paperFile} = require('./paths.cjs');
const fs = require('node:fs');
const katex = require('katex');
const labels = require('../../papers/free-boundary-min-max/mdx/src/figures/localization-labels.json');
const macros = require('../../papers/free-boundary-min-max/mdx/math-macros.json');

const tightening = fs.readFileSync(paperFile('tex/6-tightening-process.tex'),'utf8');
const localization = fs.readFileSync(paperFile('tex/7-localization-and-no-escape.tex'),'utf8');
const intro = fs.readFileSync(paperFile('tex/1-introduction.tex'),'utf8');
const number = {};
for (const dir of ['statements','equations']) {
  for (const filename of fs.readdirSync(paperFile('mdx/src/'+dir))) {
    const match=fs.readFileSync(paperFile('mdx/src/'+dir+'/'+filename),'utf8').match(/"?number"?:\s*"([^"]+)"/);
    if(match) number[filename.slice(0,-4)]=match[1];
  }
}
Object.assign(number,{'sec-pull-tight':'6','ch-no-escape-to-infinity':'7.1','fig-2675':'7.1','fig-time-axis-schematic':'7.2'});

function printText(tex) {
  return tex.trim().replace(/\\\[([\s\S]*?)\\\]|\$([^$]+)\$/g,(_,display,inline)=>
    katex.renderToString((display??inline).trim(),{macros,displayMode:display!==undefined}))
    .replace(/\\(?:eqref|ref)\{([^}]+)\}/g, (raw,l)=>{
      const n=number[l.replace(':','-')]??labels[l]??({'ch:convergence-of-min-max':7,'ch:morse-foliation':3,'ch:nested-sweepout':5}[l]);
      if (n===undefined) throw Error('Missing print label '+l);
      return raw.startsWith('\\eqref')?'('+n+')':n;
    }).replace(/\\protect\\subref\{([^}]+)\}/g,(_,id)=>labels['sub@'+id]).replace(/~/g,' ').replace(/--/g,'–');
}

// The frozen edition predates the chapter move. Update only displays and
// internal references with an identified target. External theorem numbers stay intact.
async function projectNumbers(page,section) {
  const roadmap=intro.split('\n').find(line=>line.startsWith('Sections~'));
  await page.evaluate(({number,section,roadmap})=>{
    const root=document.querySelector('article .note-body');
    function changeText(el,update){
      const nodes=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
      while(nodes.nextNode()){const node=nodes.currentNode;node.textContent=update(node.textContent);}
    }
    for(const a of root.querySelectorAll('a[href^="#/s/"]')){
      const [,,chapter,id]=a.getAttribute('href').split('/');
      const target=id?.replace(/^proof-/,'');
      const n=number[target];
      if(n && /^[267](?:\.|$)/.test(n) && /^[()\w \u00a0§.,-]*(?:[267]|A)(?:\.\d+)?(?:\([^)]*\))*[.)]?$/.test(a.textContent) && !a.querySelector('.katex'))
        changeText(a,s=>s.replace(/\b[267A](?:\.\d+)?\b/,n));
      if(chapter==='appendix' && target!=='app-realization') a.setAttribute('href','#/s/'+(['free-boundary-morse-index','support-index'].includes(target)?'preliminaries':'localization')+'/'+id);
      if(chapter==='no-escape-to-infinity') a.setAttribute('href','#/s/localization/'+id);
      if(target==='prop-pt-minimizing'||target==='sec-pull-tight') a.setAttribute('href','#/s/tightening/'+id);
    }
    for(const h of root.querySelectorAll('.note-def-title')){
      const n=number[h.closest('.note-def[id]')?.id];
      if(n) h.firstChild.textContent=h.firstChild.textContent.replace(/^(Definition|Remark|Proposition|Lemma|Theorem|Corollary) [267A]\.\d+/,(_,k)=>k+' '+n);
    }
    for(const tag of root.querySelectorAll('.katex .tag')){
      const eq=tag.closest('[id^="eq-"]');
      if(!eq||!/^([67])\./.test(number[eq.id])) continue;
      const n=number[eq.id];
      tag.textContent='('+n+')';
      const tex=tag.closest('.katex').querySelector('annotation');
      tex.textContent=tex.textContent.replace(/\\tag\{[^}]*\}/,'\\tag{'+n+'}');
    }
    // The legacy static figures have their number in the caption, in addition
    // to the chapter's in-text reference.
    for(const [id,n] of [['fig-2675','7.1'],['fig-time-axis-schematic','7.2']]){
      const caption=root.querySelector('#'+id+' figcaption strong');
      if(caption) changeText(caption,s=>s.replace(/6\.[12]/,n));
    }
    if(section==='introduction'){
      const p=[...root.children].find(n=>n.textContent.startsWith('Sections') && n.textContent.includes('interpolation and nested replacement'));
      if(!p?.textContent.includes('smooth doubles of an exhaustion')) throw Error('Missing previous introduction roadmap');
      p.innerHTML=roadmap;
    }
    if(section==='localization'){
      const passage=[...root.querySelectorAll('p')].find(p=>p.textContent.includes('The sweepout estimates of Sections'));
      const a=passage?.querySelector('a[href="#/s/localization/ch-no-escape-to-infinity"]');
      if(!a) throw Error('Missing compact-model setup');
      a.before('5 and the slice estimate of Section '); // Existing range begins with “Sections 2–”.
    }
    if(section==='no-escape-to-infinity'){
      const p=[...root.children].find(n=>n.textContent.includes('Throughout this section, fix a good set'));
      p.firstChild.textContent=p.firstChild.textContent.replace('Throughout this section','Throughout this subsection');
      for(const [oldId,newId,n] of [
        ['6-1-constants-attached-to-a-good-set','7-1-1-constants-attached-to-a-good-set','7.1.1'],
        ['6-2-regularization-of-a-good-sweepout','7-1-2-regularization-of-a-good-sweepout','7.1.2']]){
        const el=document.getElementById(oldId);
        el.id=newId;el.textContent=el.textContent.replace(/^6\.[12]/,n);
      }
    }
  },{number,section,roadmap:printText(roadmap)});
}

// Split the historical DOM at the actual subsection boundaries, then move
// the already-verified slice argument as a block. Compare all its proof text,
// equation tags, source formulas and operands in their new reading order.
async function projectOrder(page,oldSlice,snapshot) {
  const bridge=localization.match(/\\hypertarget\{sec:localized-stationary-limit\}\{\}\n\n([\s\S]*?)\n\n\\subsection\{/)[1];
  const inputs={oldSlice,goal:printText(tightening.split('\n')[2]),lead:printText(localization.split('\n')[2]),bridge:printText(bridge)};
  const sections=await page.$eval('article .note-body',(root,{oldSlice,goal,lead,bridge})=>{
    const setup=document.getElementById('sec-compact-detection').previousElementSibling;
    const gate=document.getElementById('sec-pull-tight');
    if(!setup.matches('h2') || !gate.previousElementSibling.matches('h2')) throw Error('Lost a historical subsection');
    function slice(first,last){
      const range=document.createRange();range.setStartBefore(first);range.setEndBefore(last);
      const div=document.createElement('div');div.append(range.cloneContents());return div.innerHTML;
    }
    const tail=document.createElement('span');root.append(tail);
    const tight=slice(gate,setup), compact=slice(setup,tail);
    return ['<span id="ch-tightening"></span> <p>'+goal+'</p> '+tight,
      '<span id="ch-convergence-of-min-max"></span> <p>'+lead+'</p> <h2 id="7-1-slice-non-escape">7.1. Slice non-escape.</h2> '+oldSlice+' <h3>A localized stationary limit.</h3> '+bridge+' '+compact];
  },inputs);
  const results={};
  for(const [i,id] of ['tightening','localization'].entries()){
    await page.$eval('article .note-body',(n,html)=>{n.innerHTML=html},sections[i]);
    results[id]=await snapshot(page);
  }
  return results;
}

async function checkLegacyRoutes(page,url) {
  const cases=[
    ['appendix','localization/app-realization'],
    ['appendix/proof-thm-prescribed-realization','localization/proof-thm-prescribed-realization'],
    ['appendix/free-boundary-morse-index','preliminaries/free-boundary-morse-index'],
    ['appendix/support-index','preliminaries/support-index'],
    ['no-escape-to-infinity','localization/ch-no-escape-to-infinity'],
    ['no-escape-to-infinity/6-1-constants-attached-to-a-good-set','localization/7-1-1-constants-attached-to-a-good-set'],
    ['no-escape-to-infinity/6-3-proof-of-proposition-6-1','localization/proof-prop-non-escape'],
    ['no-escape-to-infinity/eq-contradiction-hyp','localization/eq-contradiction-hyp'],
    ['localization/7-1-pull-tight-with-possible-loss-of-mass-at-infinity','tightening/sec-pull-tight'],
    ['localization/proof-prop-pt-minimizing','tightening/proof-prop-pt-minimizing'],
    ['localization/recorded-mass','tightening/recorded-mass'],
    ['localization/fig-localization-after-pull-tight','tightening/fig-localization-after-pull-tight'],
  ];
  for(const [old,canonical] of cases){
    await page.goto(url+'#/s/'+old);
    await page.waitForFunction(path=>{
      const [section,place]=path.split('/');
      const el=document.getElementById(place);
      return location.hash==='#/s/'+path && el?.closest('article')?.dataset.section===section &&
        !el.closest('details:not([open])');
    },{},canonical);
  }
}

module.exports={projectNumbers,projectOrder,checkLegacyRoutes};
