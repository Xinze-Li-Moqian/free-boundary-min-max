const {paperFile} = require('./paths.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const katex = require('katex');

const definition = 'notes-preliminaries-wall-tangent-variations';
const equation = 'eq-boundary-tangent-fields';
const figure = 'fig-boundary-tangent-fields';

// Project just the new definition, caption and renumbered references onto the
// historical HTML. The expected text and equation come from the print source.
async function projectBoundaryFieldRevision(page, section) {
  const tex = fs.readFileSync(paperFile('tex/2-preliminaries.tex'), 'utf8');
  const numbered = [...tex.matchAll(/\\begin\{equation\}\\label\{([^}]+)\}([\s\S]*?)\\end\{equation\}/g)];
  const numbers = Object.fromEntries(numbered.map(([_, label], i) => [label.replace(':','-'), '2.'+(i+1)]));
  await page.evaluate(numbers => {
    for (const [id, previous] of [['eq-rel-isoperimetric','2.1'], ['eq-direct-good-upper','2.2']]) {
      for (const ref of document.querySelectorAll('article a[href$="/'+id+'"]')) {
        if (ref.textContent === '('+previous+')') ref.textContent = '('+numbers[id]+')';
      }
      const display = document.getElementById(id);
      if (!display) continue;
      const annotation = display.querySelector('annotation');
      const tag = display.querySelector('.tag');
      if (tag.textContent !== '('+previous+')') throw Error('Unexpected historical tag for '+id);
      annotation.textContent = annotation.textContent.replace('\\tag{'+previous+'}', '\\tag{'+numbers[id]+'}');
      tag.textContent = '('+numbers[id]+')';
    }
  }, numbers);
  if (section !== 'preliminaries') return;
  const number = numbers[equation];
  const body = tex.match(/(The smooth, compactly supported vector fields[^\n]+)\n\\begin\{equation\}[\s\S]*?\\end\{equation\}\n([^\n]+)/);
  const caption = tex.match(/\\caption\{([^\n]+)\}\n\\label\{fig:boundary-tangent-fields\}/)[1];
  const figNumber = '2.'+([...tex.matchAll(/\\label\{fig:([^}]+)\}/g)].findIndex(m=>m[1]==='boundary-tangent-fields')+1);
  const inline = text => text.replace(/\$([^$]+)\$/g, (_, math) => katex.renderToString(math));
  const equationTex = numbered.find(m=>m[1]==='eq:boundary-tangent-fields')[2].trim()+'\\tag{'+number+'}';
  const display = katex.renderToString(equationTex, {displayMode:true});
  const html = ' '+inline(body[1])+' '+display+' '+body[2].replace('Figure~\\ref{fig:boundary-tangent-fields}', 'Figure '+figNumber)
    +' Figure '+figNumber+'. '+caption.replace('\\eqref{eq:boundary-tangent-fields}', '('+number+')')+' ';
  await page.evaluate(html => {
    const old = document.getElementById('rem-isometric-embedding').previousElementSibling;
    const p = old.previousElementSibling;
    const lead = 'The subspace of vector fields additionally tangent to the boundary is';
    if (!old.querySelector('annotation')?.textContent.includes('X(p)') || !p.lastChild.textContent.endsWith(lead))
      throw Error('Historical wall-tangent definition not found');
    p.lastChild.textContent = p.lastChild.textContent.slice(0,-lead.length);
    const fragment = document.createElement('template');
    fragment.innerHTML = html;
    old.replaceWith(fragment.content);
  }, html);
}

async function checkBoundaryFieldFigure(page) {
  await page.evaluate(() => { location.hash='/s/preliminaries'; });
  const drawing = await page.waitForSelector('#'+figure+' svg');
  const expected = {
    'notes-introduction-physical-boundary':'line', 'notes-preliminaries-ambient-interior':'label',
    'wall-field-boundary-value':'line', 'wall-field-interior-value':'line',
    'wall-field-boundary-point':'point', 'wall-field-interior-point':'point',
  };
  const marks = await drawing.$$eval('a[data-object]', links=>Object.fromEntries(links.map(a=>[
    a.dataset.object, [a.querySelectorAll('use').length, !!a.querySelector('path.diagram-hit'), !!a.querySelector('path')]
  ])));
  assert.deepEqual(Object.keys(marks).sort(),Object.keys(expected).sort());
  for (const [id, kind] of Object.entries(expected)) {
    assert.ok(marks[id][0]>0,'Missing label for '+id);
    if(kind==='line') assert.ok(marks[id][1],'Missing stroke hit target for '+id);
    if(kind==='point') assert.ok(marks[id][2],'Missing dot for '+id);
  }
  await drawing.evaluate(svg=>svg.scrollIntoView({block:'center',behavior:'instant'}));
  const missed=await drawing.$$eval('a[data-object] use',glyphs=>glyphs.flatMap(glyph=>{
    const r=glyph.getBoundingClientRect();
    const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    const target=glyph.closest('a').dataset.object;
    return hit?.closest('a')?.dataset.object===target ? [] : [target];
  }));
  assert.deepEqual(missed,[],'Letter interiors must reach the same target as their mark');
  const selector=id=>'a[data-object="'+id+'"]';
  // An existing use opens the definition, which can open the same figure.
  const stationarity = await page.$('#def-stationary '+selector(definition));
  assert.ok(stationarity);
  await stationarity.click();
  const panel=depth=>'.reading-card[data-depth="'+depth+'"]';
  const def=await page.waitForSelector(panel(0));
  assert.ok(await def.$(selector(equation)));
  await (await def.$(selector(figure))).click();
  const fig=await page.waitForSelector(panel(1));
  assert.ok(await fig.$(selector(definition)));
  const ids=await page.$$eval('svg.object-diagram [id]',nodes=>nodes.map(n=>n.id));
  assert.equal(new Set(ids).size,ids.length,'SVG IDs collide across figure copies');
  const arrow=await fig.$('svg '+selector('wall-field-boundary-value'));
  await (await fig.$('svg '+selector('notes-preliminaries-ambient-interior'))).evaluate(a=>a.focus());
  await page.keyboard.press('Tab');
  assert.ok(await arrow.evaluate(a=>document.activeElement===a),'Tab reaches the boundary vector');
  await page.keyboard.press('Enter');
  const child=await page.waitForSelector(panel(2));
  assert.ok(await child.$(selector(equation)));
  await page.keyboard.press('Escape');
  await page.waitForSelector(panel(2),{hidden:true});
  await (await fig.$('figcaption '+selector(equation))).click();
  const eq=await page.waitForSelector(panel(2));
  assert.ok(await eq.$('.katex '+selector('wall-field-boundary-value')));
  assert.ok(await eq.$('.katex '+selector('notes-introduction-physical-boundary')));
  await page.keyboard.press('Escape');
  await page.waitForSelector(panel(2),{hidden:true});
  await (await fig.$('figcaption '+selector(definition))).click();
  await page.waitForSelector(panel(1),{hidden:true});
  assert.equal(await page.$$eval('.reading-card',cards=>cards.length),1,'Backlink reuses the open definition');
  await page.keyboard.press('Escape');
  await page.waitForSelector(panel(0),{hidden:true});
  const stroke=await drawing.$(selector('wall-field-interior-value')+' .diagram-hit');
  await stroke.hover();
  const value=await page.waitForSelector(panel(0));
  assert.match(await value.evaluate(p=>p.getAttribute('aria-label')),/interior/i);
  await page.keyboard.press('Escape');
  await page.waitForSelector(panel(0),{hidden:true});
}

module.exports = { projectBoundaryFieldRevision, checkBoundaryFieldFigure };
