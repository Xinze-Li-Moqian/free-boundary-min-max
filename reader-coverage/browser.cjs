const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {pathToFileURL} = require('node:url');
const puppeteer = require(process.env.PUPPETEER_MODULE || 'puppeteer-core');
const { projectBoundaryFieldRevision, checkBoundaryFieldFigure } = require('./boundary-field.cjs');
const {projectLocalizationFigure, checkLocalizationFigure} = require('./localization-figure.cjs');
const {projectNumbers,projectOrder,checkLegacyRoutes} = require('./chapter-migration.cjs');
const {projectIndexRevision}=require('./index-migration.cjs');
const {projectRealizationClaims,checkClaimDisclosures}=require('./realization-claims.cjs');
const {checkBoundaryBehavior}=require('./boundary-behavior.cjs');
const baseline = process.argv.includes('--baseline');
const outputDir=path.resolve('reader-coverage/current');
const url = pathToFileURL(path.resolve(baseline?'reader-coverage/baseline/index.html':'mdx/dist/index.html')).href;
async function chapter(page,id) {
  await page.evaluate(id=>{location.hash='/s/'+id},id);
  await page.waitForSelector('article[data-section="'+id+'"]');
}
async function snapshot(page) {
  return page.$eval('article .note-body', root=>{
    const copy=root.cloneNode(true);
    // Adjacent disclosures have separate paragraphs even when JSX emits no whitespace.
    copy.querySelectorAll('summary[data-reading-control]').forEach(n=>n.replaceWith(' '));
    copy.querySelectorAll('[data-reading-control],annotation,.katex-mathml').forEach(n=>n.remove());
    const proseLinks=[];
    for(const node of root.querySelectorAll('a[href],[data-split-reference]')) {
      if(node.parentElement.closest('[data-split-reference]') || node.closest('.katex')) continue;
      const anchor=node.matches('a')?node:node.querySelector('a:not(.formula-link)');
      if(!anchor) continue;
      const words=node.cloneNode(true);
      words.querySelectorAll('.katex').forEach(el=>el.remove());
      if(!words.textContent.trim() && node.querySelector('.katex')) continue;
      const label=node.cloneNode(true);
      label.querySelectorAll('.katex-mathml').forEach(el=>el.remove());
      proseLinks.push([label.textContent,anchor.getAttribute('href')]);
    }
    return {
      proseLinks,
      operands:Array.from(root.querySelectorAll('.katex'),e=>Array.from(e.querySelectorAll('a[data-object]'),a=>a.dataset.object)),
      text:copy.textContent.replace(/\s+/g,' ').trim(),
      math:Array.from(root.querySelectorAll('annotation'),n=>n.textContent),
      numbers:Array.from(root.querySelectorAll('.tag,.note-def-title'),n=>n.textContent),
      links:Array.from(root.querySelectorAll('a[href]'),a=>{
        const visible=a.cloneNode(true);
        visible.querySelectorAll('.katex-mathml').forEach(e=>e.remove());
        return [visible.textContent,a.getAttribute('href')];
      }),
      ids:Array.from(root.querySelectorAll('[id]'),e=>e.id),
    };
  });
}
async function projectNoEscapeNotation(page) {
  const macros = require('../mdx/math-macros.json');
  const katex = require('katex');
  const formulas = await page.$$eval('article .note-body .katex', nodes=>nodes.map(n=>({
    source:n.querySelector('annotation').textContent, display:!!n.closest('.katex-display'),
  })));
  const changes = formulas.map(({source,display})=>{
    if (source===String.raw`\omega=W_{\mathrm{good}}(U)`) return {remove:true};
    const expanded=source.replace(/^P_U=(?=\\Per\(U\)=)/,'')
      .replace(/P_U\b/g,String.raw`\Per(U)`).replace(/\\omega\b/g,String.raw`W_{\mathrm{good}}(U)`);
    if (expanded===source) return null;
    return {html:katex.renderToString(expanded,{macros,displayMode:display})};
  });
  await page.evaluate(changes=>{
    const math=[...document.querySelectorAll('article .note-body .katex')];
    const setup=math.find(el=>el.querySelector('annotation').textContent.startsWith('P_U='));
    const lead=setup.previousSibling;
    if (!lead.textContent.endsWith(' and write ')) throw Error('Unexpected Section 6 convention');
    lead.textContent=lead.textContent.replace(/ and write $/,'. Its relative perimeter satisfies ');
    for (const [i,change] of changes.entries()) {
      if (!change) continue;
      const old=math[i].closest('.katex-display')??math[i];
      if (change.remove) {
        if (old.previousSibling.textContent!==' and ') throw Error('Missing conjunction before the width alias');
        old.previousSibling.remove();
        old.remove();
      } else {
        const t=document.createElement('template');
        t.innerHTML=change.html;
        old.replaceWith(t.content);
      }
    }
  },changes);
}

async function checkOriginalOperands(page, original) {
  await page.evaluate(async original=>{
    const formulas=document.querySelectorAll('article .note-body .katex');
    for(let i=0;i<original.length;i++) {
      if(!original[i].length) continue;
      const a=formulas[i].closest('a[data-object]');
      const expected=original[i].filter(id=>id!==a?.dataset.object);
      if(!expected.length) continue;
      for(let d=a.closest('details');d;d=d.parentElement.closest('details')) d.open=true;
      a.scrollIntoView({block:'center',behavior:'instant'});
      a.click();
      await new Promise(resolve=>queueMicrotask(resolve));
      const panel=document.getElementById(a.getAttribute('aria-controls'));
      for(const id of expected) if(!panel?.querySelector('a[data-object="'+id+'"]'))
        throw Error('Lost operand '+id+' in '+a.dataset.object+' at '+location.hash+' formula '+i);
    }
  },original);
}
async function interactions(page,browser,sections) {
  async function reveal(anchor) {
    await anchor.evaluate(e=>{
      for(let p=e.closest('details');p;p=p.parentElement.closest('details'))p.open=true;
      e.scrollIntoView({block:'center'});
    });
    await page.evaluate(()=>new Promise(requestAnimationFrame));
  }
  const state=p=>p.evaluate(()=>[location.hash,scrollY]);
  for(const section of sections) {
    await chapter(page,section);
    const target=await page.$('article a[data-object]:has(.katex)');
    assert.ok(target,section);
    await reveal(target);
    const original=await state(page);
    await target.hover();
    await page.waitForSelector('.reading-card');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.reading-card',{hidden:true});
    assert.deepEqual(await state(page),original);
  }
  await chapter(page,'abstract');
  // Theorem 1.1 defines the pair; Lemma 2.28 uses an alias with a TeX space.
  for (const [section, source] of [['preliminaries','lem-good-set-existence'],['introduction','thm-main']]) {
    await chapter(page,section);
    const pair=await page.$('#'+source+' a[data-object="statements-thm-main-ambient-riemannian-manifold"]');
    await reveal(pair);
    await pair.hover();
    const content=await page.waitForSelector('.reading-card[data-depth="0"] .reading-content');
    assert.equal((await content.$$('.katex')).length,1,'One formula in the ambient pair card');
    for (const to of ['notes-abstract-ambient-manifold','riemannian-metric']) {
      const operand=await content.$('.katex a[data-object="'+to+'"]');
      assert.ok(operand,to);
      await operand.focus(); await page.keyboard.press('Enter');
      await page.waitForSelector('.reading-card[data-depth="1"]');
      await page.keyboard.press('Escape'); await page.waitForSelector('.reading-card[data-depth="1"]',{hidden:true});
    }
    await page.keyboard.press('Escape'); await page.waitForSelector('.reading-card',{hidden:true});
  }
  await chapter(page,'abstract');
  const wall='notes-abstract-wall-contact';
  const wallLink=await page.$('article a[data-object="'+wall+'"]');
  await reveal(wallLink);
  const wallOrigin=await state(page);
  const positions=await wallLink.evaluate(a=>{
    const r=a.getBoundingClientRect();
    return [0.08,0.45,0.9].map(f=>[r.left+f*r.width,r.top+r.height/2]);
  });
  for(const [x,y] of positions) {
    await page.mouse.move(0,0);
    await page.mouse.move(x,y);
    await page.waitForFunction(a=>a.getAttribute('aria-expanded')==='true',{},wallLink);
    assert.equal(await page.$eval('.reading-card',n=>n.getAttribute('aria-label')),'Wall contact');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.reading-card',{hidden:true});
  }
  await page.mouse.move(0,0);
  await wallLink.hover();
  const face=await page.waitForSelector('.reading-card[data-depth="0"] .katex a[data-object="good-set-wall-face"]',{visible:true});
  await face.hover();
  const closure=await page.waitForSelector('.reading-card[data-depth="1"] .katex a[data-object="notes-abstract-closure-of-the-good-set"]',{visible:true});
  await closure.hover();
  const set=await page.waitForSelector('.reading-card[data-depth="2"] .katex a[data-object="def-good-set"]',{visible:true});
  await set.hover();
  await page.waitForSelector('.reading-card[data-depth="3"]',{visible:true});
  for(let depth=3;depth>=0;depth--) {
    await page.keyboard.press('Escape');
    await page.waitForSelector('.reading-card[data-depth="'+depth+'"]',{hidden:true});
  }
  assert.deepEqual(await state(page),wallOrigin);
  await chapter(page,'localization');
  for(const [id,child,phrase] of [
    ['compact-background-model','localization-background-metric','fixed background metric'],
    ['deformed-metric-b-s','deformation-factor-s','base'],
    ['smooth-convergence-of-metrics','riemannian-metric','all their derivatives']
  ]) {
    const entry=await page.$('article a[data-object="'+id+'"]');
    await reveal(entry);
    const origin=await state(page);
    await entry.focus(); await page.keyboard.press('Enter');
    const panel=await page.waitForSelector('.reading-card[data-depth="0"]');
    assert.ok((await panel.evaluate(el=>el.textContent)).includes(phrase),id);
    const operand=await panel.$('a[data-object="'+child+'"]');
    await operand.focus(); await page.keyboard.press('Enter');
    await page.waitForSelector('.reading-card[data-depth="1"]');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.reading-card[data-depth="1"]',{hidden:true});
    await page.keyboard.press('Escape');
    await page.waitForSelector('.reading-card',{hidden:true});
    assert.deepEqual(await state(page),origin);
  }
  const goodWidth='def-good-sweepout';
  const definitionHash='#/s/preliminaries/'+goodWidth;
  async function checkGoodWidth(panel) {
    assert.equal(await panel.evaluate(p=>p.dataset.kind),'Definition');
    assert.equal(await panel.$eval('.reading-toolbar a',a=>a.hash),definitionHash);
    assert.match(await panel.evaluate(p=>p.textContent),/Definition 2\.23 \(Good sweepout\)/);
    assert.match(await panel.evaluate(p=>p.textContent),/infimum of the heights of all good sweepouts/);
    assert.ok(await panel.$('a[data-object="def-sweepout"]'));
  }
  const background=await page.$('article a[data-object="contexts-metric-deformation-background-good-width"]');
  await reveal(background);
  await background.click();
  const fromMetric=await page.waitForSelector('.reading-card a[data-object="'+goodWidth+'"]');
  await fromMetric.focus(); await page.keyboard.press('Enter');
  await checkGoodWidth(await page.waitForSelector('.reading-card[data-depth="1"]'));
  await page.keyboard.press('Escape'); await page.waitForSelector('.reading-card[data-depth="1"]',{hidden:true});
  await page.keyboard.press('Escape'); await page.waitForSelector('.reading-card',{hidden:true});
  await chapter(page,'localization');
  const word=await page.$('article #notes-no-escape-to-infinity-good-width-of-the-fixed-set[data-object="'+goodWidth+'"]');
  assert.ok(word,'The old width address opens the canonical definition');
  await reveal(word); await word.hover();
  await checkGoodWidth(await page.waitForSelector('.reading-card[data-depth="0"]'));
  await page.keyboard.press('Escape'); await page.waitForSelector('.reading-card',{hidden:true});
  const chain=await page.$('#eq-width-chain a.formula-link');
  await reveal(chain); await chain.click();
  const chainCard=await page.waitForSelector('.reading-card[data-depth="0"]');
  for(const id of [goodWidth,'notes-no-escape-to-infinity-interior-face-mass']) {
    const term=await chainCard.$('.katex a[data-object="'+id+'"]');
    assert.ok(term,'Missing operand of (7.1): '+id);
    await term.click();
    await page.waitForSelector('.reading-card[data-depth="1"]');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.reading-card[data-depth="1"]',{hidden:true});
  }
  await page.keyboard.press('Escape');
  await page.waitForSelector('.reading-card',{hidden:true});
  await chapter(page,'localization');
  const eq=await page.$('#eq-fixed-class-width a.formula-link:has(.tag)');
  await reveal(eq);
  const original=await state(page);
  await eq.focus(); await page.keyboard.press('Enter');
  await page.waitForSelector('.reading-card[data-kind="Equation"]');
  await page.screenshot({path:path.join(outputDir,'width-card.png')});
  const panel='.reading-card[data-depth="0"]';
  for(const id of ['contexts-metric-deformation-fixed-class-of-filling-paths','competing-path-filling','def-relative-perimeter']) {
    const child=await page.$(panel+' a[data-object="'+id+'"]'); assert.ok(child,id);
    await child.focus(); await page.keyboard.press('Enter');
    await page.waitForSelector('.reading-card[data-depth="1"]');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.reading-card[data-depth="1"]',{hidden:true});
  }
  const filling=await page.$(panel+' a[data-object="competing-path-filling"]');
  await filling.focus(); await page.keyboard.press('Enter');
  const backToWidth=await page.waitForSelector('.reading-card[data-depth="1"] a[data-object="eq-fixed-class-width"]');
  // Let the newly opened child finish its initial keyboard focus handoff.
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await backToWidth.focus();
  assert.ok(await backToWidth.evaluate(a=>a===document.activeElement));
  await page.keyboard.press('Enter');
  await page.waitForSelector('.reading-card[data-depth="1"]',{hidden:true});
  assert.equal(await page.$$eval('.reading-card',cards=>cards.length),1);
  await page.keyboard.press('Escape'); await page.waitForSelector('.reading-card',{hidden:true});
  assert.deepEqual(await state(page),original);
  await chapter(page,'nested-sweepouts');
  const lemma=await page.$('article a[data-object="lem-preliminary-modification"]');
  await reveal(lemma);
  await lemma.click();
  const proof=await page.waitForSelector('.reading-card details[data-part="proof"] summary');
  await proof.click();
  const folded=await page.waitForSelector('.reading-card details[data-part="proof"] a.formula-link.display');
  await folded.focus(); await page.keyboard.press('Enter');
  const inChapter=await page.waitForSelector('.reading-card[data-depth="1"] .reading-toolbar a');
  const source=await inChapter.evaluate(a=>a.hash);
  assert.ok(await page.evaluate(h=>document.getElementById(h.split('/').at(-1))?.closest('details:not([open])')!=null,source));
  await inChapter.focus(); await page.keyboard.press('Enter');
  await page.waitForFunction(h=>location.hash===h,{},source);
  await page.waitForFunction(h=>{
    const el=document.getElementById(h.split('/').at(-1));
    return el && !el.closest('details:not([open])');
  },{},source);
  const phone=await browser.newPage();
  await phone.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await phone.setOfflineMode(true);
  await phone.goto(url+'#/s/localization');
  const pair=await phone.waitForSelector('article a[data-object="compact-background-model"]');
  await pair.evaluate(e=>e.scrollIntoView({block:'center'}));
  const beforeTouch=await state(phone);
  await pair.tap();
  const space=await phone.waitForSelector('.reading-card a[data-object="localization-space"]');
  await space.tap(); await phone.waitForSelector('.reading-card[data-depth="1"]');
  await phone.screenshot({path:path.join(outputDir,'mobile-pair.png')});
  const controls=await phone.$$eval('.reading-card[data-depth="1"] .reading-toolbar > *',els=>els.map(el=>{
    const box=el.getBoundingClientRect();
    return {name:el.getAttribute('aria-label'),iconOnly:!el.textContent.trim() && !!el.querySelector('svg[aria-hidden="true"]'),
      touchTarget:box.width>=44 && box.height>=44};
  }));
  assert.deepEqual(controls.map(c=>c.name),['Back to previous reference','Show passage in chapter','Close reference']);
  assert.ok(controls.every(c=>c.iconOnly && c.touchTarget));
  const rect=await phone.$eval('.reading-card[data-depth="1"]',e=>{const b=e.getBoundingClientRect();return [b.left,b.right,b.bottom,innerWidth,innerHeight]});
  assert.ok(rect[0]>=0&&rect[1]<=rect[3]+1&&rect[2]<=rect[4]+1);
  await phone.tap('.reading-card[data-depth="1"] [aria-label="Back to previous reference"]');
  await phone.tap('.reading-close');
  await phone.waitForSelector('.reading-card',{hidden:true});
  assert.deepEqual(await state(phone),beforeTouch);
  await phone.close();
  console.log('Mouse previews in every section, keyboard operands/back, folded source navigation and touch nesting passed.');
}
async function checkCardGraph(page, chapters) {
  const chapterIds = Object.fromEntries(Object.entries(chapters).map(([section,chapter])=>[section,chapter.ids]));
  const allRootIds=new Set();
  for(const section of Object.keys(chapters)) {
    await chapter(page,section);
    for(const id of await page.$$eval('article a[data-object]',nodes=>nodes.map(a=>a.dataset.object))) allRootIds.add(id);
  }
  let visited=[];
  let edges=0;
  for(const section of Object.keys(chapters)) {
    await chapter(page,section);
    const result=await page.evaluate(async ({visited,rootIds,chapterIds})=>{
      const seen=new Set(visited), direct=new Set(rootIds);
      let edgeCount=0;
      const settle=()=>new Promise(resolve=>queueMicrotask(resolve));
      const article=document.querySelector('article .note-body');
      if(article.textContent.includes('ⓘ')) throw Error('Unexpected auxiliary formula control');
      for(const formula of article.querySelectorAll('.katex')) {
        if (!formula.closest('a[data-object]') || formula.querySelector('a[data-object]'))
          throw Error('Missing formula entry: '+formula.querySelector('annotation')?.textContent);
      }
      async function read(a,depth) {
        const id=a.dataset.object;
        if(seen.has(id)) return;
        seen.add(id);
        for(let p=a.closest('details');p;p=p.parentElement.closest('details')) p.open=true;
        if(!depth) a.scrollIntoView({block:'center',behavior:'instant'});
        a.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,button:0}));
        await settle();
        const panel=document.getElementById(a.getAttribute('aria-controls'));
        if(!panel) throw Error('Card did not open: '+id);
        for(const summary of panel.querySelectorAll('details:not([open]) > summary')) summary.click();
        await new Promise(requestAnimationFrame);
        const children=Array.from(panel.querySelectorAll('a[data-object]'));
        if(panel.querySelector('.katex-error,a a')) throw Error('Invalid card markup: '+id);
        for(const link of [panel.querySelector('.reading-toolbar a'),...children]) {
          const href=link.getAttribute('href');
          const [s,place]=href.slice('#/s/'.length).split('/');
          if(!chapterIds[s]?.includes(place)) throw Error(id+' points to '+href);
        }
        edgeCount+=children.length;
        for(const child of children) if(!direct.has(child.dataset.object)) await read(child,depth+1);
      }
      for(const a of article.querySelectorAll('a[data-object]')) await read(a,0);
      return {visited:[...seen],edges:edgeCount};
    },{visited,rootIds:[...allRootIds],chapterIds});
    visited=result.visited;
    edges+=result.edges;
  }
  console.log(visited.length+' distinct card destinations opened offline; '+edges+' links in card copies checked.');
  return visited;
}

async function run() {
  if (!baseline) fs.mkdirSync(outputDir,{recursive:true});
  const browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,pipe:true,args:['--disable-background-networking','--no-first-run']});
  try {
    const page=await browser.newPage();
    const failures=[], requests=[];
    page.on('pageerror',e=>failures.push(e.message));
    page.on('request',r=>{if(/^https?:/.test(r.url())) requests.push(r.url())});
    await page.setOfflineMode(true);
    await page.goto(url);
    const sections=await page.$$eval('select option',es=>es.map(e=>e.value));
    assert.equal(sections.length,baseline ? 10 : 9);
    const chapters={};
    for(const section of sections) {
      await chapter(page,section);
      chapters[section]=await snapshot(page);
      assert.equal(await page.$$eval('article .katex-error,article a a',els=>els.length),0,section+' invalid math or nested anchors');
    }
    if (!baseline) {
      const old=JSON.parse(fs.readFileSync('reader-coverage/baseline/chapters.json'));
      // Reproject the visible labels of the frozen original, including links
      // containing KaTeX's separate assistive and visual representations.
      const originalPage=await browser.newPage();
      await originalPage.setOfflineMode(true);
      await originalPage.goto(pathToFileURL(path.resolve('reader-coverage/baseline/index.html')).href);
      await chapter(originalPage,'appendix');
      await projectNumbers(originalPage,'appendix');
      await chapter(page,'localization');
      await projectRealizationClaims(originalPage,page);
      const realized=await originalPage.$eval('#thm-prescribed-realization',n=>n.outerHTML);
      let sliceChapter;
      for(const section of Object.keys(old)) {
        await chapter(originalPage,section);
        await projectBoundaryFieldRevision(originalPage,section);
        if(section==='no-escape-to-infinity') await projectNoEscapeNotation(originalPage);
        // The reader groups Def. 2.22's two supplementary notes at the end.
        // Move only the nested-sweepout clause of the frozen original to its
        // expected reading position before comparing text, TeX, and links.
        if (section==='preliminaries') await originalPage.$eval('#def-nested-sweepout', card=>{
          const term=[...card.querySelectorAll('em')].find(e=>e.textContent==='nested sweepout');
          const paragraph=term.closest('p'), lead=term.previousSibling;
          if(!paragraph.textContent.startsWith('The reduced interior boundary') || !lead.textContent.endsWith(' A '))
            throw Error('Unexpected original wording of Definition 2.22');
          const clause=new Range();
          clause.setStart(lead,lead.length-2);
          clause.setEnd(paragraph,paragraph.childNodes.length);
          const moved=document.createElement('p');
          moved.append(clause.extractContents());
          paragraph.before(moved,' ');
        });
        // Project the revised passages of Prop. 7.1 onto the frozen
        // original. All other wording and formula comparisons remain exact.
        if (section==='localization') {
          await projectLocalizationFigure(originalPage);
          const katex=require('katex');
          const sequence=katex.renderToString(String.raw`S_j=\{\Omega_t^j\}_{t\in[0,1]},\qquad j=1,2,\ldots,`,{displayMode:true});
          const height=katex.renderToString('F(S_j)');
          const conclusion=String.raw`For any subsequence $S_{j_k}$, choose times $t_k\in[0,1]$ and let $V_k=|\Gamma^{j_k}_{t_k}|$ be the corresponding slice varifolds. If their total masses satisfy $\|V_k\|(M)\to W_{\mathrm{good}}(U)$ and $V_k\rightharpoonup V$ locally as varifolds, then $V$ is stationary with free boundary.`.replace(/\$([^$]+)\$/g,(_,tex)=>katex.renderToString(tex));
          await originalPage.$eval('#prop-pt-minimizing .statement-body',(body,{sequence,height,conclusion})=>{
            const walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT);
            let node;
            while ((node=walker.nextNode()) && !node.textContent.includes(' whose heights tend to')) {}
            if (!node?.textContent.startsWith(' whose heights tend to'))
              throw Error('Unexpected original statement of Proposition 7.1');
            const fragment=document.createElement('template');
            fragment.innerHTML=' '+sequence+' whose heights '+height;
            node.before(fragment.content);
            node.textContent=node.textContent.slice(' whose heights'.length);
            const end=node.parentElement.lastChild;
            if(end.textContent!=='. Every local varifold limit of slices from this sequence whose total masses tend to this width is stationary with free boundary.')
              throw Error('Unexpected original conclusion of Proposition 7.1');
            fragment.innerHTML='. '+conclusion;
            end.replaceWith(fragment.content);
          },{sequence,height,conclusion});
          const proofEdits=[
            ['Use local weak varifold convergence in the first coordinate and the usual topology in the second.',String.raw`Here $V$ is a varifold and $m$ is a real number recording mass. We write $(V_k,m_k)\to(V,m)$ precisely when the varifolds converge locally weakly, $V_k\rightharpoonup V$, and the recorded masses converge as real numbers, $|m_k-m|\to0$.`],
            ['The auxiliary coordinate records total mass even when mass escapes in the local limit.','If mass escapes to infinity, the limit of the recorded masses can exceed the total mass of the limit varifold.'],
          ].map(([before,after])=>[before,after.replace(/\$([^$]+)\$/g,(_,tex)=>katex.renderToString(tex))]);
          await originalPage.$eval('#proof-prop-pt-minimizing',(body,edits)=>{
            for(const [before,after] of edits) {
              const walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT);
              const matches=[];
              while(walker.nextNode()) if(walker.currentNode.textContent.includes(before)) matches.push(walker.currentNode);
              if(matches.length!==1) throw Error('Unexpected original proof passage: '+before);
              const node=matches[0];
              const rest=node.splitText(node.textContent.indexOf(before));
              rest.splitText(before.length);
              const fragment=document.createElement('template');
              fragment.innerHTML=after;
              rest.replaceWith(fragment.content);
            }
          },proofEdits);

          // Replace only the former prose construction, checking its original math before removal.
          const renderInline=text=>text.replace(/\$([^$]+)\$/g,(_,tex)=>katex.renderToString(tex));
          const metricPassage=renderInline(String.raw`Choose a countable family $\{\varphi_i\}_{i\ge1}$ dense in the unit ball of $C_0(\mathrm{Gr}_n(M))$ in the supremum norm. On $\mathcal K$ define`)+' '+
            katex.renderToString(String.raw`d\bigl((V,m),(V',m')\bigr)
=
|m-m'|
+
\sum_{i=1}^{\infty}2^{-i}
\min\bigl\{1,\lvert(V-V')(\varphi_i)\rvert\bigr\}.`,{displayMode:true})+' '+renderInline(String.raw`Since the varifold masses are bounded by $C$, convergence in $d$ is equivalent to local weak convergence of the varifolds together with ordinary real convergence of the recorded masses.`);
          await originalPage.$eval('#proof-prop-pt-minimizing',(proof,html)=>{
            const p=[...proof.querySelectorAll('p')].find(p=>p.textContent.includes('For a metric '));
            const nodes=[...p.childNodes];
            const first=nodes.find(n=>n.nodeType===Node.TEXT_NODE && n.textContent.includes('For a metric '));
            const last=nodes.find(n=>n.nodeType===Node.TEXT_NODE && n.textContent.includes('. Bounded-mass weak compactness'));
            const range=document.createRange();
            range.setStart(first,first.textContent.indexOf('For a metric '));
            range.setEnd(last,last.textContent.indexOf('. Bounded-mass weak compactness')+1);
            const original=[...range.cloneContents().querySelectorAll('annotation')].map(el=>el.textContent);
            const expected=String.raw`d;\mathcal K;|m-m^\prime|;C;2^{-i}\min(1,|(V-V^\prime)(f_i)|);C_0(\mathrm{Gr}_n(M))`.split(';');
            if(JSON.stringify(original)!==JSON.stringify(expected)) throw Error('Unexpected original metric construction');
            const t=document.createElement('template');
            t.innerHTML=html;
            range.deleteContents();
            range.insertNode(t.content);
          },metricPassage);
          // The tightening construction now names the varifold and mass explicitly.
          // Compare that passage with the manuscript, preserving the surrounding baseline.
          const manuscript=fs.readFileSync('tex/6-tightening-process.tex','utf8');
          const tightening=manuscript.match(/\bis closed\.\n\nFor each \$\(V,m\)[\s\S]*?(?=\n\\end\{proof\})/);
          assert.ok(tightening,'Missing tightening construction in the manuscript');
          const macros=require('../mdx/math-macros.json');
          const html=tightening[0].replace(/\\emph\{([^{}]*)\}/g,'<em>$1</em>').replace(/\\hyperref\[[^\]]+\]\{([^{}]+)\}/g,'$1').replace(/\\\[([\s\S]*?)\\\]|\$([^$]+)\$/g,(_,display,inline)=>
            katex.renderToString((display??inline).trim(),{macros,displayMode:display!==undefined}));
          await originalPage.$eval('#proof-prop-pt-minimizing',(proof,html)=>{
            const nodes=document.createTreeWalker(proof,NodeFilter.SHOW_TEXT);
            const ending='The original and deformed slices therefore have the same local limits.';
            let first,last;
            while(nodes.nextNode()){
              const node=nodes.currentNode;
              if(node.textContent.includes('is closed. Write ')) first=node;
              if(first && node.textContent.includes(ending)){last=node;break;}
            }
            if(!first || !last) throw Error('Missing original tightening construction');
            const range=document.createRange();
            range.setStart(first,first.textContent.indexOf('is closed. Write '));
            range.setEnd(last,last.textContent.indexOf(ending)+ending.length);
            const template=document.createElement('template');
            template.innerHTML=html;
            range.deleteContents();
            range.insertNode(template.content);
          },html);
        }
        await projectNumbers(originalPage,section);
        await projectIndexRevision(originalPage,section,realized);
        if(section==='no-escape-to-infinity') sliceChapter=await originalPage.$eval('article .note-body',n=>n.innerHTML);
        if(section==='localization') Object.assign(old,await projectOrder(originalPage,sliceChapter,snapshot));
        else Object.assign(old[section],await snapshot(originalPage));
      }
      await originalPage.close();
      const targetIds=Object.fromEntries(sections.map(s=>[s,new Set(chapters[s].ids)]));
      for(const section of sections) {
        const before=old[section], after=chapters[section];

        for(const key of ['text','numbers','math']) {
          const a=JSON.stringify(before[key]), b=JSON.stringify(after[key]);
          if(a!==b){
            let i=0; while(a[i]===b[i]) i++;
            assert.fail(section+' changed '+key+' at '+i+'\\nExpected: '+a.slice(Math.max(0,i-60),i+120)+'\\nActual:   '+b.slice(Math.max(0,i-60),i+120));
          }
        }
        for(const id of before.ids.filter(id=>!/_r_/i.test(id))) assert.ok(targetIds[section].has(id),'lost '+id);
        assert.equal(targetIds[section].size,after.ids.length,'duplicate id in '+section);
        let index=0;
        for(const [label,href] of after.proseLinks) {
          if(label===before.proseLinks[index]?.[0] && href===before.proseLinks[index]?.[1]) index++;
        }
        assert.equal(index,before.proseLinks.length,'changed original prose links in '+section);
        await chapter(page,section);
        await checkOriginalOperands(page,before.operands);
        for(const [text,href] of after.links) {
          const match=href.match(/^#\/s\/([^/]+)\/(.+)$/);
          if(match && !targetIds[match[1]]?.has(match[2])) failures.push(section+' dangling '+href);
        }
      }
      await page.goto(url); // Reset disclosures opened during the occurrence audit.
      fs.writeFileSync('reader-coverage/browser-targets.json',JSON.stringify(chapters,(k,v)=>['math','numbers','text','proseLinks','operands'].includes(k)?undefined:v));
      assert.deepEqual([...new Set(failures)],[]);
      assert.deepEqual(requests,[]);
      console.log('All nine sections preserve text, TeX, numbers, links and anchors.');
    }
    if(!baseline) {
      await checkBoundaryBehavior(page,url);
      await checkClaimDisclosures(page,url);
      await checkLegacyRoutes(page,url);
      await checkBoundaryFieldFigure(page);
      await checkLocalizationFigure(page);
      await interactions(page,browser,sections);
      const reached=await checkCardGraph(page,chapters);
      fs.writeFileSync(path.join(outputDir,'reached.json'),JSON.stringify(reached));
      assert.deepEqual(failures,[]);
      assert.deepEqual(requests,[]);
    }
    if(baseline) {
      fs.writeFileSync('reader-coverage/baseline/chapters.json',JSON.stringify(chapters));
      await chapter(page,'localization');
      for(const id of ['compact-background-model','deformed-metric-b-s','smooth-convergence-of-metrics']) {
        const selector='article a[data-object="'+id+'"]';
        const a=await page.$(selector);
        assert.ok(a,id);
        await a.evaluate(e=>{for(let p=e.closest('details');p;p=p.parentElement.closest('details'))p.open=true;e.scrollIntoView({block:'center'})});
        await a.hover();
        await page.waitForSelector('.reading-card');
        console.log(id,await page.$eval('.reading-content',e=>e.innerText.replace(/\s+/g,' ').slice(0,150)));
        await page.keyboard.press('Escape');
        await page.waitForSelector('.reading-card',{hidden:true});
      }
    }
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
