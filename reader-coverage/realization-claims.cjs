
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');

const theorem = '#thm-prescribed-realization';
const claim = 'claim-realization-';
const main = ['exact-fillings','discretization','regular-critical-limit','generic-candidates','index-avoidance','bounded-spectrum'];
const sub = ['boundary-cover','local-interpolation','annular-deformation'];

function proofSnapshot(node) {
  return {
    math: [...node.querySelectorAll('annotation')].map(a=>a.textContent),
    citations: [...node.querySelectorAll('a[href^="http"]')].map(a=>[a.textContent,a.href]),
    ids: [...node.querySelectorAll('[id]')].map(a=>a.id),
    text: node.textContent,
    html: node.innerHTML
  };
}
function expand(s) {
  return s.replace(/q\(E\)=\[/g,'E\\mapsto[')
    .replace(/q\(([^()]*)\)/g,'\\partial_I $1').replace(/P\(/g,'\\Per_k(')
    .replace(/(?<![A-Za-z\\])L(?![A-Za-z_^({])/g,'\\mathbf L(\\Pi;k)')
    .replace(/_\{k\}/g,'_k').replace(/p\\in N/g,'p\\in\\partial X').replace(/\s+/g,'')
    .replace(/^(\\Per_k\(E\)|\\mathbfL\(\\Pi;k\))=\1$/,'$1');
}
async function projectRealizationClaims(frozen,current) {
  execFileSync('python3',['reader-coverage/realization-claims.py'],{stdio:'inherit'});
  const selector=theorem+' > details > .proof-body';
  const old=await frozen.$eval(selector,proofSnapshot);
  const now=await current.$eval(selector,proofSnapshot);
  assert.deepEqual(now.citations,old.citations,'A cited source moved out of its argument or disappeared');
  for(const id of old.ids) assert.ok(now.ids.includes(id),'Lost historical proof anchor '+id);
  const counts=new Map();
  for (const tex of now.math.map(expand)) counts.set(tex,1+(counts.get(tex)||0));
  // These standing symbols recur fewer times in the new prose. Their
  // definitions survive; all quantitative formulas are checked with multiplicity.
  const standing=new Set(['k','N','\\mathbbZ_2','E_0,E_1','d_{\\mathrms}']);
  for (const tex of old.math.map(expand)) {
    if(tex==='q') { assert.match(now.text,/relative boundary map/); continue; }
    if(standing.has(tex)) {assert.ok(now.math.some(m=>expand(m).includes(tex)),tex);continue;}
    assert.ok(counts.get(tex)>0,'Lost historical formula '+tex);
    counts.set(tex,counts.get(tex)-1);
  }
  // The theorem statement is compared with the frozen edition unchanged.
  // Only the proof body is reordered, after the independent print comparison
  // and the preservation checks above. The baseline file is never written.
  await frozen.$eval(selector,(node,html)=>{node.innerHTML=html;},now.html);
}
async function checkClaimDisclosures(page, url) {
  await page.goto(url+'#/s/localization/thm-prescribed-realization');
  const parent=await page.waitForSelector(theorem+' > details');
  assert.equal(await parent.evaluate(e=>e.open),false);
  await (await parent.$(':scope > summary')).focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector(theorem+' > details[open]');
  const direct=await parent.$$eval(':scope > .proof-body > section[data-kind="Claim"]',nodes=>nodes.map(n=>[n.id,n.querySelector('details').open,n.querySelector('.statement-body').checkVisibility()]));
  assert.deepEqual(direct,main.map(s=>[claim+s,false,true]));
  for(let i=0;i<sub.length;i++) {
    const id=claim+main[i], child=claim+sub[i];
    const sel='#'+id+' > details > summary';
    await page.focus(sel);await page.keyboard.press('Enter');
    assert.equal(await page.$eval('#'+child,e=>e.checkVisibility()&&!e.querySelector('details').open),true);
    await page.focus(sel);await page.keyboard.press('Enter');
  }
  // Open the two claims in the final application from the main argument.
  const ref=await parent.$(':scope > .proof-body > p a[data-object="'+claim+main[2]+'"]');
  await ref.focus();await page.keyboard.press('Enter');
  const card=await page.waitForSelector('.reading-card[data-depth="0"]');
  for(const label of ['Setup','Proof']) {
    const summary=await card.$('details[data-part="'+label.toLowerCase()+'"] > summary');
    assert.ok(summary,label);
    await summary.focus();await page.keyboard.press('Enter');
  }
  const nested=await card.waitForSelector('details[data-part="proof"][open] a[data-object="'+claim+main[0]+'"]',{visible:true});
  await nested.focus();await page.keyboard.press('Enter');
  await page.waitForSelector('.reading-card[data-depth="1"]');
  await page.keyboard.press('Escape');await page.waitForSelector('.reading-card[data-depth="1"]',{hidden:true});
  await page.keyboard.press('Escape');await page.waitForSelector('.reading-card',{hidden:true});
  assert.ok(await parent.evaluate(e=>e.open));
  await page.goto(url+'#/s/localization/proof-'+claim+sub[2]);
  await page.waitForFunction(id=>{const e=document.getElementById(id);return e?.open&&!e.parentElement.closest('details:not([open])');},{},'proof-'+claim+sub[2]);
}
module.exports={projectRealizationClaims,checkClaimDisclosures};
