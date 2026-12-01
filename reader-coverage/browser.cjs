const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {pathToFileURL} = require('node:url');
const puppeteer = require(process.env.PUPPETEER_MODULE || 'puppeteer-core');
const baseline = process.argv.includes('--baseline');
const url = pathToFileURL(path.resolve(baseline?'reader-coverage/baseline/index.html':'mdx/dist/index.html')).href;
async function chapter(page,id) {
  await page.evaluate(id=>{location.hash='/s/'+id},id);
  await page.waitForSelector('article[data-section="'+id+'"]');
}
async function snapshot(page) {
  return page.$eval('article .note-body', root=>{
    const copy=root.cloneNode(true);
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
  const eq=await page.$('#eq-fixed-class-width a.formula-link:has(.tag)');
  await reveal(eq);
  const original=await state(page);
  await eq.focus(); await page.keyboard.press('Enter');
  await page.waitForSelector('.reading-card[data-kind="Equation"]');
  await page.screenshot({path:'reader-coverage/baseline/width-card.png'});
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
  await backToWidth.focus(); await page.keyboard.press('Enter');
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
  await phone.screenshot({path:'reader-coverage/baseline/mobile-pair.png'});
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
  const browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,pipe:true,args:['--disable-background-networking','--no-first-run']});
  try {
    const page=await browser.newPage();
    const failures=[], requests=[];
    page.on('pageerror',e=>failures.push(e.message));
    page.on('request',r=>{if(/^https?:/.test(r.url())) requests.push(r.url())});
    await page.setOfflineMode(true);
    await page.goto(url);
    const sections=await page.$$eval('select option',es=>es.map(e=>e.value));
    assert.equal(sections.length,10);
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
      for(const section of sections) {
        await chapter(originalPage,section);
        Object.assign(old[section],await snapshot(originalPage));
      }
      await originalPage.close();
      const targetIds=Object.fromEntries(sections.map(s=>[s,new Set(chapters[s].ids)]));
      for(const section of sections) {
        const before=old[section], after=chapters[section];

        for(const key of ['text','numbers','math']) assert.ok(JSON.stringify(before[key])===JSON.stringify(after[key]),section+' changed '+key);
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
      console.log('All ten sections preserve text, TeX, numbers, links and anchors.');
    }
    if(!baseline) {
      await interactions(page,browser,sections);
      const reached=await checkCardGraph(page,chapters);
      fs.writeFileSync('reader-coverage/baseline/reached.json',JSON.stringify(reached));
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
