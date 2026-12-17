'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const buttons=Array.from(document.querySelectorAll('[data-view]'));
  const option=name=>document.querySelector('input[name="'+name+'"]:checked').value;
  const duo=Boolean($('back'));
  const ids=duo?[1,2]:[1];
  const labels={name:'Apricot Trio',action1:'Tip jar',label1:'example.org/tip',action2:'Listen',label2:'example.org/music'};
  const upload=()=>({img:null,stamp:null,pending:false,error:'',info:''});
  const files={1:upload(),2:upload()};
  let sampleReady=false, demo=false, two=false, available=false, busy=false, revision=0;
  const textFields=Object.keys(labels).filter(k=>$(k));
  const visibleFields=()=>textFields.filter(k=>two||!k.endsWith('2'));
  function dispose(i) {
    files[i].img?.close();
    files[i]=upload();
  }
  function flat(){
    Gig.flat($('sheet'),$('front'),two?$('back'):$('front'));
  }
  function view(id){
    if(id==='back'&&!two) id='front';
    if(id==='sheet')flat();
    for(const btn of buttons){
      const target=btn.dataset.view;
      btn.hidden=target==='back'&&!two;
      btn.setAttribute('aria-pressed',String(id===target));
      $(target).hidden=id!==target;
    }
  }
  function selected(){
    return buttons.find(b=>b.getAttribute('aria-pressed')==='true').dataset.view;
  }
  function allowed(){
    return available && (demo||($('checked').checked && (!two||$('paid').checked)));
  }
  function syncButtons(){
    for(const id of ['pdf','png']) $(id).disabled=busy||!allowed();
  }
  function update(show=selected()){
    revision++;
    $('checked').checked=false;
    $('result').textContent='';
    two=duo&&option('layout')==='two';
    if(show!=='sheet')$('sheet').width=1;
    if(duo&&!two)$('back').width=1;
    const active=two?ids:[1];
    const scheme=option('scheme');
    if(duo) {
      for(const k of ['price','slot2','plural','paidLine','termsBottom'])$(k).hidden=!two;
      $('caption1').textContent=two?'Front QR image':'QR image for both sides';
      $('back').hidden=!two;
    }
    demo=sampleReady && active.every(i=>!files[i].img&&!files[i].pending&&!files[i].error) &&
      visibleFields().every(k=>$(k).value===labels[k]);
    const data={}, errors=new Map();
    for(const k of textFields) $(k).removeAttribute('aria-invalid');
    for(const k of visibleFields()){
      try{
        const max=k==='name'?32:k.startsWith('label')?40:24;
        const val=CardModel.checkText($(k).value,max);
        if(!/[\p{Letter}\p{Number}\p{Symbol}]/u.test(val))throw Error('Use a visible label, name or handle.');
        if(/[\u200b\u200e\u200f\ufeff]/u.test(val))throw Error('Remove invisible direction marks.');
        if(!demo && k.startsWith('label') && /example\.org/i.test(val))throw Error('Replace the sample label with your public destination.');
        data[k]=val;
      }catch(e){data[k]='';errors.set(k,e.message);}
    }
    if(two&&data.label1 && data.label2 && data.label1.toLowerCase()===data.label2.toLowerCase())
      errors.set('label2','Use a different destination label for the back.');
    const pending=active.some(i=>files[i].pending),failed=active.some(i=>files[i].error);
    const loaded=active.every(i=>files[i].img);
    const same=two && loaded && files[1].stamp===files[2].stamp;
    for(const i of active){
      const f=files[i], face=$(i===1?'front':'back');
      const message=$('notice'+i);
      $('image'+i).setAttribute('aria-invalid',String(!!f.error));
      message.textContent=f.pending?'Checking image…':f.error||f.info;
      message.classList.toggle('error',!!f.error);
      const tooWide=Gig.face(face,i-1,{scheme,name:data.name,headline:data['action'+i],
        label:data['label'+i],sample:demo,img:demo?$('demo'+i):f.img});
      for(const field of tooWide) {
        const key=field==='headline'?'action'+i:field==='label'?'label'+i:'name';
        errors.set(key,'Shorten the highlighted text to fit the print.');
      }
    }
    for(const key of errors.keys()) {
      const el=$(key);
      if(loaded || (el.value.trim() && el.value!==labels[key])) el.setAttribute('aria-invalid','true');
    }
    available=demo || (loaded&&!failed&&!pending&&!same&&errors.size===0);
    $('approvals').hidden=demo||!available;
    const status=$('status');
    status.classList.toggle('error',failed||!!same||!!(loaded&&errors.size));
    if(pending)status.textContent='Checking your image…';
    else if(failed)status.textContent='Replace the marked PNG before saving.';
    else if(same)status.textContent='Both images look the same. Choose two different codes or repeat one.';
    else if(demo)status.textContent='Free sample · '+(two?'Both codes lead':'The code leads')+' to example.org. Choose your own PNG to replace the sample.';
    else if(!loaded)status.textContent=two?'Add two public QR images, one for each side.':'Add one public QR image to show on both sides.';
    else if(errors.size)status.textContent=errors.values().next().value;
    else status.textContent=two?'Check both sides. Scan each code and confirm its label before saving.':'Both sides repeat this design. Scan the code and confirm its label before saving.';
    view(show);syncButtons();
  }
  function fingerprint(bitmap) {
    const c=document.createElement('canvas');
    c.width=c.height=168;
    const ctx=c.getContext('2d',{alpha:false});
    ctx.fillStyle='white';ctx.fillRect(0,0,168,168);
    ctx.drawImage(bitmap,0,0,168,168);
    const pixels=ctx.getImageData(0,0,168,168).data;
    let dark=0,white=0;
    for(let p=0;p<pixels.length;p+=4){
      const v=pixels[p]*.213+pixels[p+1]*.715+pixels[p+2]*.072;
      if(v<80)dark++;
      if(v>205)white++;
    }
    if(dark<760||white<760)throw Error('Choose a dark QR code on white with clear contrast.');
    return CardModel.checksum(pixels);
  }
  async function choose(i) {
    const file=$('image'+i).files[0];
    dispose(i);
    if(!file){update();return;}
    const state=files[i], label=$('label'+i);
    if(label.value===labels['label'+i])label.value='';
    if($('name').value===labels.name)$('name').value='';
    state.pending=true;
    update(i===1?'front':'back');
    let img;
    try{
      if(file.size>CardModel.maxBytes)throw Error('Choose a square PNG up to 4 MiB.');
      const parsed=CardModel.inspectPng(new Uint8Array(await file.arrayBuffer()));
      if(files[i]!==state)return;
      try{img=await createImageBitmap(parsed.image);}
      catch{throw Error('Cannot read the image. Export it as a new PNG.');}
      if(files[i]!==state)return;
      state.stamp=fingerprint(img);
      state.info=parsed.width+' × '+parsed.width+' px · Scan to confirm the destination.';
      state.img=img;img=null;
    }catch(e){state.error=e.message;}
    finally{
      img?.close();
      state.pending=false;
      if(files[i]===state && (i===1||two))update();
    }
  }
  function reset(){
    for(const i of ids) {dispose(i);$('image'+i).value='';}
    for(const k of textFields) $(k).value=labels[k];
    $('paper').selectedIndex=0;
    if(duo){$('paid').checked=false;document.querySelector('[value=same]').checked=true;}
    document.querySelector('[value=peach]').checked=true;
    update('front');
  }
  async function exportSheet(type) {
    if(busy||!allowed())return;
    const version=revision, paper=$('paper').value;
    const result=$('result');
    busy=true;syncButtons();
    result.classList.remove('error');
    result.textContent='Preparing the sheet…';
    try{
      flat();
      const sheet=$('sheet');
      const file=type==='pdf'?await CardModel.pdf(sheet,paper):
        CardModel.atPrintSize(new Uint8Array(await (await new Promise(done=>sheet.toBlob(done,'image/png'))).arrayBuffer()));
      if(version!==revision||!allowed()||(type==='pdf'&&paper!==$('paper').value)){
        result.textContent='Settings changed. Review the preview and save again.';return;
      }
      const href=URL.createObjectURL(file);
      const a=document.createElement('a');
      a.href=href;
      a.download='Gig-Sign-'+(demo?'sample-':'')+(two?'pair':'repeat')+(type==='pdf'?'-'+paper:'')+'.'+type;
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),30000);
      result.textContent=type==='pdf'?'Print one-sided at 100% on '+paper+'. Cut at the four corner marks.':'Sheet saved · Print at 7 × 10 inches. Trim to the image edges.';
    }catch{
      result.classList.add('error');
      result.textContent='Could not save the sheet. Try a current desktop browser.';
    }finally{busy=false;syncButtons();}
  }
  for(const k of textFields) $(k).addEventListener('input',()=>{
    const showBack=k.endsWith('2')||(k==='name'&&two&&selected()==='back');
    update(showBack?'back':'front');
  });
  for(const i of ids)$('image'+i).addEventListener('change',()=>choose(i));
  for(const btn of buttons)btn.addEventListener('click',()=>view(btn.dataset.view));
  for(const el of document.querySelectorAll('input[type=radio]'))el.addEventListener('change',()=>update(el.name==='layout'?'front':selected()));
  for(const id of ['checked','paid'])$(id)?.addEventListener('change',syncButtons);
  for(const id of ['pdf','png'])$(id).addEventListener('click',()=>exportSheet(id));
  for(const id of ['help','guide'])$(id).addEventListener('click',()=>$('instructions').showModal());
  for(const id of ['offer','termsLink','termsBottom'])$(id)?.addEventListener('click',()=>$('terms').showModal());
  for(const btn of document.querySelectorAll('dialog button.close'))btn.addEventListener('click',()=>btn.closest('dialog').close());
  $('reset').addEventListener('click',reset);
  $('paper').addEventListener('change',()=>{$('result').textContent='';});
  reset();
  Promise.all(ids.map(i=>$('demo'+i).decode())).then(()=>{sampleReady=true;update();})
    .catch(()=>{$('status').textContent='Could not load the sample. Start with a public QR image.';});
})();
