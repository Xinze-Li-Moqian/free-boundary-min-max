const {paperFile} = require('./paths.cjs');

const assert = require('node:assert/strict');
const fs = require('node:fs');
const katex = require('katex');
const macros = require('../../papers/free-boundary-min-max/mdx/math-macros.json');

const proposition = 'prop-pt-minimizing';
const claims = ['descending-fields','uniform-loss','deformed-sweepouts','stationary-limits'].map(s=>'claim-tightening-'+s);

// Project just the reorganized proof into the historical chapter. Derive all
// prose, formulas, claim order and dependencies independently from print.
async function projectTighteningClaims(frozen, currentIds) {
  const tex = fs.readFileSync(paperFile('tex/6-tightening-process.tex'),'utf8');
  const start = tex.indexOf('\\begin{proof}');
  const section = tex.slice(start,tex.indexOf('\nTightening alone',start));
  const id = label=>label.replace(':','-');
  const numbers = new Map(claims.map((name,i)=>[name,'6.1.'+(i+1)]));
  const proofs = new Map();
  for(const m of section.matchAll(/\\begin\{proof\}\[Proof of Claim~\\ref\{([^}]+)\}\]([\s\S]*?)\\end\{proof\}/g)){
    assert.ok(numbers.has(id(m[1]))&&!proofs.has(id(m[1])));
    proofs.set(id(m[1]),m[2]);
  }
  assert.deepEqual([...proofs.keys()],claims);
  function render(s) {
    return s.trim().replace(/\\hyperref\[[^\]]+\]\{([^{}]*)\}/g,'$1')
      .replace(/\\emph\{([^{}]+)\}/g,'<em>$1</em>')
      .replace(/Claim~\\ref\{([^}]+)\}/g,(_,label)=>{
        assert.ok(numbers.has(id(label)));return 'Claim '+numbers.get(id(label));
      })
      .replace(/\\\[([\s\S]*?)\\\]|\$([^$]+)\$/g,(_,display,inline)=>{
        // The reader wraps the inactive-set display at the disjunction.
        const formula=(display??inline).trim().replace('\\text{ or }V\\text{ is stationary with free boundary}',
          '\\allowbreak\\text{ or }V\\text{ is stationary }\\allowbreak\\text{with free boundary}');
        return katex.renderToString(formula,{macros,displayMode:display!==undefined});
      });
  }
  const outline = section.match(/^\\begin\{proof\}([\s\S]*?)\\end\{proof\}/)[1];
  const blocks = [];
  const expected = outline.replace(/\\begin\{tighteningclaim\}\[([^\]]+)\]\\label\{([^}]+)\}([\s\S]*?)\\end\{tighteningclaim\}/g,
    (_,title,label,body)=>{
      const name=id(label);
      assert.equal(name,claims[blocks.length]);
      const heading='Claim '+numbers.get(name)+' ('+title+').';
      blocks.push('<section><div><b class="note-def-title">'+heading+'</b> '+render(body)+'</div><details><summary>Proof</summary><div>'+render(proofs.get(name))+' □</div></details></section>');
      return '@@BLOCK'+(blocks.length-1)+'@@';
    });
  assert.equal(blocks.length,4);
  const html=render(expected).replace(/@@BLOCK(\d+)@@/g,(_,i)=>blocks[i])+' □';
  await frozen.$eval('#proof-'+proposition+' > .proof-body',(body,{html,currentIds})=>{
    if(!body.textContent.includes('The original and deformed slices therefore have the same local limits.'))
      throw Error('Missing historical tightening argument');
    for(const n of body.querySelectorAll('[id]')) {
      if(!currentIds.includes(n.id)) throw Error('Missing historical tightening anchor '+n.id);
    }
    body.innerHTML=html;
  },{html,currentIds});
}

async function checkTighteningClaims(page,url) {
  await page.goto(url+'#/s/tightening/proof-'+proposition);
  const sel='#proof-'+proposition+'[open] > .proof-body';
  await page.waitForSelector(sel,{visible:true});
  const outer=await page.$(sel);
  const list=await outer.$$eval(':scope > section[data-kind="Claim"]',nodes=>nodes.map(n=>
    [n.id,n.querySelector('.statement-body').checkVisibility(),n.querySelector('details').open]));
  assert.deepEqual(list,claims.map(s=>[s,true,false]));
  const link=await outer.$(':scope > p a[data-object="'+claims[1]+'"]');
  await link.focus();await page.keyboard.press('Enter');
  const card=await page.waitForSelector('.reading-card[data-depth="0"]');
  for(const part of ['setup','proof']){
    const summary=await card.$('details[data-part="'+part+'"] > summary');
    await summary.focus();await page.keyboard.press('Enter');
    await card.waitForSelector('details[data-part="'+part+'"][open] > div');
  }
  const flow=await card.waitForSelector('a[data-object="vector-field-flow"]',{visible:true});
  await flow.focus();await page.keyboard.press('Enter');
  await page.waitForSelector('.reading-card[data-depth="1"]');
  await page.keyboard.press('Escape');await page.waitForSelector('.reading-card[data-depth="1"]',{hidden:true});
  await page.keyboard.press('Escape');await page.waitForSelector('.reading-card',{hidden:true});
  assert.ok(await page.$(sel),'Outer proof stays open after returning');
  const legacy='proofs-prop-pt-minimizing-flow-for-the-chosen-pair';
  await page.goto(url+'#/s/localization/'+legacy);
  await page.waitForFunction(({legacy,id})=>location.hash==='#/s/tightening/'+legacy &&
    document.querySelector('#proof-'+id+'[open]')?.contains(document.getElementById(legacy)),{},{legacy,id:claims[1]});
}
module.exports={projectTighteningClaims,checkTighteningClaims};
