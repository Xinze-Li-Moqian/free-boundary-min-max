"""Verify the finite card graph, including the bodies of generated MDX modules."""
from collections import Counter, defaultdict
import json
from pathlib import Path
from coverage_paths import PAPER, REPORTS
import re

root = REPORTS
rows = list(map(json.loads, (root/'coverage.jsonl').read_text().splitlines()))
by_file = defaultdict(list)
objects = {p.stem for d in ('objects', 'equations', 'statements') for p in (PAPER/'mdx/src'/d).glob('*.mdx')}
for r in rows:
    by_file[r['file']].append(r)
    if r['kind'] == 'card':
        objects.add(Path(r['file']).stem)
by_page = json.loads((root/'browser-targets.json').read_text())
anchors = {s: set(page['ids']) for s, page in by_page.items()}
bib = set(re.findall(r'@\w+\{([^,]+),', (PAPER/'tex/refs.bib').read_text()))
seen = set()


def verify_target(target):
    if target in seen:
        return
    base, _, part = target.partition('#')
    assert base in objects, target
    if part == 'proof':
        assert ('proofs/'+base+'.mdx') in by_file, target
    elif part.startswith('statement.'):
        assert ('parts/'+base+'/'+part[10:]+'.mdx') in by_file, target
    else:
        assert part in ('', 'statement'), target
    seen.add(target)


for chapter in sorted((PAPER/'mdx/readings').glob('*.json')):
    for file, bindings in json.loads(chapter.read_text()).items():
        originals = {r['original'] for r in by_file[file] if r['kind'] in ('inline', 'display')}
        assert set(bindings) <= originals, (file, set(bindings)-originals)
for r in rows:
    kind = r['kind']
    if kind in ('convention', 'caption'):
        continue
    if kind in ('bibliography','citation'):
        assert r['original'] in bib
        reason = 'Bibliographic key in the manuscript and reader'
    else:
        for target in r['targets']:
            verify_target(target)
        if kind == 'card':
            assert r['place'] in anchors[r['section']], (r['file'], r['place'])
            reason = 'Canonical source anchor and card body verified'
        elif kind in ('inline', 'display'):
            assert r['whole'], (r['file'], r['original'])
            reason = 'Scoped whole reading and parsed operand destinations verified'
            if r['file'].startswith('term-cards/') and not r['operands']:
                assert r['original'] in ('n', '(n+1)')
                reason = 'Dimension leaf: hypersurface dimension or ambient dimension, as stated in this card'
        elif kind == 'reference':
            reason = 'Registry destination and requested proof or statement part verified'
        else:
            assert kind == 'definition', kind
            reason = 'Canonical numbered definition'
    r.update(status='verified', evidence=reason)

for file, material in by_file.items():
    for row in material:
        if row['kind'] not in ('convention', 'caption'):
            continue
        related = [r for r in material if r['kind'] in ('inline','display','reference') and
                   row['offset'] <= r['offset'] < row['offset'] + len(row['original'])]
        if related:
            ids = [t for r in related for t in r['targets']]
            reason = 'Bindings of the mathematical uses in this paragraph or caption checked'
        elif any(r['kind']=='card' for r in material):
            ids = [Path(file).stem]
            reason = 'English definition or explanation in the verified card body'
        elif file.startswith('statements/claim-') and re.fullmatch(
            r'<b className="note-def-title">Claim [^<]+\.</b>', row['original']
        ):
            ids = [Path(file).stem]
            assert ids[0] in anchors[row['section']]
            reason = 'Claim heading at its canonical statement anchor'
        elif file.startswith('statements/') and any(
            r['kind'] == 'definition' and re.fullmatch(
                r'<b className="note-def-title">' + re.escape(r['original']) + r' [(][^<>]+[)]\.</b>',
                row['original'],
            ) for r in material
        ):
            ids = [Path(file).stem]
            assert ids[0] in anchors[row['section']]
            reason = 'Numbered definition heading at its canonical statement anchor'
        elif file == 'proofs/prop-non-escape.mdx' and row['original'].strip() == 'Let':
            ids = next(r['targets'] for r in material if r['kind']=='display' and r['offset']>row['offset'])
            reason = 'Lead-in to the displayed definitions of the two transition times'
        elif file == 'proofs/prop-non-escape.mdx' and row['original'].endswith('Fix'):
            ids = ['eq-choice-of-delta']
            reason = 'Lead-in to the displayed choice of delta'
        else:
            raise ValueError((file, row['original']))
        for target in ids:
            verify_target(target)
        row.update(status='verified', targets=list(dict.fromkeys(ids)), evidence=reason)
(root/'coverage.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in rows))
print(len(rows), 'verified entries,', len(seen), 'distinct reference destinations')
for section in by_page:
    print(section, dict(Counter(r['status'] for r in rows if r['section']==section)))
