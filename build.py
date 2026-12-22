"""Rebuild the standalone reader, reusing the embedded books and fonts."""
from pathlib import Path
import os, base64, json
root=Path(__file__).resolve().parent
os.chdir(root)
index=Path('index.html')
assets=index.read_text().split('const books=',1)[1].split(';\n',1)[0]
layout=Path('src/layout.html').read_text()
import re
font = base64.b64encode(Path('src/fonts/Oldenburg-Regular.ttf').read_bytes()).decode()
layout = layout.replace('@@Oldenburg', font)
assets = assets.rsplit(',licenses=',1)[0] + ',licenses=' + json.dumps(Path('src/fonts/OFL.txt').read_text())
code=Path('src/base.js').read_text()+'\n'+Path('src/rules.js').read_text()+'\nboot()\n;'+Path('src/install.js').read_text()
layout=re.sub('const books=@@books,.*@@licenses;',lambda _: 'const books='+assets+';',layout)
index.write_text(layout.replace('@@code',code).replace('</style>',Path('src/room.css').read_text()+'</style>'))

# Every content change must update the worker so installed clients refetch.
from hashlib import sha256
digest = sha256()
for path in [index, Path("manifest.webmanifest"), Path("src/worker.js"), *sorted(Path("icons").glob("*.png"))]:
    digest.update(path.read_bytes())
Path("sw.js").write_text(Path("src/worker.js").read_text().replace("@@release", digest.hexdigest()[:16]))
