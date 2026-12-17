// SPDX-License-Identifier: MIT
const {test}=require('node:test');
const assert=require('node:assert/strict');
const gig=require('./poster.js');
const fs=require('node:fs');
const path=require('node:path');

test('Both panels stand upright with their tops touching at the seam',()=>{
  const {width:w,height:h,base,folds}=gig;
  assert.deepEqual([w/300,h/300,base/300],[7,4,1]);
  assert.deepEqual(folds,[300,1500,2700]);
  for(const i of [0,1]){
    const {x,y,angle}=gig.layout(i);
    const project=(a,b)=>[x+Math.round(a*Math.cos(angle)-b*Math.sin(angle)),y+Math.round(a*Math.sin(angle)+b*Math.cos(angle))];
    assert.deepEqual(project(w/2,0),[w/2,folds[1]]);
    assert.deepEqual(project(w/2,h),[w/2,folds[i?0:2]]);
    assert.deepEqual(project(w/2,h+base),[w/2,i?0:3000]);
    for(const [u,v] of [[0,0],[w,0],[0,h+base],[w,h+base]]){
      const [X,Y]=project(u,v);assert.ok(X>=0&&X<=w&&Y>=0&&Y<=3000);
    }
  }
  assert.throws(()=>gig.layout(2));
  assert.ok(h>base);
});

test('Both generated documents have a centred 7 × 10 in PDF with room for trim marks',()=>{
  for(const f of ['Gig-Sign.html','free.html']){
    const src=fs.readFileSync(path.join(__dirname,f),'utf8');
    const helpers=src.match(/<script>([\s\S]*?)\/\/ Counter Card · Gig Sign artwork/)[1];
    const m=require('node:vm').runInNewContext(helpers+'\nCardModel;', {Blob,TextEncoder});
    for (const fmt of ['A4','Letter']){
      const {width,height,w,h,x,y}=m.sheet(fmt,false);
      assert.deepEqual([w/72,h/72],[7,10]);
      assert.ok(Math.abs(x*2+w-width)<0.001&&Math.abs(y*2+h-height)<0.001);
      assert.ok(x>=34&&y>=34);
      assert.ok(x-14>18&&y-14>18);
    }
  }
});
