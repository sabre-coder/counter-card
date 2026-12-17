"""Create Gig Sign with the original Counter Card print and PNG utilities."""
import base64
import hashlib
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
EDITOR = ROOT.parent / 'editor'
IMAGES = {
    'tip': '6aae4d10c5f23a5a390ae572f2c9a189bf630e1235226db2816169d307a33fb0',
    'music': '340f071717c29f3ce9ec874a8c1a0ea77359326aff2733f561b7d6ff32b53b48',
    'bitcoin': '934d25293969bf98edbd79fadd6da5810b65313b657fe8c27f1d384f6707bc0f',
    'ethereum': '228b12c135608235e3d8ffcd23dc18785f6baee69e4fb95198847c5be27d9b77',
}

def b64(b):
    return base64.b64encode(b).decode('ascii')

def checked(p, expected):
    raw = p.read_bytes()
    if hashlib.sha256(raw).hexdigest() != expected:
        raise ValueError('Inspect the new bytes in '+p.name)
    return raw

def text(p):
    return p.read_text(encoding='utf8').strip()

def controls(i):
    title = 'QR image for both sides' if i == 1 else 'Back QR image'
    hidden = ' hidden' if i == 2 else ''
    return f"""<div class="slot" id="slot{i}"{hidden}>
<label><span id="caption{i}">{title}</span><input id="image{i}" type="file" accept="image/png,.png" aria-describedby="notice{i}"></label>
<p class="fileMessage" role="status" id="notice{i}"></p>
<div class="grid">
<label>Headline<input id="action{i}" type="text" maxlength="24" autocomplete="off" placeholder="Scan here"></label>
<label>Recipient or destination<input id="label{i}" type="text" maxlength="40" autocomplete="off" placeholder="Public name or URL"></label>
</div></div>"""

def adjust_sheet():
    # Change only the physical size of the image on the PDF. Retain the
    # previous version's A4/Letter sizing, lossless pixels and crop marks.
    model = checked(EDITOR/'model.js','fdcf5bc8d9e31d4cf8ddbbd09f6e1d7fbc0d12b0fa0e464e5356f4af8659eec0').decode('utf8')
    old = 'const w = two ? 504 : 360, h = two ? 360 : 504;'
    if model.count(old) != 1:
        raise ValueError('Inspect the original sheet dimensions')
    return model.replace(old,'const w = 504, h = 720; // 7 × 10 inches')

def build(web=False):
    html = text(ROOT/'page.html')
    for section,keep in [('WEB',web),('DUO',not web)]:
        pattern = r'<!--'+section+r'-->(.*?)<!--/'+section+r'-->'
        html = re.sub(pattern, lambda m: m[1] if keep else '', html, flags=re.S)
    script = '\n'.join([adjust_sheet().strip(),text(ROOT/'poster.js'),text(ROOT/'app.js')])
    if '</script>' in script.lower():
        raise ValueError('Invalid script')
    terms = text(EDITOR/'frame.html')
    terms = terms[terms.index('<dialog id="terms"'):terms.index('<img hidden id="sample1"')].strip()
    terms = terms.replace('for version 1.0. This covers','for Counter Card 1.0 and Gig Sign 1.0 together. This covers')
    terms = terms.replace('They never appear on your sign.', 'They never appear on your sign. This is the same licence as Counter Card 1.0.')
    parts = {
        'CSS': text(EDITOR/'layout.css')+'\n'+text(ROOT/'style.css'),
        'HASH': b64(hashlib.sha256(script.encode()).digest()),
        'FIELDS': controls(1) if web else controls(1)+'\n'+controls(2),
        'SCRIPT': script,
    }
    if not web:
        parts['TERMS']=terms
    for name,digest in IMAGES.items():
        if web and name!='tip':
            continue
        directory=ROOT if name in ('tip','music') else ROOT.parent/'art'
        parts[name.upper()] = b64(checked(directory/(name+'.png'),digest))
    for key,value in parts.items():
        marker = '@@'+key+'@@'
        if html.count(marker)!=1:
            raise ValueError(marker)
        html=html.replace(marker,value)
    if '@@' in html or '<!--' in html:
        raise ValueError('Incomplete build')
    if web:
        for term in ['4,800 sats','0.0016','bc1q','0xb670','<dialog id="terms"','id="paid"','id="image2"','id="back"','value="two"']:
            if term in html:
                raise ValueError('Offline controls visible in web edition')
        if html.count('base64,')!=1:
            raise ValueError('Unexpected embedded image in web edition')
    return (html+'\n').encode('utf8')

if __name__=='__main__':
    for variant,filename in [(False,'Gig-Sign.html'),(True,'free.html')]:
        data=build(variant)
        (ROOT/filename).write_bytes(data)
        print(filename, len(data), hashlib.sha256(data).hexdigest())
