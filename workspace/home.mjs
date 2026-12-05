// The workspace's front page: the papers, and the foundations they share.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {ROOT, chaptersOf, readers} from './readers.mjs';

const escape = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const font = name => 'data:font/woff;base64,' + readFileSync(join(ROOT, 'reader/src/fonts', name + '.woff')).toString('base64');
const faces = [['Manuscript CM', 'sfrm1095', ''], ['Manuscript CM', 'sfti1095', 'font-style: italic;'],
  ['Manuscript CM', 'sfbx1095', 'font-weight: 700;'], ['Manuscript CM Caps', 'sfcc1095', '']]
  .map(([family, file, style]) => `@font-face { font-family: "${family}"; src: url("${font(file)}") format("woff"); ${style} font-display: swap; }`)
  .join('\n');

export function homePage() {
  const papers = readers.filter(r => r.id !== 'foundations');
  const foundations = readers.find(r => r.id === 'foundations');
  const paper = r => `<li><a href="${r.path}/">${escape(r.fullTitle)}</a></li>`;
  const chapter = c => `<li><a href="${foundations.path}/#/s/${c.id}">${escape(c.title)}</a></li>`;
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
body { margin: 0; background: var(--ground); color: var(--ink); font: 1.15rem/1.55 var(--serif); }
main { max-width: 44rem; margin: 0 auto; padding: 4rem 16px 5rem; }
h1 { margin: 0 0 .4rem; color: var(--paper); font-weight: 400; font-size: 2.1rem; }
.back { color: var(--muted); text-decoration: none; }
h2 { margin: 3rem 0 .4rem; color: var(--muted); font: 1.05rem/1.3 var(--caps); letter-spacing: .02em; }
p { margin: 0 0 1rem; color: var(--muted); }
ul { margin: 0; padding: 0; list-style: none; }
li a { display: block; padding: .55rem .9rem; border-left: 1px solid var(--rule); color: var(--ink); text-decoration: none; }
li a:hover { border-color: var(--wine); background: var(--wash); color: var(--link); }
:focus-visible { outline: 2px solid var(--link); outline-offset: 3px; }
</style>
</head>
<body>
<main>
<a class="back" href="/">← Xinze Li</a>
<h1>Mathematics</h1>
<h2>Papers</h2>
<ul>${papers.map(paper).join('')}</ul>
<h2><a href="${foundations.path}/" style="color: inherit; text-decoration: none">Foundations</a></h2>
<p>The notions the papers share, each stated once.</p>
<ul>${chaptersOf(foundations).map(chapter).join('')}</ul>
</main>
</body>
</html>
`;
}
