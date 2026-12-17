// Counter Card · validation and document helpers · MIT
'use strict';
const CardModel = (() => {
  const maxBytes = 4 * 1024 * 1024;
  const pxInch = 300;
  const defaultText = Object.freeze({
    name: 'Clementine', title: 'Scan the menu', footer: 'Thanks for stopping by',
    first: 'Menu · example.org', second: 'Studio · example.org'
  });
  function checkText(input, limit, optional = false) {
    const value = input.trim().normalize('NFC');
    if (!value && !optional) throw Error('Add a short label.');
    if (/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/u.test(value))
      throw Error('Use a single line without direction controls.');
    if (Array.from(value).length > limit) throw Error('Keep this to ' + limit + ' characters.');
    return value;
  }
  function u32(n) {
    const out = new Uint8Array(4);
    new DataView(out.buffer).setUint32(0, n);
    return out;
  }
  function checksum(bytes) {
    let c = 0xffffffff;
    for (const b of bytes) {
      c ^= b;
      for (let bit=0; bit<8; bit++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
    return (c ^ 0xffffffff) >>> 0;
  }
  function inspectPng(bytes) {
    if (bytes.length > maxBytes) throw Error('Use a PNG up to 4 MiB.');
    const malformed = () => { throw Error('Choose a complete, static PNG exported from your provider.'); };
    if (bytes.length < 57 || ![137,80,78,71,13,10,26,10].every((b,i) => bytes[i] === b)) malformed();
    const buf = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let width = 0, data = false, count = 0;
    const safeChunks = [bytes.slice(0,8)];
    for (let i=8; i<bytes.length; ) {
      if (++count > 4096 || bytes.length - i < 12) malformed();
      const len = buf.getUint32(i);
      const end = i+len+12;
      if (end>bytes.length) malformed();
      const type = String.fromCharCode(...bytes.subarray(i+4,i+8));
      if (checksum(bytes.subarray(i+4, end-4)) !== buf.getUint32(end-4)) malformed();
      if (i === 8 && type !== 'IHDR') malformed();
      if (!/^[a-zA-Z]{4}$/.test(type)) malformed();
      if (type==='IHDR') {
        if (i!==8 || len!==13) malformed();
        width = buf.getUint32(i+8);
        if (width!==buf.getUint32(i+12) || width<128 || width>4096)
          throw Error('Choose a square PNG from 128 to 4,096 pixels per side.');
      }
      if (['acTL','fcTL','fdAT'].includes(type)) throw Error('Use one static image, without animation.');
      if (type==='IDAT') data = data || len>0;
      if (['IHDR','PLTE','tRNS','IDAT','IEND'].includes(type)) safeChunks.push(bytes.slice(i,end));
      else if (type[0] === type[0].toUpperCase()) malformed();
      if (type==='IEND') {
        if (len!==0 || !data || end!==bytes.length) malformed();
        // Remove metadata before the browser decodes the pixels.
        return { width, image: new Blob(safeChunks,{type:'image/png'}) };
      }
      i = end;
    }
    malformed();
  }
  // Add the intended physical size to a canvas export and retain its lossless pixels.
  function atPrintSize(bytes) {
    const ppm = Math.round(pxInch / 0.0254);
    const fields = new Uint8Array([112,72,89,115, ...u32(ppm), ...u32(ppm), 1]);
    const parts = [bytes.subarray(0,33),u32(9),fields,u32(checksum(fields))];
    const buf = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for (let i=33; i<bytes.length;) {
      const end = i+buf.getUint32(i)+12;
      const type = String.fromCharCode(...bytes.subarray(i+4,i+8));
      if (end>bytes.length) throw Error('Incomplete canvas image.');
      if (type!=='pHYs') parts.push(bytes.subarray(i,end));
      i=end;
    }
    return new Blob(parts,{type:'image/png'});
  }
  function sheet(format,two){
    const paper = {A4:[595.276,841.890], Letter:[612,792]};
    if (!Object.hasOwn(paper, format)) throw Error('Choose A4 or Letter.');
    const [width, height] = paper[format];
    const w = two ? 504 : 360, h = two ? 360 : 504;
    return {width,height,w,h,x:(width-w)/2,y:(height-h)/2};
  }
  // A single lossless RGB image. No PDF links, forms, JavaScript or user strings.
  async function pdf(canvas,format) {
    const {width,height,w,h,x,y} = sheet(format,canvas.width>canvas.height);
    const pixels = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
    const rgb = new Uint8Array(pixels.length/4*3);
    for (let i=0,j=0; i<pixels.length; i+=4) {
      rgb[j++] = pixels[i]; rgb[j++] = pixels[i+1]; rgb[j++] = pixels[i+2];
    }
    let encoded = rgb, filter = '';
    if (typeof CompressionStream==='function') {
      const stream = new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'));
      encoded = new Uint8Array(await new Response(stream).arrayBuffer());
      filter = ' /Filter /FlateDecode';
    }
    const f = n => Number(n.toFixed(3));
    let marks = '0.3 w 0.35 G\n';
    for (let dx of [-1,1]) for (let dy of [-1,1]){
      const a=dx<0?x:x+w, b=dy<0?y:y+h;
      marks += [f(a+4*dx),f(b),'m',f(a+14*dx),f(b),'l S',
                f(a),f(b+4*dy),'m',f(a),f(b+14*dy),'l S'].join(' ')+'\n';
    }
    const commands = 'q '+[w,0,0,h,f(x),f(y)].join(' ')+' cm /Art Do Q\n'+marks;
    const parts = [], offsets = [0];
    let size = 0;
    const add = chunk => {
      const bytes = typeof chunk==='string' ? new TextEncoder().encode(chunk) : chunk;
      parts.push(bytes); size+=bytes.length;
    };
    function object(n,content){
      offsets[n]=size;
      add(n+' 0 obj\n');
      for (const piece of content) add(piece);
      add('\nendobj\n');
    }
    add('%PDF-1.4\n'); add(new Uint8Array([37,238,237,236,235,10]));
    object(1,['<< /Type /Catalog /Pages 2 0 R >>']);
    object(2,['<< /Type /Pages /Kids [3 0 R] /Count 1 >>']);
    object(3,['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+width+' '+height+'] /Resources << /XObject << /Art 4 0 R >> >> /Contents 5 0 R >>']);
    object(4,['<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Interpolate false'+filter+' /Length '+encoded.length+
      ' >>\nstream\n',encoded,'\nendstream']);
    object(5,['<< /Length '+commands.length+' >>\nstream\n', commands, 'endstream']);
    const start=size;
    add('xref\n0 6\n0000000000 65535 f \n');
    for (const off of offsets.slice(1)) add(String(off).padStart(10,'0')+' 00000 n \n');
    add('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
    return new Blob(parts,{type:'application/pdf'});
  }
  return {maxBytes, defaultText, checkText, checksum, inspectPng, atPrintSize, sheet, pdf};
})();
if (typeof module !== 'undefined') module.exports=CardModel;
