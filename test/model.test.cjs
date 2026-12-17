'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const {createHash} = require('node:crypto');
const model = require('../editor/model.js');
const file = name => fs.readFileSync(path.join(__dirname,'..',name));
const sample=file('art/menu.png');
const demo=file('Counter-Card.html').toString();
const word = n => {let out=Buffer.alloc(4);out.writeUInt32BE(n);return out};
function chunk(name,buf=Buffer.alloc(0)){
  const fields=Buffer.concat([Buffer.from(name),buf]);
  return Buffer.concat([word(buf.length),fields,word(model.checksum(fields))]);
}
function append(...items) {
  return Buffer.concat([sample.subarray(0,33),...items,sample.subarray(33)]);
}
function square(width,height=width){
  const header=chunk('IHDR',Buffer.concat([word(width),word(height),sample.subarray(24,29)]));
  return Buffer.concat([sample.subarray(0,8),header,sample.subarray(33)]);
}
test('checksum agrees with the standard CRC-32 test vector',()=>{
  assert.equal(model.checksum(Buffer.from('123456789')),0xcbf43926);
});
test('static PNG decodes after omitting text, orientation and ancillary profile metadata',async()=>{
  const clean=model.inspectPng(sample);
  const dirty=model.inspectPng(append(chunk('tEXt',Buffer.from('credit\0private')),chunk('eXIf',word(0)),chunk('iCCP',word(0))));
  assert.equal(clean.width,390);
  assert.deepEqual(await clean.image.arrayBuffer(),await dirty.image.arrayBuffer());
});
test('refuses forged image data, a damaged check and excess bytes',()=>{
  const damaged=Buffer.from(sample);damaged[77]^=2;
  for(const source of [Buffer.from('<svg/>'),damaged,sample.subarray(0,39),sample.subarray(0,-8),Buffer.concat([sample,word(2)]),Buffer.alloc(model.maxBytes+1)]){
    assert.throws(()=>model.inspectPng(source));
  }
});
test('no animated input, bad critical chunks, duplicate headers or excessive chunk lists',()=>{
  for(const item of ['acTL','fcTL','fdAT','IHDR','BADX']) assert.throws(()=>model.inspectPng(append(chunk(item))));
  assert.throws(()=>model.inspectPng(append(...Array(4096).fill(chunk('tEXt')))));
});
test('constrains dimensions before decode',()=>{
  for(const source of [square(127),square(4097),square(128,129),square(1040000)]) assert.throws(()=>model.inspectPng(source));
  assert.equal(model.inspectPng(square(128)).width,128);
  assert.equal(model.inspectPng(square(4096)).width,4096);
});
test('print pixels unchanged and physical size written exactly once',async()=>{
  const out=Buffer.from(await model.atPrintSize(append(chunk('pHYs',Buffer.alloc(9)))).arrayBuffer());
  assert.equal(out.toString('binary').split('pHYs').length,2);
  assert.equal(out.readUInt32BE(41),11811);
  assert.equal(out.readUInt32BE(45),11811);
  assert.equal(out[49],1);
  assert.deepEqual(await model.inspectPng(out).image.arrayBuffer(),await model.inspectPng(sample).image.arrayBuffer());
});
test('one line, Unicode normalisation and limits',()=>{
  assert.equal(model.checkText('  cafe\u0301 ',4),'café');
  assert.equal(model.checkText('🌳',1),'🌳');
  assert.equal(model.checkText(' ',8,true),'');
  for(const value of ['','too much','\u202eX','x\u2066','a\nb']) assert.throws(()=>model.checkText(value,5));
});
test('centred 5 by 7 image with room for crop marks in both orientations',()=>{
  for(const name of ['A4','Letter']) for(const two of [true,false]){
    const {width,height,x,y,w,h}=model.sheet(name,two);
    assert.equal(x*2+w,width);assert.equal(y*2+h,height);
    assert.ok(Math.min(x,y)>14);assert.equal(w*h,35*72*72);
    assert.equal(w>h,two);
  }
  assert.throws(()=>model.sheet('__proto__',false));
});
async function pdfData(){
  const canvas={width:1,height:1,getContext:()=>({getImageData:()=>({data:[97,211,248,255]})})};
  return Buffer.from(await (await model.pdf(canvas,'Letter')).arrayBuffer());
}
test('exact image bytes and offsets in a standalone PDF',async()=>{
  const pdf=await pdfData(), text=pdf.toString('binary');
  const pointer=Number(text.split('startxref\n')[1].split('\n')[0]);
  assert.equal(text.indexOf('xref\n0 6'),pointer);
  for(const n of [1,2,3,4,5]) {
    assert.equal(Number(text.slice(pointer).split('\n')[2+n].slice(0,10)),text.indexOf(n+' 0 obj'));
  }
  const img=text.slice(text.indexOf('stream\n')+7,text.indexOf('\nendstream'));
  const bytes=Buffer.from(img,'binary');
  assert.deepEqual(text.includes('/FlateDecode')?zlib.inflateSync(bytes):bytes,Buffer.from([97,211,248]));
  assert.doesNotMatch(text,/\/(?:URI|JavaScript|OpenAction|Annots)/);
});
test('single offline script has a matching CSP hash and no external dependencies',()=>{
  const scripts=[...demo.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,1);
  assert.ok(demo.includes("'sha256-"+createHash('sha256').update(scripts[0][1]).digest('base64')+"'"));
  assert.match(demo,/default-src 'none'/);
  assert.doesNotMatch(demo,/(?:src|href)="https?:|fetch\(|navigator\.sendBeacon|XMLHttpRequest|WebSocket|localStorage|sessionStorage|\.innerHTML/);
});
test('licence requests stay outside the sign renderer',()=>{
  const code=file('editor/draw.js').toString();
  for(const id of ['bitcoin','ethereum','menu','studio']) {
    const image=file('art/'+id+'.png').toString('base64');
    assert.equal(demo.split(image).length,2);
    if(id==='bitcoin'||id==='ethereum') assert.ok(demo.split('<dialog id="terms"')[1].split('</dialog>')[0].includes(image));
  }
  assert.doesNotMatch(code,/0xb670|bc1qgr|bitcoin|ethereum|document\.|payment/i);
});
