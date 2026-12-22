"""Rebuild the standalone reader, reusing the embedded books and fonts."""
from pathlib import Path
import os
root=Path(__file__).resolve().parent
os.chdir(root)
index=Path('index.html')
assets=index.read_text().split('const books=',1)[1].split(';\n',1)[0]
layout=Path('src/layout.html').read_text()
import re
for key in ['Fell','Regular','Italic','SemiBold']:
 font=re.findall('base64,([A-Za-z0-9/+]+=*)\\)',index.read_text())[ ['Fell','Regular','Italic','SemiBold'].index(key)]
 layout=layout.replace('@@'+key,font)
code=Path('src/base.js').read_text()+'\n'+Path('src/rules.js').read_text()+'\ndraw()\n'
layout=re.sub('const books=@@books,.*@@licenses;',lambda _: 'const books='+assets+';',layout)
index.write_text(layout.replace('@@code',code).replace('</style>',Path('src/room.css').read_text()+'</style>'))
