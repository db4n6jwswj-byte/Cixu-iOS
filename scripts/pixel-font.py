"""Build the offline Cixu pixel face. Run with fontTools and the official release ZIP."""
import gzip
import hashlib
import io
import json
from pathlib import Path
import re
import sqlite3
import sys
from zipfile import ZipFile

from fontTools import subset
from fontTools.ttLib import TTFont

# https://github.com/TakWolf/fusion-pixel-font/releases/tag/2026.11.10
# fusion-pixel-font-12px-proportional-ttf-v2026.11.10.zip
SHA256 = 'aa6b4da3f80d95af45f41d74b37db0fa3a832d7f428adeb7234b4758d50bbae9'
ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'assets' / 'fonts'
HAN = re.compile(r'[\u3400-\u9fff\uf900-\ufaff]')


def han(text):
    return set(HAN.findall(text))


def build(archive):
    if hashlib.sha256(archive.read_bytes()).hexdigest() != SHA256:
        raise ValueError('Expected the official 12px proportional TTF ZIP, version 2026.11.10')
    OUTPUT.mkdir(parents=True, exist_ok=True)
    with ZipFile(archive) as source:
        font = TTFont(io.BytesIO(source.read('fusion-pixel-12px-proportional-zh_hans.ttf')), recalcTimestamp=False)
        notices = ['Cixu Pixel 12 · Simplified Chinese subset of Fusion Pixel Font 2026.11.10']
        for name in ('OFL.txt', 'LICENSES/ark-pixel/OFL.txt', 'LICENSES/cubic-11/OFL.txt', 'LICENSES/galmuri/LICENSE.txt'):
            notices.append(source.read(name).decode('utf-8').strip())
        (OUTPUT / 'licenses.json').write_text(json.dumps({'pixel':'\n\n'.join(notices)}, ensure_ascii=False)+'\n', encoding='utf-8', newline='\n')

    ui = han((ROOT / 'App.js').read_text('utf-8'))
    for path in (ROOT / 'src').rglob('*.js'):
        ui.update(han(path.read_text('utf-8')))
    book = set()
    for path in (ROOT / 'assets').glob('*.json'):
        book.update(han(path.read_text('utf-8')))
    words = set()
    with sqlite3.connect((ROOT / 'assets' / 'dictionary.db').as_uri()+'?mode=ro', uri=True) as db:
        for payload, in db.execute("SELECT payload FROM pages WHERE name LIKE 'e%'"):
            words.update(han(gzip.decompress(payload).decode('utf-8')))
    basic = han(b''.join(bytes([a, b]) for a in range(0xb0, 0xf8) for b in range(0xa1, 0xff)).decode('gb2312','ignore'))
    keep = set(map(ord, ui | book | words | basic))
    for start, end in [(32,255), (0x2000,0x27ff), (0x3000,0x303f), (0xff01,0xffef)]:
        keep.update(range(start, end+1))
    config = subset.Options()
    config.name_IDs = ['*']
    config.name_languages = ['*']
    config.notdef_outline = True
    sub = subset.Subsetter(options=config)
    sub.populate(unicodes=keep)
    sub.subset(font)
    # Use one unique name for the system registry, UIKit and SwiftUI.
    names = {1:'Cixu Pixel 12', 2:'Regular', 3:'CixuPixel12-Quill-1', 4:'Cixu Pixel 12 Regular',
             6:'CixuPixel12-Quill', 16:'Cixu Pixel 12', 17:'Regular'}
    for record in font['name'].names:
        if record.nameID in names:
            record.string = names[record.nameID].encode(record.getEncoding())
    dest = OUTPUT / 'CixuPixel12-Quill.ttf'
    font.save(dest)
    chars = set(map(chr, TTFont(dest).getBestCmap()))
    for group, sample in [('UI',ui), ('books',book), ('dictionary',words)]:
        print(group, len(chars & sample), '/', len(sample), 'system fallback:', ''.join(sorted(sample - chars))[:70])
    print(dest.name, dest.stat().st_size, 'bytes', len(chars), 'mapped characters')


if __name__ == '__main__':
    build(Path(sys.argv[1]))
