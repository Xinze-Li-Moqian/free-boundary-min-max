"""Run from the repository root to refresh both SVGs and their LaTeX references."""
import json
import re
import subprocess
import tempfile
from pathlib import Path

root = Path(__file__).resolve().parents[3]
assets = root / 'mdx/src/figures'
subprocess.run(['latexmk', '-pdf', '-interaction=nonstopmode', '-halt-on-error', 'main.tex'], cwd=root, check=True)
aux = (root / 'build/latex/main.aux').read_text()


def reference(label):
    match = re.search(r'\\newlabel\{' + re.escape(label) + r'\}\{\{([^{}]+)\}', aux)
    if not match:
        raise ValueError(f'Unresolved LaTeX label: {label}')
    return match[1]


labels = ['fig:localization-after-pull-tight', 'sub@panel:localization-escape',
          'sub@panel:localization-outcome', 'sec:compact-detection', 'sec:main-proof']
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(['latex', '-interaction=nonstopmode', '-halt-on-error', '-output-directory='+tmp,
                    str(assets / 'export-localization-bottle.tex')], cwd=root, check=True)
    subprocess.run(['dvisvgm', '--no-fonts', '--exact', '--bbox=min', '--page=1-2',
                    '--output='+tmp+'/panel-%p.svg', tmp+'/export-localization-bottle.dvi'], check=True)
    for page, panel in enumerate(['escape', 'outcome'], start=1):
        (assets / f'fig-localization-{panel}.svg').write_bytes((Path(tmp) / f'panel-{page}.svg').read_bytes())
(assets / 'localization-labels.json').write_text(json.dumps({key: reference(key) for key in labels}, indent=2)+'\n')
