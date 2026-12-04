"""Align each manuscript occurrence with the rendered source order, including moved proofs."""
from collections import Counter, defaultdict
from difflib import SequenceMatcher
from pathlib import Path
from coverage_paths import PAPER, REPORTS
import json
import re

base = REPORTS
ledger = list(map(json.loads,(base/'coverage.jsonl').read_text().splitlines()))
by_file = defaultdict(list)
for row in ledger:
    if row['kind'] in ('inline','display'):
        by_file[row['file']].append(row)
src = (PAPER/'mdx/src')
main = (PAPER/'main.tex').read_text()
sections = re.findall(r'"id": "([^"]+)"',(src/'notes/index.js').read_text())
inputs = ['main.tex']+[name+'.tex' for name in re.findall(r'\\input\{(tex/[^}]+)\}',main) if not name.endswith('/macros')]
assert len(inputs)==len(sections)-1
known = {}
tex_rows = []

def normalize(tex):
    tex = re.sub(r'\\(?:label|tag)\{[^}]+\}|\\(?:allowbreak|quad|qquad|left|right|[bB]ig[glrm]*)(?![A-Za-z])|\\[,!;: ]','',tex)
    # Remove only link metadata. Retaining the argument group also handles nested TeX.
    tex = re.sub(r'\\objref\{[\w.#-]+\}(?=\{)', '', tex)
    return re.sub(r'[\s{}.,;]+','',tex).replace(r'\leq',r'\le').replace(r'\geq',r'\ge').replace(r'\neq',r'\ne')

def display_content(tex):
    # Ignore only differing wrappers, line breaks and delimiter sizing. Retain
    # every variable, comparator, operator and qualifier in the split displays.
    tex=re.sub(r'\\(?:begin|end)\{(?:split|gathered)\}|\\(?:text|br)(?![A-Za-z])|\\[{}]|\\\\','',tex)
    return normalize(tex).replace('$','').replace('&','')

def linearize(file):
    source = (src/file).read_text()
    items = [(r['offset'], [r]) for r in by_file[file]]
    for m in re.finditer(r'<Embed\s+id="([^"#]+)(?:#statement\.([^"]+))?"',source):
        name, part = m.groups()
        if part:
            included, kind = 'parts/'+name+'/'+part+'.mdx', 'Part'
        else:
            directory = next((d for d in ('statements','equations','contexts') if (src/d/(name+'.mdx')).exists()), 'objects')
            included, kind = directory+'/'+name+'.mdx', {'statements':'Statement'}.get(directory, directory)
        contents = linearize(included)
        if included=='contexts/localized-stationary-limit.mdx':
            contents=linearize('proofs/prop-non-escape.mdx')+contents
        if kind=='Statement':
            if name=='cor-sublinear-existence':
                contents = linearize('proofs/thm-main.mdx')+contents
            proof='proofs/'+name+'.mdx'
            if name=='prop-gluing-two-nested':
                assembled=linearize('proofs/prop-nested-sweepout.mdx')
                contents=[r for r in assembled if r['line']==1]+contents
            if name not in ('thm-main','prop-non-escape','lem-morse-foliation-1','prop-nested-sweepout') and (src/proof).exists():
                if file in ("proofs/thm-prescribed-realization.mdx", "proofs/prop-pt-minimizing.mdx"):
                    # Print presents the claim statements together, then their proofs in order.
                    items.append((len(source), linearize(proof)))
                else:
                    contents.extend(linearize(proof))
        items.append((m.start(),contents))
    # The reader attaches a proof to its statement. Restore the manuscript's
    # order for occurrence-by-occurrence alignment with the TeX stream.
    delayed = {'notes/morse-foliations.mdx':'proofs/lem-morse-foliation-1.mdx',
               'notes/nested-sweepouts.mdx':'proofs/prop-nested-sweepout.mdx'}
    if file in delayed:
        tail=linearize(delayed[file])
        if file=='notes/nested-sweepouts.mdx': tail=[r for r in tail if r['line']>1]
        items.append((len(source),tail))
    return [r for _,group in sorted(items,key=lambda v:v[0]) for r in group]

def mask(match):
    return re.sub(r'[^\n]',' ',match.group())

def assign(row, targets, reason):
    row.update(matches=[r['key'] for r in targets], targets=list(dict.fromkeys(r['whole'] for r in targets)), evidence=reason, status='verified')
    for r in targets:
        known.setdefault(r['key'],[]).append(row['key'])

for section,file in zip(sections,inputs):
    source = re.sub(r'(?<!\\)%[^\n]*',mask,(PAPER/file).read_text())
    if file=='main.tex':
        start=source.index(r'\begin{abstract}')
        source=re.sub(r'[^\n]',' ',source[:start])+source[start:source.index(r'\end{abstract}')]
    figures=[(m.start(),m.end(),re.search(r'\\label\{(fig:[^}]+)\}',m.group())[1].replace(':','-')) for m in re.finditer(r'\\begin\{figure\}.*?\\end\{figure\}',source,re.S)]
    pictures=[m.span() for m in re.finditer(r'\\begin\{tikzpicture\}.*?\\end\{tikzpicture\}',source,re.S)]
    pattern=r'(?<!\\)\$([^$]+?)(?<!\\)\$|\\\[(.*?)\\\]|\\begin\{equation\*?\}(.*?)\\end\{equation\*?\}|\\\((.*?)\\\)'
    rows=[]
    for m in re.finditer(pattern,source,re.S):
        formula=next(x for x in m.groups() if x is not None)
        row=dict(key=f'{file}:{m.start()}',file=file,section=section,line=source.count('\n',0,m.start())+1,original=formula,kind='formula',status='pending')
        if any(a<=m.start()<b for a,b in pictures):
            fig=next(f for a,b,f in figures if a<=m.start()<b)
            legend='objects/'+fig+'-notation.mdx'
            labels=by_file[legend]
            match=[r for r in labels if normalize(r['original'])==normalize(formula)]
            if not match and fig=='fig-good-set-intro':
                part = r'\partial_F U\subset\partial M' if 'textcolor' in formula or 'partial_F' in formula or formula==r'\partial M' else r'\to\infty'
                match=[r for r in labels if normalize(r['original'])==normalize(part)]
            if not match and fig=='fig-time-axis-schematic':
                lookup={'0':'t','1':'t','t_0':'I=[t_0,t_1]','t_1':'I=[t_0,t_1]'}
                part=lookup.get(formula,formula.split('=')[0])
                match=[r for r in labels if r['original']==part]
            assert match,(fig,formula)
            assign(row,match,'Figure label explained in the caption key' if formula!=r'\vdots' else 'Typographic leaf: the vertical dots indicate continuation of the drawing')
            row.update(kind='diagram',scope=fig)
        else:
            rows.append(row)
        tex_rows.append(row)
    for match in re.finditer(r'\\input\{(tex/figures/[^}]+\.tikz)\}',source):
        import xml.etree.ElementTree as ET
        fig=next(f for a,b,f in figures if a<=match.start()<b)
        drawing=(PAPER/match[1]).read_text()
        figure_mdx=(src/'objects'/(fig+'.mdx')).read_text()
        exports=re.findall(r"from ['\"]\.\./figures/([^'\"]+\.svg)\?paper-diagram['\"]",figure_mdx)
        groups=defaultdict(list)
        for asset in exports:
            for node in ET.parse(src/'figures'/asset).iter():
                if node.get('data-object'):
                    groups[node.get('data-object')].append(node)
        markers=list(re.finditer(r'\\Diagram(?:Place|Object|Mark)\{([^}]+)\}\{',drawing))
        assert set(groups)=={m[1] for m in markers},fig
        for j,marker in enumerate(markers):
            target=marker[1]
            # An unlettered geometric mark (e.g. a right angle) is identified
            # by its drawn path and the matching reference in the caption.
            if marker[0].startswith(r'\DiagramMark'):
                assert all(any(n.tag.endswith('}path') for n in group.iter()) for group in groups[target]), (fig, target)
                links = [r for r in ledger if r['file'] == 'objects/'+fig+'.mdx' and
                         r['kind'] == 'reference' and r['original'] == target]
                assert links, (fig, target)
                tex_rows.append(dict(key=f'{match[1]}:{marker.start()}', file=match[1], section=section,
                    line=drawing.count('\n', 0, marker.start())+1, original=target, kind='diagram', scope=fig,
                    targets=[target], matches=[links[0]['key']], status='verified',
                    evidence='Unlettered TikZ mark and its caption reference share an SVG target'))
                continue
            assert all(any(n.tag.endswith('}use') for n in group.iter()) for group in groups[target]),(fig,target)
            marked=drawing[marker.end():markers[j+1].start() if j+1<len(markers) else None]
            labels=list(re.finditer(r'\$([^$]+)\$',marked))
            assert labels,(fig,target)
            for label in labels:
                token=label[1]
                # The ellipsis and infinity sign together mark the open end.
                lookup=r'\infty' if token==r'\cdots' and target=='notes-abstract-ambient-manifold' else token
                offset=marker.end()+label.start()
                candidates=[r for r in ledger if r['kind'] in ('inline','display') and r['whole']==target and lookup in r['original']]
                assert candidates,(fig,token)
                tex_rows.append(dict(key=f'{match[1]}:{offset}',file=match[1],section=section,line=drawing.count('\n',0,offset)+1,
                    original=token,kind='diagram',scope=fig,targets=[target],matches=[candidates[0]['key']],status='verified',
                    evidence='Shared TikZ label and its SVG group link to the same reading'))
    rendered=linearize('notes/'+section+'.mdx')
    lhs=[normalize(r['original']) for r in rows]
    rhs=[normalize(r['original']) for r in rendered]
    available=set(range(len(rendered)))
    for a,b,n in SequenceMatcher(None,lhs,rhs,autojunk=False).get_matching_blocks():
        for i in range(n):
            assign(rows[a+i],[rendered[b+i]],'Same normalized TeX in manuscript and reader sequence')
            available.remove(b+i)
    # Figures, proof placements and heading order can interrupt the sequence.
    # Remaining identical expressions are paired once, within the same section.
    for i,row in enumerate(rows):
        if row['status']=='verified': continue
        matches=[j for j in available if lhs[i]==rhs[j]]
        if matches:
            before=[r['matches'][0] for r in rows[max(0,i-5):i] if r['status']=='verified']
            near=next((j for j,r in enumerate(rendered) if before and r['key']==before[-1]),round(i*len(rendered)/len(rows)))
            j=min(matches,key=lambda j:abs(j-near))
            assign(row,[rendered[j]],'One-to-one source occurrence in this chapter')
            available.remove(j)
            continue
        line=row['line']
        split={
            ('morse-foliations',37):('equations/eq-collar-projection.mdx',[0]),
        }.get((section,line))
        if section in ('tightening','localization'):
            grouped = [('proofs/prop-pt-minimizing.mdx',[3])] if section=='tightening' else [
                ('proofs/prop-non-escape.mdx',[4,5,6]), ('proofs/thm-main.mdx',[0,1,2,3]),
                ('proofs/claim-realization-annular-deformation.mdx',[1,2,3,4,5])]
            for reader_file,positions in grouped:
                displays=[r for r in by_file[reader_file] if r['kind']=='display']
                if display_content(row['original'])==display_content(''.join(displays[j]['original'] for j in positions)):
                    split=(reader_file,positions)
                    break
        if split:
            f,positions=split
            displays=[r for r in by_file[f] if r['kind']=='display']
            group=[displays[j] for j in positions]
            assert display_content(row['original'])==display_content(''.join(r['original'] for r in group)),(file,line)
            assign(row,group,'Same display, with reader line breaks or split display blocks')
            continue
        print('Unmatched',row['file'],line,row['original'][:80])
    for row in rows:
        if row['status']=='verified':
            row['scope']=row['matches'][0].split(':')[0]

assert all(r['status']=='verified' for r in tex_rows)
(base/'tex.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in tex_rows))
for r in ledger:
    if r['kind'] not in ('inline','display'): continue
    r.pop('readerOnly',None)
    r.pop('manuscript',None)
    if r['key'] in known: r['manuscript']=known[r['key']]
    elif r['file'].startswith(('term-cards/','reading-cards/','objects/','summaries/')):
        r['readerOnly']='Explanatory card, graphic key or result summary'
    elif r['section']=='references':
        r['readerOnly']='Mathematical typesetting in a bibliography title'
    else:
        raise ValueError(('Unexplained reader-only formula',r['file'],r['line'],r['original']))
(base/'coverage.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in ledger))
print('Manuscript occurrences:',dict(Counter(r['kind'] for r in tex_rows)))
