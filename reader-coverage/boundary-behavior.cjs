
const assert = require('node:assert/strict');

async function checkBoundaryBehavior(page,url) {
  const figure='fig-boundary-behavior';
  const points=['true-hypersurface-boundary-point','statements-def-almost-proper-false-boundary-point'];
  const angles=['free-boundary-orthogonality','interior-wall-tangency'];
  const surface='statements-def-almost-proper-the-embedded-hypersurface-whose-interior-may-have';
  const wall='notes-introduction-physical-boundary';
  await page.goto(url+'#/s/preliminaries/'+figure);
  await page.waitForSelector('#'+figure+' svg');
  const diagrams=await page.$$('#'+figure+' svg');
  assert.equal(diagrams.length,2);
  for(const [index,svg] of diagrams.entries()) {
    const target=id=>'a[data-object="'+id+'"]';
    const curve=await svg.$(target(surface)+' .diagram-hit');
    const relation=await svg.$(target(angles[index]));
    assert.ok(await svg.$(target(wall)+' .diagram-hit'));
    assert.ok(await svg.$(target(points[index])+' use'));
    const samples=await curve.evaluate(p=>[0,.01,.25,.49,.5,.51,.75,1].map(t=>{
      const pt=p.getPointAtLength(t*p.getTotalLength());return {x:pt.x,y:pt.y};
    }));
    if(index===0) {
      assert.ok(Math.hypot(samples[0].x,samples[0].y)<.002);
      assert.ok(Math.abs(samples[1].x)<.01*samples[1].y,'True edge has vertical tangent');
    } else {
      assert.ok(Math.hypot(samples[4].x,samples[4].y)<.002,'False edge touches at its midpoint');
      for(const i of [0,1,2,3,5,6,7])assert.ok(samples[i].y>0);
      assert.ok(samples[3].x<0 && samples[5].x>0);
      assert.ok(Math.abs(samples[3].y-samples[5].y)<.002,'Both sides share a tangent');
    }
    await relation.evaluate(a=>a.focus());await page.keyboard.press('Enter');
    await page.waitForSelector('.reading-card[data-depth="0"]');
    assert.equal(await relation.evaluate(a=>a.getAttribute('aria-expanded')),'true');
    await page.keyboard.press('Escape');await page.waitForSelector('.reading-card',{hidden:true});
  }
  const oldSize=page.viewport();
  await page.setViewport({width:390,height:844});
  const stacked=await page.$$eval('#'+figure+' svg',ss=>ss[0].getBoundingClientRect().bottom<=ss[1].getBoundingClientRect().top);
  assert.ok(stacked,'Boundary panels stack on narrow screens');
  await page.setViewport(oldSize);
}
module.exports={checkBoundaryBehavior};
