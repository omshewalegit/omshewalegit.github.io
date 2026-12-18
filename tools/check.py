"""Run from any folder with Python 3.9+ and Node.js 20+ on PATH."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree
import ast
import json
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
errors = []


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.links = set()
        self.meta = {}
        self.canonical = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a:
            if a['id'] in self.ids:
                errors.append(f"Duplicate id: {a['id']}")
            self.ids.add(a['id'])
        if tag == 'meta' and 'property' in a:
            self.meta[a['property']] = a.get('content')
        if tag == 'link' and a.get('rel') == 'canonical':
            self.canonical = a.get('href')
        for key in ('src', 'href', 'poster'):
            if a.get(key):
                self.links.add(a[key])
        for item in a.get('srcset', '').split(','):
            if item.strip():
                self.links.add(item.split()[0])


html = (ROOT / 'index.html').read_text(encoding='utf-8')
page = Page()
page.feed(html)
page.close()
data = re.search(r'<script type="application/ld\+json">(.*?)</script>', html, re.S)
profile = json.loads(data[1])['mainEntity']
if not page.canonical or page.canonical != page.meta['og:url'] or page.canonical != profile['url']:
    errors.append('Canonical, Open Graph and profile URLs should agree.')
if not page.meta['og:image'].startswith(page.canonical or 'https://'):
    errors.append('The preview image should be hosted on the portfolio site.')
page.links.add(urlsplit(page.meta['og:image']).path)
for css in ROOT.glob('*.css'):
    for url in re.findall(r'url\(([^)]+)\)', css.read_text(encoding='utf-8')):
        page.links.add(url.strip(" '\""))
scripts = sorted(ROOT.glob('*.js'))
for js in scripts:
    code = js.read_bytes()
    kind = 'module' if js.name == 'tide.js' else 'commonjs'
    result = subprocess.run(['node', '--input-type=' + kind, '--check'], input=code)
    if result.returncode:
        errors.append(f'Syntax error in {js.name}')
    page.links.update(re.findall(r"""import\(['"]([^'"]+)['"]\)""", code.decode()))
for pose in ('curious', 'hello', 'love', 'sleep', 'thumb', 'wave'):
    page.links.add(f'assets/orbit-{pose}.webp')
for link in sorted(page.links):
    url = urlsplit(link)
    if url.scheme or url.netloc:
        continue
    if url.path:
        path = ROOT / unquote(url.path).lstrip('/')
        if not path.is_file() or not path.stat().st_size:
            errors.append('Missing or empty file: ' + link)
    elif url.fragment and url.fragment not in page.ids and not re.match(r'^(?:ask(?:/.*)?|recruiter)$', url.fragment):
        errors.append('Missing anchor: ' + link)
for asset in (ROOT / 'assets').glob('*.svg'):
    ElementTree.parse(asset)
ast.parse((ROOT / 'tools/train_intent.py').read_text(encoding='utf-8'))
if not (ROOT / 'Om_Shewale_Resume.pdf').read_bytes().startswith(b'%PDF-'):
    errors.append('Resume is missing its PDF header.')
if errors:
    sys.exit('\n'.join(errors))
print(f'Passed: {len(scripts)} scripts, {len(page.ids)} IDs, links, metadata, SVGs and resume.')
