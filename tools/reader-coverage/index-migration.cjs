const {paperFile} = require('./paths.cjs');
// Project only the changed passages of the frozen edition, using the print source
// for new mathematics. The entire old compact-realization proof is transplanted.
const fs = require('node:fs');
const katex = require('katex');
const macros = require('../../papers/free-boundary-min-max/mdx/math-macros.json');
const read = p => fs.readFileSync(paperFile('tex/'+p+'.tex'),'utf8');
const excerpt = (s,start,end) => {
  const a=s.indexOf(start), b=s.indexOf(end,a+start.length);
  if(a<0||b<0) throw Error('Missing manuscript passage: '+start);
  return s.slice(a,b).trim();
};
const render = s => s.replace(/\\hypertarget\{[^}]*\}\{\}/g,'')
  .replace(/\\hyperlink\{[^}]*\}\{([^{}]*)\}/g,'$1')
  .replace('\\cite[Definition~2.4]{GWZ21}','Guang–Wang–Zhou [GWZ21, Definition 2.4]')
  .replace(/\\emph\{([^{}]*)\}/g,'<em>$1</em>')
  .replace(/\\hyperref\[[^\]]+\]\{([^{}]+)\}/g,'$1')
  .replace(/Definition~\\ref\{support-index\}/g,'Definition 2.18')
  .replace(/Definition~\\ref\{def:morse-index\}/g,'Definition 2.17')
  .replace('Guang--Wang--Zhou~\\cite[\\S2.1]{GWZ21}','Guang–Wang–Zhou, §2.1')
  .replace('~\\ref{sw:continuity}',' (sw2)')
  .replace(/\\\[([\s\S]*?)\\\]|\$([^$]+)\$/g,(_,display,inline)=>
    katex.renderToString((display??inline).trim(),{macros,displayMode:display!==undefined}));
const intro=read('1-introduction'), pre=read('2-preliminaries'), loc=read('7-localization-and-no-escape');
const theoremStart='\\begin{theorem}\\label{thm:main}\n';
const indexStart='\\begin{definition}[Morse index]\\label{def:morse-index}\n';
const theorem = render(excerpt(intro,theoremStart,'\\end{theorem}').slice(theoremStart.length));
const supportStart='\\begin{definition}[Support index]\\label{support-index}\n';
const definitionEnd='\\end{definition}';
const beforeIndex=excerpt(pre,'Fix an ambient metric $g$',indexStart);
const equationStart='\\begin{equation}\\label{morse-index-second-variation}';
const number=JSON.parse(fs.readFileSync(paperFile('mdx/src/equations/morse-index-second-variation.mdx'),'utf8')
  .match(/number: ("[^"]+")/)[1]);
const indexSetup=render(beforeIndex.replace(equationStart,'\\[')
  .replace(/\s*\\end\{equation\}/,'\\tag{'+number+'}\\]'));
const definition=render(excerpt(pre,indexStart,definitionEnd).slice(indexStart.length));
const afterDefinition=pre.slice(pre.indexOf(indexStart)).split(definitionEnd)[1].split(supportStart)[0];
const indexNotes=render(afterDefinition.trim());
const supportDefinition=render(excerpt(pre,supportStart,definitionEnd).slice(supportStart.length));
const embedding=render(excerpt(pre,'Let $(\\Sigma, \\partial\\Sigma)$ be a smooth hypersurface',definitionEnd)
  .replace(/\\begin\{enumerate\}\[[^\n]+\]\n\\item /,' (i) ')
  .replace(/\n\\item /,'(ii) ').replace('\\end{enumerate}',''));
const boundaryNotes=render(excerpt(pre,'For compact $\\Sigma$ the inclusion','\\begin{figure}'));
const figureLabel='fig:boundary-behavior';
const figureNumber='2.'+([...pre.matchAll(/\\label\{(fig:[^}]+)\}/g)].findIndex(m=>m[1]===figureLabel)+1);
const caption=excerpt(pre,'\\caption[Local boundary behavior]{','}\n\\label{'+figureLabel+'}')
  .slice('\\caption[Local boundary behavior]{'.length)
  .replace('\\protect\\subref{panel:true-boundary}','(a)').replace('\\protect\\subref{panel:false-boundary}','(b)');
const boundaryFigure='<figure><div>(a)</div> <div>(b)</div><figcaption>Figure '+figureNumber+'. '+render(caption)+'</figcaption></figure>';
const proof=render(excerpt(loc,'\\emph{The index of the limit.}','For each relatively compact open $D'));
const claim=render(excerpt(loc,'The \\hyperref[support-index]{support index} of $V$,','\\end{lemma}'));
const setup=render(excerpt(loc,'Here $X^{n+1}$','\\begin{theorem}'));
const end=render(excerpt(loc,'The same lemma bounds its index','\\end{proof}').replace('\\Per_g(','\\Per_{g}('));
async function projectIndexRevision(page,section,formerTheorem){
  await page.evaluate(({section,theorem,definition,indexSetup,indexNotes,supportDefinition,embedding,boundaryNotes,boundaryFigure,proof,claim,setup,end,formerTheorem,katexWidth})=>{
    const root=document.querySelector('article .note-body');
    const paragraphs=()=>[...root.querySelectorAll('p')];
    const add=(el,position,html)=>el.insertAdjacentHTML(position,html);
    const find=(text)=>{const el=paragraphs().find(p=>p.textContent.includes(text));if(!el)throw Error('Missing historical text: '+text);return el;};
    function replaceText(el,from,to) {
      const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
      while(w.nextNode()) if(w.currentNode.textContent.includes(from)){w.currentNode.textContent=w.currentNode.textContent.replace(from,to);return;}
      throw Error('Missing historical clause: '+from);
    }
    for(const a of root.querySelectorAll('a[href="#/s/appendix/app-realization"]')){
      const lead=a.previousSibling;
      if(!lead.textContent.match(/Appendix\s*$/)) throw Error('Unexpected appendix reference');
      lead.textContent=lead.textContent.replace(/Appendix\s*$/,'');
      a.textContent='Theorem 7.9';a.href='#/s/localization/thm-prescribed-realization';
    }
    if(section==='abstract')replaceText(find('with area at most'),'with area at most','with Morse index at most one and area at most');
    if(section==='introduction'){
      const body=document.querySelector('#thm-main .statement-body');
      if(!body.textContent.includes('(iii)'))throw Error('Missing three-part original main theorem');
      body.innerHTML='<b class="note-def-title">Theorem 1.1.</b> '+theorem;
      replaceText(find('the intersection in (iii)'),'the intersection in (iii)','the intersection with the closure of the good set');
      replaceText(find('the upper bound in (ii)'),'the upper bound in (ii)','the area bound');
      const width=[...root.querySelectorAll('#proof-thm-main .katex')].find(k=>k.querySelector('annotation')?.textContent.includes('\\omega_j=W_'));
      if(!width)throw Error('Missing old compact-model width');
      width.outerHTML=katexWidth;
      const ending=find('this proves all three assertions');
      const w=document.createTreeWalker(ending,NodeFilter.SHOW_TEXT);
      let node;while(w.nextNode())if(w.currentNode.textContent.includes('It meets the physical boundary orthogonally')){node=w.currentNode;break;}
      const range=document.createRange();range.setStart(node,node.textContent.indexOf('It meets the physical boundary orthogonally'));range.setEndAfter(ending.lastChild);range.deleteContents();
      add(ending,'beforeend',end+' <span class="qed">□</span>');
    }
    if(section==='preliminaries'){
      const card=document.getElementById('def-almost-proper');
      const body=card.querySelector('.statement-body');
      const heading=body.querySelector('.note-def-title');
      if(!body.textContent.includes('inverse images of compact sets are compact')) throw Error('Missing historical embedding definition');
      body.replaceChildren(heading);
      add(body,'beforeend',' '+embedding);
      add(card,'afterend',' '+boundaryNotes+' '+boundaryFigure+' '+indexSetup+' <section id="def-morse-index" class="note-def"><div class="statement-body"><b class="note-def-title">Definition 2.17 (Morse index).</b> '+definition+'</div></section> '+indexNotes+
        ' <section id="support-index" class="note-def"><div class="statement-body"><b class="note-def-title">Definition 2.18 (Support index).</b> '+supportDefinition+'</div></section>');
    }
    if(section==='localization'){
      const detection=document.getElementById('prop-compact-detection');
      add(detection,'beforebegin','<h3>7.2.1. Compact realization for prescribed endpoint fillings.</h3> <span id="app-realization"></span> '+setup+' '+formerTheorem+' <p>We now apply this realization along the local metric deformation.</p> ');
      add(document.querySelector('#lem-local-compactness .statement-body'),'beforeend',' '+claim);
      add(find('For each relatively compact open'),'beforebegin',proof+' ');
    }
  },{section,theorem,definition,indexSetup,indexNotes,supportDefinition,embedding,boundaryNotes,boundaryFigure,proof,claim,setup,end,formerTheorem,katexWidth:render('$W_{\\mathrm{good}}(U;h_j)$')});
}
module.exports={projectIndexRevision};
