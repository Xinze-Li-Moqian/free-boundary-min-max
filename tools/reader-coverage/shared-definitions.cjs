const assert = require('node:assert/strict');
const puppeteer = require(process.env.PUPPETEER_MODULE || 'puppeteer-core');

const site = new URL(process.env.PAPERS_URL || 'http://localhost:3000/papers/');
const chapter = paper => new URL(paper + '#/s/preliminaries/', site).href;
const source = chapter('free-boundary-min-max');
const sharp = chapter('sharp-localization');
const card = depth => '.reading-card[data-depth="' + depth + '"]';
const link = (within, id) => within + ' a[data-object="free-boundary-min-max:' + id + '"]';

const examples = [
  { place: 'def-paths', first: 'filling-path', next: 'def-sweepout#statement.continuity',
    sourceAnchor: 'part-def-sweepout-continuity', phrase: 'Continuity' },
  { place: 'def-fbmh', first: 'free-boundary-minimal-hypersurface', next: 'def-almost-proper',
    sourceAnchor: 'def-almost-proper', phrase: 'false boundary points' },
];

async function follow(page, example, touch) {
  const { place, first, next, sourceAnchor, phrase } = example;
  await page.goto(sharp + place);
  const trigger = await page.waitForSelector(link('#' + place, first), {visible: true});
  await trigger.evaluate(el => el.scrollIntoView({block: 'center'}));
  const start = await page.evaluate(() => scrollY);

  async function open(element) {
    if (touch) return element.tap();
    await element.focus();
    await page.keyboard.press('Enter');
  }

  async function close(depth, expectedFocus) {
    if (touch) await page.tap(card(depth) + ' .reading-close');
    else await page.keyboard.press('Escape');
    await page.waitForFunction(el => document.activeElement === el, {}, expectedFocus);
  }

  if (!touch) {
    await trigger.hover();
    await page.waitForSelector(card(0), {visible: true});
  }
  await open(trigger);
  const nested = await page.waitForSelector(link(card(0), next), {visible: true});
  await open(nested);
  const inner = await page.waitForSelector(card(1), {visible: true});
  assert.ok((await inner.evaluate(el => el.innerText)).includes(phrase));
  assert.equal(await inner.$eval('.reading-title', el => el.dataset.href), source + sourceAnchor);

  await close(1, nested);
  await close(0, trigger);
  assert.ok(Math.abs(await page.evaluate(() => scrollY) - start) < 4);

  await open(trigger);
  await open(await page.waitForSelector(link(card(0), next), {visible: true}));
  await open(await page.waitForSelector(card(1) + ' .reading-title', {visible: true}));
  await page.waitForFunction(url => location.href === url, {}, source + sourceAnchor);
  await page.waitForFunction(id => document.getElementById(id)?.getBoundingClientRect().height > 0, {}, sourceAnchor);
  assert.ok((await page.$eval('#' + sourceAnchor, el => el.textContent)).includes(phrase));

  await page.goBack();
  await page.waitForSelector(link('#' + place, first), {visible: true});
  assert.equal(page.url(), sharp + place);
}

async function run() {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const touch of [false, true]) {
      await page.setViewport({width: touch ? 390 : 1280, height: touch ? 844 : 900, hasTouch: touch, isMobile: touch});
      for (const example of examples) await follow(page, example, touch);
    }
    assert.deepEqual(errors, []);
    console.log('Shared definitions, source anchors, focus restoration and return navigation passed on desktop and mobile.');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
