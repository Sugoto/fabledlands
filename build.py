"""Rebuild the standalone reader. Books and maps are carried over from the current index.html."""
from pathlib import Path
from hashlib import sha256
import os, re, base64, json
root=Path(__file__).resolve().parent
os.chdir(root)
read=lambda p:Path(p).read_text()
b64=lambda p:base64.b64encode(Path(p).read_bytes()).decode()
index=Path('index.html')
assets=index.read_text().split('const books=',1)[1].split(';\n',1)[0]
# Everything after the books and maps is regenerated from src/.
assets=re.split(r",(?:plate='data:|arts=\{)",assets,maxsplit=1)[0]
arts={p.stem:b64(p) for p in sorted(Path('src/art').glob('*.webp'))}
assets+=',arts='+json.dumps(arts)+',glyphs='+read('src/icons.json').strip()+',licenses='+json.dumps(read('src/fonts/LICENSES.txt'))
style=re.sub(r'@@([\w-]+)',lambda m:b64('src/fonts/'+m[1]+'.woff'),read('src/style.css'))
code=read('src/base.js')+'\n'+read('src/rules.js')+'\nboot()\n;'+read('src/install.js')
page=read('src/layout.html')
for key,value in {'@@style':style,'@@books':assets,'@@code':code}.items():
    page=page.replace(key,value)
index.write_text(page)

# Every content change must update the worker so installed clients refetch.
digest=sha256()
for path in [index, Path("manifest.webmanifest"), Path("src/worker.js"), *sorted(Path("icons").glob("*.png"))]:
    digest.update(path.read_bytes())
Path("sw.js").write_text(read("src/worker.js").replace("@@release", digest.hexdigest()[:16]))
