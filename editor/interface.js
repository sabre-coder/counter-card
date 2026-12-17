'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const select=name=>document.querySelector('input[name="'+name+'"]:checked').value;
  const defaults=CardModel.defaultText;
  const limits={name:28,title:34,first:36,second:36,footer:47};
  const fields=Object.keys(limits), canvas=$('card');
  const empty=()=>({image:null, stamp:null, pending:false, issue:'', failed:false});
  let uploads=[empty(),empty()];
  let ready=false, busy=false, sampleReady=false, current;
  function release(index){
    uploads[index].image?.close();
    uploads[index]=empty();
  }
  function update(){
    const two=select('layout')==='two';
    const active=uploads.slice(0,two?2:1);
    const sample=sampleReady && active.every(s=>!s.image&&!s.pending&&!s.failed) &&
      fields.every(k=>k==='second'&&!two || $(k).value===(k==='title'&&two?'Menu & studio':defaults[k]));
    const data={palette:select('palette'),two,demo:sample};
    const errors=[];
    for(const k of fields) {
      $(k).removeAttribute('aria-invalid');
      if(k==='second'&&!two) continue;
      try{
        data[k]=CardModel.checkText($(k).value,limits[k],k==='footer');
        if ((k==='first'||k==='second') && active.some(s=>s.image) && /example\.org/i.test(data[k]))
          throw Error('Replace the example destination with your own label.');
      }catch(e){errors.push([k,e.message]);data[k]='';}
    }
    if(two && data.first && data.second && data.first.toLowerCase()===data.second.toLowerCase()) {
      errors.push(['second','Give the two codes distinct labels.']);
    }
    if (sample) data.footer='Sample only · example.org';
    data.codes=active.map((s,i)=>sample?$('sample'+(i+1)):s.image);
    data.labels=two?[data.first,data.second]:[data.first];
    canvas.classList.toggle('wide',two);
    const long=printCard(canvas,data);
    for(const id of long) errors.push([id,'Shorten the highlighted text so it fits.']);
    for(const [k] of errors) $(k).setAttribute('aria-invalid','true');
    $('size').textContent=two?'7 × 5 in · Landscape':'5 × 7 in · Portrait';
    $('caption1').textContent=two?'Left QR image':'QR image';
    $('label1').textContent=two?'Left destination or recipient':'Destination or recipient';
    for(const id of ['slot2','licenceNote','paidLine','termsBottom']) $(id).hidden=!two;
    for(const [i,s] of uploads.entries()){
      const el=$('fileMessage'+(i+1));
      el.textContent=s.pending?'Checking PNG…':s.issue;
      el.classList.toggle('error',s.failed);
      $('file'+(i+1)).setAttribute('aria-invalid',String(s.failed));
    }
    const all=active.every(s=>s.image && !s.pending && !s.failed);
    const duplicate=two && all && active[0].stamp===active[1].stamp;
    ready=sample || (all&&!duplicate&&!errors.length);
    $('approvals').hidden=sample||!ready;
    let message;
    if (active.some(s=>s.pending)) message='Checking your image…';
    else if (active.some(s=>s.failed)) message='Replace the marked image before saving.';
    else if (duplicate) message='Both images look the same. Choose two different QR images.';
    else if (sample) message='Free sample · The '+(two?'codes lead':'code leads')+' to example.org. Add your own image'+(two?'s':'')+' to replace the sample footer.';
    else if (!all) message=two?'Choose two public QR images to finish the sign.':'Choose a public QR image to finish the sign.';
    else if (errors.length) message=errors[0][1];
    else message='Check the preview, then scan a test print before displaying your sign.';
    $('status').textContent=message;
    $('status').classList.toggle('error',!!duplicate||active.some(s=>s.failed)||!!(all&&errors.length));
    current=data;
    toggle();
  }
  function authorised(){
    return ready && (current.demo || ($('approved').checked && (!current.two || $('paid').checked)));
  }
  function toggle(){
    for (const id of ['pdf','png']) $(id).disabled=busy || !authorised();
  }
  function edited(){
    $('approved').checked=false;
    $('result').textContent='';
    update();
  }
  function fingerprint(bitmap){
    const c=document.createElement('canvas');
    c.width=c.height=192;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,192,192);
    ctx.drawImage(bitmap,0,0,192,192);
    const {data}=ctx.getImageData(0,0,192,192);
    let light=0,dark=0;
    for(let i=0;i<data.length;i+=4){
      const v=.213*data[i]+.715*data[i+1]+.072*data[i+2];
      if(v>=204) light++;
      if(v<=80) dark++;
    }
    if (dark<900 || light<900) throw Error('Choose a clearly contrasting dark code on white.');
    return CardModel.checksum(data);
  }
  async function read(i){
    release(i);
    const state=uploads[i], file=$('file'+(i+1)).files[0];
    const id=i===0?'first':'second';
    if($(id).value===defaults[id]) $(id).value='';
    if(!file) {edited();return;}
    state.pending=true;
    edited();
    let bitmap;
    try {
      if(file.size>CardModel.maxBytes) throw Error('Use a PNG up to 4 MiB.');
      const parsed=CardModel.inspectPng(new Uint8Array(await file.arrayBuffer()));
      if(state!==uploads[i]) return;
      try { bitmap=await createImageBitmap(parsed.image); }
      catch { throw Error('Cannot open this PNG. Try another export.'); }
      if(state!==uploads[i]) return;
      state.stamp=fingerprint(bitmap);
      state.image=bitmap;
      bitmap=null;
      state.issue=parsed.width+' × '+parsed.width+' px · Check the destination by scanning.';
    } catch(e){
      state.failed=true;
      state.issue=e.message;
    } finally {
      bitmap?.close();
      state.pending=false;
      if(state===uploads[i]) edited();
    }
  }
  function reset(){
    for(let i=0;i<2;i++){ release(i); $('file'+(i+1)).value=''; }
    for(const k of fields) $(k).value=defaults[k];
    for(const group of ['layout','palette']) document.querySelector('input[name="'+group+'"]').checked=true;
    $('paid').checked=false;$('paper').selectedIndex=0;
    edited();
  }
  async function download(type){
    if (busy || !authorised()) return;
    busy=true;
    toggle();
    const output=$('result');
    output.classList.remove('error');
    output.textContent='Preparing '+type.toUpperCase()+'…';
    const version=current;
    const format=$('paper').value;
    try {
      let blob;
      if (type==='png'){
        const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
        blob=CardModel.atPrintSize(new Uint8Array(await png.arrayBuffer()));
      } else {
        blob=await CardModel.pdf(canvas,format);
      }
      if (current!==version || !authorised() || (type==='pdf' && format!==$('paper').value)) {
        output.textContent='Settings changed. Review the new preview before saving.';
        return;
      }
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');
      a.href=url;
      a.download='Counter-Card-'+(version.demo?'sample-':'')+(version.two?'duo':'single')+(type==='pdf'?'-'+format:'')+'.'+type;
      document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      output.textContent=type==='pdf'?'Print at 100% on '+format+' paper. Cut at the marks.':'300 ppi PNG prepared. Keep the white space around each code.';
    }catch{
      output.classList.add('error');
      output.textContent='Could not prepare the file. Try a current desktop browser or a smaller PNG.';
    }finally{busy=false;toggle();}
  }
  for(const k of fields) $(k).addEventListener('input',edited);
  for(const input of document.querySelectorAll('input[type=radio]')) input.addEventListener('change',()=>{
    if (input.name==='layout' && current?.demo) $('title').value=input.value==='two'?'Menu & studio':defaults.title;
    edited();
  });
  for(const id of ['approved','paid']) $(id).addEventListener('change',toggle);
  for(const type of ['pdf','png']) $(type).addEventListener('click',()=>download(type));
  for(const i of [0,1]) $('file'+(i+1)).addEventListener('change',()=>read(i));
  $('reset').addEventListener('click',reset);
  for(const id of ['help','tips']) $(id).addEventListener('click',()=>$('instructions').showModal());
  for(const id of ['termsTop','termsBottom','termsFooter']) $(id).addEventListener('click',()=>$('terms').showModal());
  for(const btn of document.querySelectorAll('.close')) btn.addEventListener('click',()=>btn.closest('dialog').close());
  for(const name of ['paid','approved']) $(name).checked=false;
  reset();
  Promise.all([$('sample1').decode(),$('sample2').decode()]).then(()=>{sampleReady=true;update();})
    .catch(()=>{$('status').textContent='The sample is unavailable. Choose a public QR image to begin.';});
})();
