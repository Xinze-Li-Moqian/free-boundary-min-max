const {paperFile} = require('./paths.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const katex = require('katex');
const labels = require('../../papers/free-boundary-min-max/mdx/src/figures/localization-labels.json');
const figure = 'fig-localization-after-pull-tight';
const escape = 'fig-localization-escape', outcome = 'fig-localization-outcome';
const slices = 'localization-escaping-slices', surface = 'localization-limit-surface';

// Add the new passage to the historical comparison using its print source.
// SVG letters are paths; the visible text of the panels is their sublabel.
async function projectLocalizationFigure(page) {
  const tex = fs.readFileSync(paperFile('tex/6-tightening-process.tex'), 'utf8');
  function html(text) {
    return text.replace(/\\protect\\subref\{([^}]+)\}/g, (_,id)=>labels['sub@'+id])
      .replace(/~\\ref\{([^}]+)\}/g, (_,id)=>' '+labels[id])
      .replace(/\$([^$]+)\$/g, (_,formula)=>katex.renderToString(formula));
  }
  const transition = tex.match(/^Tightening alone permits .+$/m)[0];
  const caption = tex.match(/\\caption\[Localization after pull-tight\]\{([^\n]+)\}\n\\label\{fig:localization-after-pull-tight\}/)[1];
  const a = labels['sub@panel:localization-escape'], b = labels['sub@panel:localization-outcome'];
  const fragment = '<p>'+html(transition)+'</p> <figure><div>'+a+'</div> <div>'+b+'</div><figcaption>Figure '+labels['fig:localization-after-pull-tight']+'. '+html(caption)+'</figcaption></figure> ';
  await page.$eval('#sec-compact-detection',(anchor,fragment)=>{
    const heading=anchor.previousElementSibling;
    if (!heading.textContent.includes('Localization by a change of metric')) throw Error('Missing §7.2 heading');
    heading.insertAdjacentHTML('beforebegin',fragment);
  },fragment);
}

async function checkLocalizationFigure(page) {
  await page.evaluate(()=>{location.hash='/s/tightening'});
  const plate=await page.waitForSelector('#'+figure+' figure');
  const marks=await plate.evaluate(el=>[...el.querySelectorAll('svg')].map(svg=>({
    box:svg.getAttribute('viewBox'),
    groups:Object.fromEntries([...svg.querySelectorAll('a[data-object]')].map(a=>[
      a.dataset.object,[...a.querySelectorAll('path:not(.diagram-hit)')].map(p=>p.getAttribute('d'))
    ]))
  })));
  assert.equal(marks.length,2);
  assert.equal(marks[0].box,marks[1].box);
  const shared=['def-good-set','notes-introduction-physical-boundary','good-set-interior-face','notes-abstract-ambient-manifold'];
  for(const [i,id] of [slices,surface].entries()) assert.deepEqual(Object.keys(marks[i].groups).sort(),[...shared,id].sort());
  for(const id of shared.slice(0,3)) assert.deepEqual(marks[0].groups[id],marks[1].groups[id]);

  // Measure the projected disks themselves, independently of the TeX coordinates.
  const geometry=await plate.evaluate((el,{slices,surface})=>{
    const [first,second]=el.querySelectorAll('svg');
    const group=(svg,id)=>svg.querySelector('a[data-object="'+id+'"]');
    const fills=(svg,id)=>[...group(svg,id).querySelectorAll('path:not([fill="none"],.diagram-hit)')];
    const disks=fills(first,slices).map(p=>{
      const {x,width,height}=p.getBBox();
      return {x,width,height,opacity:Number(getComputedStyle(p).fillOpacity)};
    });
    const rim=fills(second,surface)[0].getBBox();
    const walls=[...group(second,'notes-introduction-physical-boundary').querySelectorAll('path[fill="none"]')].slice(0,2);
    const contact=walls.map((wall,i)=>{
      const x=rim.x+rim.width/2, y=rim.y+(i===0?rim.height:0);
      const length=wall.getTotalLength();
      let nearest=Infinity;
      for(let k=0;k<=2000;k++){
        const p=wall.getPointAtLength(k*length/2000);
        nearest=Math.min(nearest,Math.hypot(p.x-x,p.y-y));
      }
      return nearest;
    });
    return {disks,contact};
  },{slices,surface});
  assert.equal(geometry.disks.length,4);
  geometry.disks.forEach((d,i)=>{
    assert.ok(Math.abs(d.width-geometry.disks[0].width)<.001 && Math.abs(d.height-geometry.disks[0].height)<.001);
    if(i) assert.ok(d.x>geometry.disks[i-1].x && d.opacity<geometry.disks[i-1].opacity);
  });
  assert.ok(geometry.contact.every(gap=>gap<.12),'Disk rim must touch both meridians of the wall');

  const link=id=>'a[data-object="'+id+'"]';
  const dialog=n=>'.reading-card[data-depth="'+n+'"]';
  const close=async n=>{await page.keyboard.press('Escape');await page.waitForSelector(dialog(n),{hidden:true})};
  await plate.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  const first=await plate.$('svg '+link(slices)+' use');
  await first.hover();
  await page.waitForSelector(dialog(0)+' '+link('selected-slice-varifold'));
  await close(0);
  const caption=await plate.$('figcaption '+link(outcome));
  await caption.focus(); await page.keyboard.press('Enter');
  const panel=await page.waitForSelector(dialog(0));
  const disk=await panel.$('svg '+link(surface));
  await (await panel.$('svg '+link('good-set-interior-face'))).evaluate(a=>a.focus());
  await page.keyboard.press('Tab');
  assert.ok(await disk.evaluate(a=>document.activeElement===a));
  await page.keyboard.press('Enter');
  const child=await page.waitForSelector(dialog(1));
  assert.ok(await child.$(link('thm-main')));
  await (await child.$(link('statements-thm-main-intersection-with-the-good-set-closure'))).click();
  const formula=await page.waitForSelector(dialog(2));
  assert.ok(await formula.$('.katex '+link(surface)));
  assert.ok(await formula.$('.katex '+link('notes-abstract-closure-of-the-good-set')));
  await close(2); await close(1); await close(0);
  const parentLink=await plate.$('figcaption '+link(figure));
  await parentLink.click();
  const whole=await page.waitForSelector(dialog(0));
  assert.equal((await whole.$$('svg.object-diagram')).length,2);
  const ids=await page.$$eval('.object-diagram [id]',ns=>ns.map(n=>n.id));
  assert.equal(new Set(ids).size,ids.length);
  assert.ok(await whole.$('figcaption '+link(escape)));
  await close(0);
}

module.exports={projectLocalizationFigure,checkLocalizationFigure};
