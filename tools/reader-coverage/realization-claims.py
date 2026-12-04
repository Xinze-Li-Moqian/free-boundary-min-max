
"""Compare the printed proof outline and every individual argument with its canonical reader source."""
import re
import unicodedata
from difflib import SequenceMatcher
from coverage_paths import PAPER

section = (PAPER/'tex/7-localization-and-no-escape.tex').read_text()
section = section.split(r'\label{thm:prescribed-realization}', 1)[1].split(r'\end{theorem}', 1)[1]
section = section.split(r'We now apply this realization', 1)[0]
src = (PAPER/'mdx/src')
main = 'thm-prescribed-realization'
def slug(label):
    return label.replace(':', '-')

def compare(file, tex, mdx):
    # Preserve each item's ordinal when comparing the print list to its reader labels.
    def numbered_list(match):
        items = re.split(r'\\item\b', match[1])
        ordinals = ('i', 'ii', 'iii', 'iv')
        assert not items[0].strip() and 1 <= len(items)-1 <= len(ordinals)
        return ' '.join(f"({label}) {item}" for label, item in zip(ordinals, items[1:]))
    def embed(m):
        if (src/'statements'/(m[1]+'.mdx')).exists(): return ' INCLUDED '+m[1]+' '
        if (src/'objects'/(m[1]+'.mdx')).exists(): return source('objects',m[1])
        return m[0]
    mdx = re.sub(r'<Embed id="([^"#]+)"\s*/>', embed, mdx)
    tex = re.sub(r'\\hypertarget\{[\w-]+\}\{\}', '', tex)
    mdx = re.sub(r'<Embed id="([^"#]+)#statement\.([^"]+)"\s*/>', lambda m: source('parts/'+m[1],m[2]), mdx)
    tex = re.sub(r'\\hyperref\[[^\]]+\](?=\{)|\\label\{[^}]+\}', '', tex)
    tex = re.sub(r'\\hyperlink\{[\w-]+\}\{([^{}]+)\}', r'\1', tex)
    tex = re.sub(r'\\begin\{enumerate\}\[label=\(\\roman\*\),leftmargin=\*\]([\s\S]*?)\\end\{enumerate\}', numbered_list, tex)
    tex = re.sub(r'\\subclaimsof\{[^}]+\}', '', tex)
    tex = re.sub(r'\\cite(?:\[([^\]]*)\])?\{([^}]+)\}', lambda m: m[2]+' '+(m[1] or ''), tex)
    tex = re.sub(r'(?:Claim|Lemma|Theorem|Proposition|Definition)?[~ ]*\\(?:eq)?ref\{([^}]+)\}', lambda m: ' '+slug(m[1])+' ', tex)
    tex = re.sub(r'\\(?:emph|textit)\{([^{}]*)\}',r'\1',tex).replace(r"\'e","é").replace(r'\S','§')
    mdx = mdx.replace('<Ref to="def-sweepout#statement.continuity">(sw2)</Ref>', ' sw-continuity ')
    mdx = re.sub(r'^export const .*$|<b className="note-def-title">[^\n]+|<span className="qed">□</span>', '', mdx, flags=re.M)
    mdx = re.sub(r'<Citation work="([^"]+)">[^<]+</Citation>',r' \1 ',mdx)
    mdx = re.sub(r'<Ref to="([^"]+)"\s*/>',r' \1 ',mdx)
    mdx = re.sub(r'</?(?:Ref|em|strong|div|span)\b[^>]*>', ' ', mdx)
    # The independent occurrence ledger checks every math expression, including
    # the five separately rendered conditions in the annular proof.
    def words(text):
        text = re.sub(r'\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$\$[\s\S]*?\$\$|\$[^$]*?\$', ' ', text)
        text = text.replace('–','-').replace('—','-').replace('’',"'")
        text = unicodedata.normalize('NFKD',text).encode('ascii','ignore').decode()
        return re.findall(r'[a-z0-9]+',text.lower())
    a,b=words(tex),words(mdx)
    if a!=b:
        diff = [(a[i:j],b[k:l]) for tag,i,j,k,l in SequenceMatcher(None,a,b,autojunk=False).get_opcodes() if tag!='equal']
        raise AssertionError((file, diff[:15]))

def source(directory, name):
    return (src / directory / (name+'.mdx')).read_text()

claim = re.compile(r'\\begin\{(realization(?:sub)?claim)\}\[([^\]]+)\]\\label\{([^}]+)\}([\s\S]*?)\\end\{\1\}')
claims = {}
def statement(match):
    kind, title, label, text = match.groups()
    name = slug(label)
    body = source('statements',name)
    assert title in body and name not in claims
    claims[name] = kind
    compare(name, text, body)
    return '\n INCLUDED '+name+' \n'
section = claim.sub(statement, section)
# Replace innermost proofs first. Their print outline or parent still
# contains the statement placeholder at precisely the reader insertion point.
opening = r'\\begin\{proof\}(?:\[Proof of Claim~\\ref\{([^}]+)\}\])?'
inner = re.compile(opening+r'((?:(?!\\begin\{proof\}|\\end\{proof\})[\s\S])*)\\end\{proof\}')
proofs = set()
def proof(match):
    name = slug(match[1]) if match[1] else main
    assert name not in proofs
    proofs.add(name)
    compare('proof-'+name,match[2],source('proofs',name))
    return ''
while inner.search(section):
    section = inner.sub(proof,section)
assert proofs == set(claims) | {main}
assert sum(t=='realizationclaim' for t in claims.values()) == 6 and len(claims) == 9
assert r'\begin{proof}' not in section
print('Print and reader agree on the outline, nine claim statements and all nine proofs.')
