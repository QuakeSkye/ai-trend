// Shared public and private article viewer. Scale 1 means fit-to-viewport.
const imgLightbox = document.getElementById('imgLightbox');
const lbStage = document.getElementById('lbStage');
const lbImg = document.getElementById('lbImg');
const lbUI = id => document.getElementById('lb' + id);
const lbPointers = new Map();
let lbItems = [], lbIndex = 0, lbScale = 1, lbTrigger = null;
let lbX = 0, lbY = 0, lbOrigin = null, lbDrag = null, lbTap = null, lbSequence = 0;
const lbMotion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches && lbImg.animate;
const lbBound = (n, extent) => Math.max(-extent, Math.min(extent,n));

function lbLayout() {
  const w = lbStage.clientWidth, h = lbStage.clientHeight;
  const tools = lbUI('Tools').getBoundingClientRect();
  const margin = w <= 700 ? 8 : 18;
  const top = w <= 700 ? lbUI('Close').getBoundingClientRect().bottom + 8 : margin;
  const height = Math.max(20, tools.top - top - 10);
  const ratio = Math.min((w - 2*margin) / lbImg.naturalWidth, height / lbImg.naturalHeight);
  const iw = lbImg.naturalWidth * ratio, ih = lbImg.naturalHeight * ratio;
  Object.assign(lbImg.style, {
    width:iw+'px',height:ih+'px',left:(w-iw)/2+'px',top:(top+(height-ih)/2)+'px'
  });
  lbOrigin = {x:w/2, y:top+height/2, iw, ih, w, h};
}

function lbDraw() {
  if (!lbOrigin) return;
  const {iw,ih,w,h}=lbOrigin;
  lbX = lbBound(lbX, Math.max(0,(iw*lbScale-w)/2 + (lbScale>1?52:0)));
  lbY = lbBound(lbY, Math.max(0,(ih*lbScale-h)/2 + (lbScale>1?110:0)));
  lbImg.style.transform = 'translate3d('+lbX+'px,'+lbY+'px,0) scale('+lbScale+')';
  lbImg.classList.toggle('is-zoomed',lbScale>1);
  lbUI('ZoomReset').textContent = Math.round(lbScale*100)+'%';
  lbUI('ZoomOut').disabled = lbScale<=0.5;
  lbUI('ZoomIn').disabled = lbScale>=6;
}

function applyLightboxZoom(nextScale, x, y) {
  if (!lbOrigin) return;
  const scale = Math.max(.5, Math.min(6,nextScale));
  const factor = scale/lbScale;
  lbX = lbX*factor + ((x??lbOrigin.x)-lbOrigin.x)*(1-factor);
  lbY = lbY*factor + ((y??lbOrigin.y)-lbOrigin.y)*(1-factor);
  lbScale = scale;
  if (scale<=1) lbX=lbY=0;
  lbDraw();
}

function lbStopAnimation() {
  for (const anim of lbImg.getAnimations()) anim.cancel();
}

function lbThumb() {
  const thumb = lbTrigger?.querySelector('img')?.getBoundingClientRect();
  if (!thumb?.width || !lbOrigin || lbItems[lbIndex].src !== lbTrigger.dataset.zoomSrc) return {opacity:0};
  const dx=thumb.left+thumb.width/2-lbOrigin.x, dy=thumb.top+thumb.height/2-lbOrigin.y;
  return {transform:'translate('+dx+'px,'+dy+'px) scale('+thumb.width/lbOrigin.iw+','+thumb.height/lbOrigin.ih+')',opacity:.85};
}

async function renderLightboxSlide(opening=false) {
  const seq = ++lbSequence;
  const item = lbItems[lbIndex];
  lbStopAnimation();
  lbPointers.clear();
  lbOrigin=lbTap=lbDrag=null;
  lbScale=1; lbX=lbY=0;
  lbImg.hidden=true;
  const status=lbUI('Status');
  status.hidden=true;
  const loading=setTimeout(()=>{ if (seq===lbSequence){status.textContent='图片加载中…'; status.hidden=false;} },300);
  lbImg.alt=item.alt || item.caption || '原文配图';
  lbUI('Caption').textContent=item.caption || '';
  lbUI('OpenRaw').href=item.src;
  lbUI('Count').textContent=(lbIndex+1)+' / '+lbItems.length;
  for(const id of ['Count','Prev','Next']) lbUI(id).hidden=lbItems.length===1;
  lbUI('Prev').disabled=lbIndex===0;
  lbUI('Next').disabled=lbIndex===lbItems.length-1;
  lbImg.src=item.src;
  try {
    await lbImg.decode();
    if(seq!==lbSequence) return;
    status.hidden=true;
    lbLayout(); lbDraw();
    lbImg.hidden=false;
    if(lbMotion()) lbImg.animate([opening ? lbThumb() : {opacity:0,transform:'scale(.985)'},{transform:lbImg.style.transform,opacity:1}],
      {duration:opening?330:170,easing:'cubic-bezier(.2,.78,.2,1)'});
  } catch {
    if(seq===lbSequence){status.textContent='图片未能加载，可打开原图查看';status.hidden=false;}
  } finally { clearTimeout(loading); }
}

function openLightbox(items,index=0,triggerEl=null) {
  if (!items?.length || imgLightbox.open) return;
  lbItems=items; lbIndex=Math.min(items.length-1,Math.max(0,index)); lbTrigger=triggerEl;
  imgLightbox.showModal();
  lbUI('Close').focus({preventScroll:true});
  renderLightboxSlide(true);
}

function closeLightbox() {
  if (!imgLightbox.open || imgLightbox.classList.contains('exiting')) return;
  ++lbSequence;
  imgLightbox.classList.add('exiting');
  const finish=()=>{
    imgLightbox.close();
    imgLightbox.classList.remove('exiting');
    lbImg.removeAttribute('src');
    if(lbTrigger?.isConnected) lbTrigger.focus({preventScroll:true});
    lbTrigger=lbOrigin=lbDrag=lbTap=null;
    lbPointers.clear();
    lbItems=[];
  };
  if(lbMotion() && lbOrigin) {
    lbStopAnimation();
    lbImg.animate([{transform:lbImg.style.transform,opacity:1},lbThumb()],{duration:185,easing:'ease-in',fill:'forwards'}).finished.then(finish,finish);
  } else finish();
}

function lbStep(delta) {
  const next=lbIndex+delta;
  if(next<0 || next>=lbItems.length || imgLightbox.classList.contains('exiting')) return;
  lbIndex=next;
  renderLightboxSlide();
}
lbUI('Prev').onclick=()=>lbStep(-1);
lbUI('Next').onclick=()=>lbStep(1);
lbUI('ZoomOut').onclick=()=>applyLightboxZoom(lbScale-.25);
lbUI('ZoomIn').onclick=()=>applyLightboxZoom(lbScale+.25);
lbUI('ZoomReset').onclick=()=>applyLightboxZoom(1);
lbUI('Close').onclick=closeLightbox;
imgLightbox.oncancel=e=>{e.preventDefault();closeLightbox()};
imgLightbox.addEventListener('keydown',e=>{
  const actions={Escape:closeLightbox,ArrowLeft:()=>lbStep(-1),ArrowRight:()=>lbStep(1),
    '+':lbUI('ZoomIn').onclick,'=':lbUI('ZoomIn').onclick,'-':lbUI('ZoomOut').onclick,'0':lbUI('ZoomReset').onclick};
  if(!Object.hasOwn(actions,e.key) || e.ctrlKey || e.metaKey) return;
  e.stopPropagation(); e.preventDefault(); actions[e.key]();
});
lbStage.addEventListener('wheel',e=>{
  e.preventDefault();
  if (!lbOrigin || imgLightbox.classList.contains('exiting')) return;
  lbStopAnimation();
  applyLightboxZoom(lbScale*Math.exp(-lbBound(e.deltaY*(e.deltaMode?16:1),150)*.0025),e.clientX,e.clientY);
},{passive:false});

function lbGesture() {
  const [a,b]=lbPointers.values();
  if (!a) return null;
  return {x:b?(a.x+b.x)/2:a.x,y:b?(a.y+b.y)/2:a.y,
    distance:b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):0};
}
lbStage.onpointerdown=e=>{
  if (e.button!==0 || lbPointers.size>=2 || imgLightbox.classList.contains('exiting')) return;
  lbStage.setPointerCapture(e.pointerId);
  lbStopAnimation();
  lbPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  lbDrag={...lbGesture(),target:e.target,pinch:lbPointers.size>1,moved:lbPointers.size>1};
};
lbStage.onpointermove=e=>{
  if(!lbPointers.has(e.pointerId) || !lbOrigin) return;
  const before=lbGesture();
  lbPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const after=lbGesture();
  if(Math.hypot(after.x-lbDrag.x,after.y-lbDrag.y)>5) lbDrag.moved=true;
  if(before.distance) applyLightboxZoom(lbScale*after.distance/before.distance,before.x,before.y);
  if(lbScale>1){lbX+=after.x-before.x;lbY+=after.y-before.y;lbDraw();}
};
lbStage.onpointerup=e=>{
  if(!lbPointers.delete(e.pointerId) || lbPointers.size || !lbDrag) return;
  const {target,moved,pinch,x,y}=lbDrag;
  lbDrag=null;
  if(moved){
    lbTap=null;
    const dx=e.clientX-x,dy=e.clientY-y;
    if(!pinch && lbScale===1 && e.isPrimary && Math.abs(dx)>65 && Math.abs(dx)>2*Math.abs(dy)) lbStep(dx<0?1:-1);
    return;
  }
  if(target===lbStage){closeLightbox();return;}
  if(target!==lbImg) return;
  const now=performance.now();
  if(lbTap && now-lbTap.time<340 && Math.hypot(lbTap.x-x,lbTap.y-y)<24){
    applyLightboxZoom(lbScale>1?1:2.5,x,y); lbTap=null;
  } else lbTap={time:now,x,y};
};
lbStage.onpointercancel=()=>{lbPointers.clear();lbDrag=lbTap=null};
new ResizeObserver(()=>{if(imgLightbox.open && lbOrigin){lbLayout();lbDraw();}}).observe(lbStage);
document.addEventListener('click',e=>{
  const selector='.article-fig:not(.img-err) .fig-zoom-btn';
  const btn=e.target.closest?.(selector);
  if(!btn) return;
  e.preventDefault();
  const container=btn.closest('#readerScroll') || btn.closest('.readmore') || document;
  const items=[...container.querySelectorAll(selector)].map(button=>{
    const img=button.querySelector('img');
    return {button,src:button.dataset.zoomSrc || img?.currentSrc || img?.src,
      alt:img?.alt,caption:button.dataset.zoomCaption || button.closest('figure')?.querySelector('figcaption')?.textContent};
  }).filter(item=>item.src);
  const idx=items.findIndex(item=>item.button===btn);
  if(idx!==-1) openLightbox(items,idx,btn);
});
