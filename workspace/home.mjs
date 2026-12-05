// The workspace's front page: the papers, and the foundations they share. Everything on it is read
// from the readers: titles, links and key words from each paper's abstract, and which foundations a
// paper draws on from the object registry.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {buildRegistry, usesOf, PACKAGE, PAPERS} from '../reader/registry/registry.mjs';
import {ROOT, chaptersOf, readers} from './readers.mjs';

const escape = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const font = name => 'data:font/woff;base64,' + readFileSync(join(ROOT, 'reader/src/fonts', name + '.woff')).toString('base64');
const faces = [['Manuscript CM', 'sfrm1095', ''], ['Manuscript CM', 'sfti1095', 'font-style: italic;'],
  ['Manuscript CM', 'sfbx1095', 'font-weight: 700;'], ['Manuscript CM Caps', 'sfcc1095', '']]
  .map(([family, file, style]) => `@font-face { font-family: "${family}"; src: url("${font(file)}") format("woff"); ${style} font-display: swap; }`)
  .join('\n');

// The foundations chapter that shows each notation category.
const CHAPTER_OF_APPENDIX = {gmt: 'geometric-measure-theory', 'free-boundary': 'free-boundary-conventions', notation: 'sweepouts'};

/** For each foundations chapter, its rows and the papers that use them. */
function foundationsUse() {
  const registry = buildRegistry();
  const categories = JSON.parse(readFileSync(join(ROOT, PACKAGE, 'categories.json'), 'utf8'));
  const chapterOf = Object.fromEntries(categories.map(c => [c.id, CHAPTER_OF_APPENDIX[c.appendix]]));
  const uses = usesOf(registry);
  const chapters = {};
  const entry = (chapter, key, home) => {
    const papers = new Set((uses.get(key) ?? []).map(use => use.paper).filter(paper => PAPERS.includes(paper)));
    if (home) papers.add(home);
    const at = chapters[chapter] ??= {entries: 0, papers: new Set()};
    at.entries++;
    for (const paper of papers) at.papers.add(paper);
  };
  for (const [key, record] of registry.objects) {
    if (record.home === PACKAGE && record.kind === 'notation') {
      const category = record.source.split('/')[1];
      if (chapterOf[category]) entry(chapterOf[category], key);
    } else if (record.meta?.notation && chapterOf[record.meta.notation.category]) {
      entry(chapterOf[record.meta.notation.category], key, record.home);
    }
  }
  return chapters;
}

/** What a paper's abstract says about it besides the abstract itself. */
function paperFacts(reader) {
  const text = readFileSync(join(reader.root, 'src/notes/abstract.mdx'), 'utf8');
  return {
    github: text.match(/githubUrl="([^"]+)"/)?.[1],
    hexagon: text.match(/hexagonId="([^"]+)"/)?.[1],
    keywords: text.match(/Key words and phrases\.<\/em>\s*(.+?)\.?\s*$/m)?.[1],
  };
}

export function homePage() {
  const papers = readers.filter(r => r.id !== 'foundations');
  const foundations = readers.find(r => r.id === 'foundations');
  const chapters = chaptersOf(foundations);
  const use = foundationsUse();
  const titleOf = Object.fromEntries(papers.map(p => [p.id, p.title]));
  const chapterLink = c => `<a href="${foundations.path}#/s/${c.id}">${escape(c.title)}</a>`;

  const paper = r => {
    const {github, hexagon, keywords} = paperFacts(r);
    const draws = chapters.filter(c => use[c.id]?.papers.has(r.id));
    const links = [
      github && `<a href="${github}">GitHub</a>`,
      hexagon && `<a href="https://hexagonmath.org/${hexagon}v1">Hexagon ${hexagon}</a>`,
    ].filter(Boolean).join('');
    return `<li class="paper">
<a class="title" href="${r.path}">${escape(r.fullTitle)}</a>
${keywords ? `<p class="keywords">${escape(keywords)}.</p>` : ''}
<p class="meta">${links}</p>
${draws.length ? `<p class="draws"><span>Draws on</span> ${draws.map(chapterLink).join(' · ')}</p>` : ''}
</li>`;
  };
  const chapter = c => {
    const at = use[c.id] ?? {entries: 0, papers: new Set()};
    const by = PAPERS.filter(id => at.papers.has(id)).map(id => titleOf[id]);
    return `<li class="topic">
<a class="title" href="${foundations.path}#/s/${c.id}">${escape(c.title)}</a>
<p class="meta">${at.entries} entries${by.length ? ' · used in ' + by.map(escape).join(' and ') : ''}</p>
</li>`;
  };

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Mathematics</title>
<style>
${faces}
:root {
  color-scheme: dark;
  --ground: #080708; --paper: #f4eeea; --ink: #dcd5d1; --muted: #aaa09d; --rule: #342c2e;
  --wine: #803246; --wash: #211318; --link: #e1a9b4;
  --serif: "Manuscript CM", "Times New Roman", serif; --caps: "Manuscript CM Caps", var(--serif);
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--ground); color: var(--ink); font: 1.15rem/1.5 var(--serif); }
main { max-width: 46rem; margin: 0 auto; padding: 3.5rem 16px 5rem; }
a { color: var(--link); text-underline-offset: .2em; }
a:hover { color: var(--paper); }
:focus-visible { outline: 2px solid var(--link); outline-offset: 3px; }
.back { color: var(--muted); text-decoration: none; font-size: 1rem; }
h1 { margin: 1.5rem 0 .5rem; color: var(--paper); font-weight: 400; font-size: 2.2rem; }
.lead { margin: 0; color: var(--muted); }
h2 { margin: 3rem 0 1rem; padding-bottom: .4rem; border-bottom: 1px solid var(--rule); color: var(--muted); font: 1.05rem/1.3 var(--caps); letter-spacing: .03em; }
h2 a { color: inherit; text-decoration: none; }
ul { margin: 0; padding: 0; list-style: none; }
li { padding: .8rem 0 .8rem 1rem; border-left: 2px solid var(--rule); margin-bottom: 1rem; }
li:hover { border-color: var(--wine); }
li .title { color: var(--paper); text-decoration: none; font-size: 1.2rem; }
li .title:hover { color: var(--link); }
li p { margin: .3rem 0 0; font-size: 1rem; color: var(--muted); }
.meta a { margin-right: 1rem; }
.keywords { font-style: italic; }
.draws span { font-family: var(--caps); margin-right: .3rem; }
</style>
</head>
<body>
<main>
<a class="back" href="/">← Xinze Li</a>
<h1>Mathematics</h1>
<p class="lead">Papers written around their problems, and the foundations they share.</p>
<h2>Papers</h2>
<ul>${papers.map(paper).join('\n')}</ul>
<h2><a href="${foundations.path}">Foundations</a></h2>
<ul>${chapters.map(chapter).join('\n')}</ul>
</main>
</body>
</html>
`;
}
