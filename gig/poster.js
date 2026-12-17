// Counter Card · Gig Sign artwork.
'use strict';
const Gig = (() => {
  const width=2100, height=1200, base=300;
  const colours = {
    peach:['#fff1d5','#231f26','#f25a36','#8b2c17'],
    tide:['#deeff5','#142842','#396dda','#1c469d'],
    ink:['#fff','#101010','#101010','#101010']
  };
  function layout(i) {
    if (i===0) return {x:0,y:base+height,angle:0};
    if (i===1) return {x:width,y:base+height,angle:Math.PI};
    throw Error('Choose side A or B.');
  }
  const folds=[base,base+height,base+2*height];
  function face(canvas,side,data) {
    const {name,headline,label,scheme,img,sample}=data;
    if(![0,1].includes(side)||!Object.hasOwn(colours,scheme)) throw Error('Unexpected format.');
    const [paper,ink,pop,pen]=colours[scheme];
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    const errors=[];
    c.fillStyle=paper;
    c.fillRect(0,0,width,height);
    c.lineWidth=5;c.lineCap='round';c.lineJoin='round';
    function rect(x,y,w,h,r,fill,outline=null,stroke=5){
      c.beginPath();c.roundRect(x,y,w,h,r);
      if (fill) { c.fillStyle=fill;c.fill(); }
      if (outline) { c.lineWidth=stroke;c.strokeStyle=outline;c.stroke(); }
    }
    function circle(x,y,r,fill,border,size=3){
      c.beginPath();c.arc(x,y,r,0,Math.PI*2);
      if(fill){c.fillStyle=fill;c.fill();}
      if(border){c.lineWidth=size;c.strokeStyle=border;c.stroke();}
    }
    function sparkle(x,y,r,paint) {
      c.save();c.translate(x,y);c.scale(r/50,r/50);
      c.fillStyle=paint;
      c.fill(new Path2D('M0 -60Q6 -7 50 0Q6 7 0 60Q-6 7 -50 0Q-6 -7 0 -60Z'));
      c.restore();
    }
    function text(id,s,x,y,w,style,size,min,tint,spacing=0){
      c.save();c.textAlign='center';c.textBaseline='alphabetic';
      c.letterSpacing=spacing+'px';
      const test=n=>{
        c.font=style.replace('%',n+'px');
        const m=c.measureText(s);
        return {w:Math.max(m.width,2*m.actualBoundingBoxLeft,2*m.actualBoundingBoxRight),h:m.actualBoundingBoxAscent+m.actualBoundingBoxDescent,dy:(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*0.5};
      };
      const maxH={name:115,headline:234,label:105,sample:35,missing:105}[id];
      let m=test(size);
      while(size>min && (m.w>w||m.h>maxH))m=test(--size);
      if(m.w>w||m.h>maxH)errors.push(id);
      c.beginPath();c.rect(x-w/2-2,y-maxH/2-3,w+4,maxH+6);c.clip();
      c.fillStyle=tint;c.fillText(s,x,y+m.dy,w);
      c.restore();
    }
    const sans='bold % "Helvetica Neue", Arial, sans-serif';
    const heavy='bold % Georgia, "Times New Roman", serif';
    const centre=526;
    // A custom record sleeve motif with independent grooves and audio bars.
    rect(44,44,width-88,height-88,64,null,ink,6);
    text('name',name||'Artist name',centre,170,800,sans,89,47,ink);
    const bars=side===0?[31,69,149,96,214,111,165,105,62,91,48,105,38,58,20]:[40,76,45,150,114,88,193,246,140,72,102,64,45,22,19];
    for(const dir of [-1,1]){
      bars.forEach((h,i)=>{
        const tx=centre+dir*(164+17*i);
        rect(tx-5,454-h/2,10,h,5,i%6===3?ink:pop);
      });
    }
    circle(centre,454,178,ink);
    for(const r of [170,158,151,139,128,117,111,99,93,83]){
      circle(centre,454,r,null,scheme==='ink'?paper:'#706674',r%4===0?3:2);
    }
    for(const angle of [.64,Math.PI+.64]) {
      c.beginPath();c.arc(centre,454,131,angle,angle+.75);
      c.strokeStyle=scheme==='ink'?paper:'#f5efe2';c.lineWidth=7;c.stroke();
    }
    circle(centre,454,73,scheme==='ink'?paper:pop);
    circle(centre,454,11,paper,ink,6);
    for(const dir of [-1,1]){
      sparkle(centre+dir*250,dir===-1?285:611,40,ink);
      sparkle(centre+dir*314,dir===-1?266:594,19,pop);
    }
    text('headline',headline||'Scan here',centre,799,817,heavy,222,74,ink,-2);
    rect(centre-340,951,680,5,2,pen);
    text('label',label||'Your destination',centre,1047,823,sans,65,36,pen);
    // Leave a clear margin outside the complete, unmodified image.
    rect(987,90,1020,1020,49,'#fff',ink,5);
    if(img){
      c.imageSmoothingEnabled=false;
      c.drawImage(img,1107,210,780,780);
    }else{
      c.save();c.setLineDash([16,20]);
      rect(1107,210,780,780,35,null,pen,5);c.restore();
      text('missing','Add a QR image',1497,600,690,sans,64,40,pen);
    }
    if(sample){
      rect(1388,1040,218,48,24,ink);
      text('sample','SAMPLE',1497,1064,186,sans,29,23,'#fff',4);
    }
    const title=[sample?'Fictional sample':'Preview','Side '+(side?'B':'A'),name,headline,label,img?'':'No image'].filter(Boolean);
    canvas.setAttribute('aria-label',title.join('. '));
    return errors;
  }
  function flat(canvas,front,back) {
    if(!back)back=front;
    if([front,back].some(img=>img.width!==width||img.height!==height)) throw Error('Incorrect face dimensions.');
    canvas.width=width; canvas.height=(height+base)*2;
    const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    c.fillStyle='white';c.fillRect(0,0,canvas.width,canvas.height);
    for(const [i,source] of [front,back].entries()) {
      const {x,y,angle}=layout(i);
      c.save();c.translate(x,y);c.rotate(angle);c.imageSmoothingEnabled=false;
      c.drawImage(source,0,0);
      c.fillStyle='#383838';c.font='bold 38px Arial, sans-serif';c.textAlign='center';
      c.fillText('FOLD UNDER   /   Tape the two short edges together',width/2,height+95);
      c.font='35px Arial, sans-serif';
      c.fillText('Cut at the corner marks. Fold on the three dashed lines.',width/2,height+164);
      c.restore();
    }
    c.setLineDash([23,14]); c.lineWidth=3; c.strokeStyle='#464646';
    for(const y of folds){c.beginPath();c.moveTo(0,y);c.lineTo(width,y);c.stroke();}
  }
  return {face,flat,layout,width,height,base,folds};
})();
if(typeof module!=='undefined')module.exports=Gig;
