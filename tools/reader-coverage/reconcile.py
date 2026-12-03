"""Independent source scan. Compare delimiter positions, theorem inclusions and card inputs with the AST ledger."""
from collections import Counter, defaultdict
from pathlib import Path
from coverage_paths import PAPER, REPORTS
import json
import re

root = (PAPER/'mdx/src')
ledger = list(map(json.loads, (REPORTS/'coverage.jsonl').read_text().splitlines()))
by_file = defaultdict(list)
for row in ledger:
    by_file[row['file']].append(row)
math = re.compile(r'(?ms)^\x60{3}math[^\S\n]*\n(.*?)^\x60{3}|(?<!\\)\$\$(.*?)\$\$|(?<!\\)\$(.+?)(?<!\\)\$')
count = 0
for path in root.rglob('*.mdx'):
    source = path.read_text()
    file = str(path.relative_to(root))
    found = [(m.start(), 'inline' if m[3] is not None else 'display',
              next(v for v in m.groups() if v is not None).strip()) for m in math.finditer(source)]
    actual = [(r['offset'],r['kind'],r['original'].strip()) for r in by_file[file] if r['kind'] in ('inline','display')]
    assert found==actual, (file, [(a,b) for a,b in zip(found,actual) if a!=b][:1],len(found),len(actual))
    refs = Counter(m[1] for m in re.finditer(r'<(?:Ref|FigureKey)\b[^>]*?\bto="([^"]+)"|<EquationRef\s+id="([^"]+)"', source) if m[1])
    eq_refs = Counter(re.findall(r'<EquationRef\s+id="([^"]+)"',source))
    for target,n in (refs+eq_refs).items():
        assert n==sum(r['kind']=='reference' and r['original']==target for r in by_file[file]), (file,target)
    count+=len(found)
registry = {}
for p in (PAPER/'mdx/readings').glob('*.json'):
    for file,bound in json.loads(p.read_text()).items():
        for tex,value in bound.items():
            if isinstance(value,list):
                expected=[] if file.startswith('equations/') else [tex]
                if isinstance(value[2],dict):
                    template=(p.parent/value[2]['template']).read_text()
                    assert template.count('<ReadingExpression />')==1, value[0]
                    rendered=template.replace('<ReadingExpression />','$$\n'+tex+'\n$$')
                    expected=[m[2].strip() for m in math.finditer(rendered) if m[2] is not None]
                registry[value[0]]=(file,expected)
for name,(file,expected) in registry.items():
    contents = by_file['reading-cards/'+name+'.mdx']
    assert any(x['kind']=='card' and x['canonical']==file for x in contents), name
    body = [x['original'] for x in contents if x['kind']=='display']
    assert body==expected, name
assert len(registry)==sum(r['kind']=='card' and r['file'].startswith('reading-cards/') for r in ledger)
assert all(r['status']=='verified' for r in ledger)
print(count,'independently scanned MDX formulas;',len(registry),'generated readings reconciled')

main = (PAPER/'main.tex').read_text()
active = [PAPER/(name+'.tex') for name in re.findall(r'\\input\{(tex/[^}]+)\}',main)]
manuscript = '\n'.join(p.read_text() for p in active)
definitions = {m[1].replace(':','-') for m in re.finditer(r'\\begin\{definition\}[^\n]*?\\label\{([^}]+)\}',manuscript)}
assert definitions == {Path(r['file']).stem for r in ledger if r['kind']=='definition'}
citations = {k.strip() for m in re.finditer(r'\\cite(?:\[[^\]]*\])*\{([^}]+)\}',manuscript) for k in m[1].split(',')}
assert citations == {r['original'] for r in ledger if r['kind']=='bibliography'}
print(len(definitions),'numbered definitions and',len(citations),'cited works match the manuscript')

reached = set(json.loads((REPORTS/'reached.json').read_text()))
objects = {t for r in ledger for t in r['targets'] if not t.startswith('bib-')}
conditional = objects-reached
# The pre-existing metric template also supports t as a deformation parameter.
# They are valid instances that the manuscript does not request.
assert conditional <= {'deformed-metric-h-t','deformed-metric-b-t','deformation-factor-t'},conditional
assert not reached-objects,reached-objects
for r in ledger:
    if conditional.intersection(r['targets']):
        assert r['file'].startswith('term-cards/') and Path(r['file']).stem in conditional,r
print(len(reached),'browser-reached destinations;',len(conditional),'unused generated parameter instances')
