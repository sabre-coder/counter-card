// Counter Card · printable artwork
'use strict';
const printCard = (() => {
  const palettes = {
    citrus:['#fff6de','#18382d','#c94d28','#f58c32','#426a4b'],
    berry:['#fff3ee','#4b1d33','#93304d','#e56071','#436459'],
    ink:['#ffffff','#131313','#161616','#ffffff','#242424']
  };
  const serif = 'Georgia, "Times New Roman", serif';
  const sans = '"Helvetica Neue", Arial, sans-serif';
  function card(canvas, data) {
    const {two,palette,title,name,footer,codes,labels,demo} = data;
    const [paper,ink,edge,orange,leaf] = palettes[palette];
    const W = two ? 2100 : 1500, H = two ? 1500 : 2100, cx=W/2;
    if (canvas.width!==W || canvas.height!==H) { canvas.width=W; canvas.height=H; }
    const c=canvas.getContext('2d',{alpha:false});
    const warnings=[];
    c.fillStyle=paper; c.fillRect(0,0,W,H);
    c.lineJoin='round'; c.lineCap='round';
    function stroke(path,color,size) {
      c.lineWidth=size; c.strokeStyle=color; c.stroke(path);
    }
    function draw(path,color){ c.fillStyle=color; c.fill(path); }
    function frame(x,y,w,h,r,color,size) {
      const p=new Path2D(); p.roundRect(x,y,w,h,r); stroke(p,color,size);
    }
    function text(row,txt,x,y,width,font,weight,size,smallest,color,spacing=0) {
      c.save();
      c.textAlign='center'; c.textBaseline='middle';
      c.letterSpacing=spacing+'px';
      const word = n => {c.font=weight+' '+n+'px '+font;};
      word(size);
      function measure(){
        const m=c.measureText(txt);
        return Math.max(m.width,Math.max(0,m.actualBoundingBoxLeft,m.actualBoundingBoxRight)*2);
      }
      while (measure()>width && size>smallest){ size--; word(size); }
      if (measure()>width) warnings.push(row);
      c.fillStyle=color;
      c.fillText(txt,x,y,width);
      c.restore();
    }
    function star(x,y,s) {
      c.save(); c.translate(x,y); c.scale(s,s);
      draw(new Path2D('M 0 -32 Q 3 -3 24 0 Q 3 3 0 32 Q -3 3 -24 0 Q -3 -3 0 -32Z'),edge);
      c.restore();
    }
    function dot(x,y,r,col){ const p=new Path2D(); p.arc(x,y,r,0,2*Math.PI); draw(p,col); }
    function fruit(x,y,scale,flip=1) {
      c.save(); c.translate(x,y); c.scale(scale*flip,scale); c.rotate(-0.23);
      const round=new Path2D('M 1 -42 C 78 -54 79 63 3 65 C -73 66 -80 -50 1 -42Z');
      draw(round,orange); stroke(round,edge,4);
      const stem=new Path2D('M -2 -36 Q 8 -70 32 -76');
      stroke(stem,ink,5);
      const l=new Path2D('M 9 -61 Q -30 -112 -77 -83 Q -50 -40 9 -61 Z');
      draw(l,leaf);
      stroke(new Path2D('M 5 -61 L -44 -77'),paper,3);
      const l2=new Path2D('M 15 -65 Q 38 -107 73 -105 Q 66 -66 15 -65Z');
      draw(l2,leaf);
      for (const [a,b] of [[-32,-19],[-39,-4],[-22,-12],[26,30],[16,40],[33,21]]) dot(a,b,3,edge);
      stroke(new Path2D('M -10 -37 Q 0 -32 11 -38'),edge,4);
      c.restore();
    }
    function rule(y,len) {
      const p=new Path2D();
      p.moveTo(cx-len,y); p.lineTo(cx-47,y); p.moveTo(cx+47,y); p.lineTo(cx+len,y);
      stroke(p,edge,3); star(cx,y,.78);
    }
    function scallop(x,y) {
      const path=new Path2D();
      path.moveTo(x-52,y-6);
      for(let i=0;i<4;i++) path.bezierCurveTo(x-52+26*i,y+9,x-26+26*i,y+9,x-26+26*i,y-6);
      stroke(path,edge,5);
    }
    frame(45,45,W-90,H-90,94,ink,6); frame(64,64,W-128,H-128,77,edge,3);
    const top=two?172:228;
    for (const dir of [-1,1]) {
      const px=dir<0?(two?238:218):W-(two?238:218);
      fruit(px,top+16,two?.92:1.07,-dir);
      star(px-dir*90,top-63,.67);
      star(px-dir*107,top+4,.38);
    }
    text('name',name,cx,top,two?1190:784,serif,'italic bold',two?88:102,46,edge);
    text('title',title,cx,two?319:460,two?1630:1280,serif,'bold',two?137:156,68,ink);
    if (!two) rule(602,421);
    const bodyY=two?434:695, side=two?772:1050, size=two?540:740;
    for(let i=0; i<(two?2:1);i++){
      const x=two?(i===0?598:1502):cx, y=bodyY;
      const p=new Path2D();
      p.roundRect(x-side/2,y,side,side,38);
      draw(p,'white'); stroke(p,ink,5);
      const pad=(side-size)/2;
      if(codes[i]){
        c.imageSmoothingEnabled=false;
        c.drawImage(codes[i],x-size/2,y+pad,size,size);
      } else {
        c.save();
        c.setLineDash([15,15]);
        frame(x-size/2,y+pad,size,size,32,leaf,4);
        c.restore();
        text('placeholder','Add a QR image',x,y+side/2,size-60,sans,'bold',52,34,leaf);
      }
      text(i?'second':'first',labels[i],x,y+side+(two?71:82),two?808:1250,sans,'bold',two?59:66,38,ink);
    }
    if (two) {
      star(cx,772,.92); star(cx,838,.45);
    } else {
      for (const offset of [-606,606]) {
        for (let row=0;row<4;row++) star(cx+offset,bodyY+170+239*row,row%2?.48:.72);
      }
    }
    const fy=two?1375:1950;
    if (footer || demo) {
      text('footer',demo?'Sample only · example.org':footer,cx,fy,two?1440:975,serif,'italic',two?58:55,34,edge);
      scallop(two?211:194,fy); scallop(W-(two?211:194),fy);
    } else rule(fy,two?550:390);
    canvas.setAttribute('aria-label',[demo?'Sample':'Print preview',name,title,...labels,
      demo?'Sample only':footer,two?'Landscape, two codes':'Portrait, one code'].filter(Boolean).join('. '));
    return warnings;
  }
  return card;
})();
