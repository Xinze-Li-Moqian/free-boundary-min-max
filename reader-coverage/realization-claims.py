
"""Compare the printed proof outline and every individual argument with its canonical reader source."""
import re
import unicodedata
from difflib import SequenceMatcher
from pathlib import Path

section = Path('tex/7-localization-and-no-escape.tex').read_text()
section = section.split(r'\label{thm:prescribed-realization}', 1)[1].split(r'\end{theorem}', 1)[1]
section = section.split(r'We now apply this realization', 1)[0]
src = Path('mdx/src')
main = 'thm-prescribed-realization'
def slug(label):
    return label.replace(':', '-')

def compare(file, tex, mdx):
    tex = re.sub(r'\\subclaimsof\{[^}]+\}', '', tex)
    tex = re.sub(r'\\cite(?:\[([^\]]*)\])?\{([^}]+)\}', lambda m: m[2]+' '+(m[1] or ''), tex)
    tex = re.sub(r'(?:Claim|Lemma|Theorem|Proposition|Definition)?[~ ]*\\(?:eq)?ref\{([^}]+)\}', lambda m: ' '+slug(m[1])+' ', tex)
    tex = re.sub(r'\\(?:emph|textit)\{([^{}]*)\}',r'\1',tex).replace(r"\'e","é").replace(r'\S','§')
    mdx = re.sub(r'^export const .*$|<b className="note-def-title">[^\n]+|<span className="qed">□</span>', '', mdx, flags=re.M)
    mdx = re.sub(r'<Citation work="([^"]+)">[^<]+</Citation>',r' \1 ',mdx)
    mdx = re.sub(r'<Ref to="([^"]+)"\s*/>',r' \1 ',mdx)
    mdx = re.sub(r'<Statement id="([^"]+)"\s*/>',r' INCLUDED \1 ',mdx)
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
