"""Build a standalone local editor with only the checked artwork, CSS and JavaScript."""
import base64
from hashlib import sha256
from pathlib import Path

ROOT = Path(__file__).parent
EDITOR = ROOT / 'editor'
ASSETS = {'bitcoin':'934d25293969bf98edbd79fadd6da5810b65313b657fe8c27f1d384f6707bc0f',
          'ethereum':'228b12c135608235e3d8ffcd23dc18785f6baee69e4fb95198847c5be27d9b77',
          'menu':'8babf7e7061fe9852c7c39b3f0863cd74ced7cf676e8bc2fdcbe30531d72bb80',
          'studio':'e5312a22cb696fb31dfacd565b600273814402e9bb86e6fc45b342d599ff0a8e'}


def build():
    page = (EDITOR / 'frame.html').read_text(encoding='utf8')
    script = '\n'.join((EDITOR / filename).read_text(encoding='utf8').strip()
                       for filename in ('model.js', 'draw.js', 'interface.js'))
    assert '</script>' not in script.lower()
    pieces = {'STYLE': (EDITOR / 'layout.css').read_text(encoding='utf8'),
              'SCRIPT': script,
              'HASH': base64.b64encode(sha256(script.encode()).digest()).decode()}
    for name, digest in ASSETS.items():
        raw = (ROOT / 'art' / (name + '.png')).read_bytes()
        if sha256(raw).hexdigest() != digest:
            raise ValueError('Unexpected image in ' + name)
        pieces[name.upper()] = base64.b64encode(raw).decode('ascii')
    for name, value in pieces.items():
        marker = '@@' + name + '@@'
        if page.count(marker) != 1:
            raise ValueError('Missing or repeated marker ' + name)
        page = page.replace(marker, value)
    assert '@@' not in page
    return page.encode('utf8')


if __name__ == '__main__':
    output = ROOT / 'Counter-Card.html'
    data = build()
    output.write_bytes(data)
    print(output.name, len(data), sha256(data).hexdigest())
