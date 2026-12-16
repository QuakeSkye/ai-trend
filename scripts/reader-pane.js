// Shared by both readers. Store a ratio, and clamp the two columns independently.
const splitHandle = q('#splitHandle');
const splitKey = 'study-reader-split-v1';
let splitRatio = .44;
try {
  const last = Number(localStorage.getItem(splitKey));
  if (last > 0 && last < 1) splitRatio = last;
} catch {}
let draggingPane = false;
let paneArticle = null;
let refreshingList = false;
const saveControl = q('#readerSave');

function sizePanels(desired, persist = false) {
  const total = document.documentElement.clientWidth;
  const min = 390, max = Math.max(min, total - 460);
  const width = Math.round(Math.max(min, Math.min(max, desired ?? total * splitRatio)));
  // Keep the current paragraph at the same height during line reflow.
  const bounds = readerScroll.getBoundingClientRect();
  const anchor = reader.open && readerScroll.scrollTop > 0 && document.body.classList.contains('split-reading')
    ? document.elementFromPoint(bounds.left+bounds.width/2,bounds.top+44)?.closest('p,li,tr,figure,h2,h3') : null;
  const before=anchor?.getBoundingClientRect().top;
  document.body.style.setProperty('--list-width', width + 'px');
  if(anchor && readerScroll.contains(anchor)) readerScroll.scrollTop+=anchor.getBoundingClientRect().top-before;
  for(const [key,value] of Object.entries({min,max,now:width}))splitHandle.setAttribute('aria-value'+key,String(value));
  splitHandle.setAttribute('aria-valuetext','左栏 ' + Math.round(100*width/total) + '%');
  if (persist) {
    splitRatio = width / total;
    try { localStorage.setItem(splitKey, String(splitRatio)) } catch {}
  }
}
sizePanels();
window.addEventListener('resize',()=>sizePanels());
splitHandle.addEventListener('pointerdown',e=>{
  if(!e.isPrimary || e.button!==0)return;
  draggingPane=true;
  splitHandle.setPointerCapture(e.pointerId);
  document.body.classList.add('sizing-panes');
});
splitHandle.addEventListener('pointermove',e=>{
  if(draggingPane && splitHandle.hasPointerCapture(e.pointerId))sizePanels(e.clientX);
});
splitHandle.addEventListener('lostpointercapture',()=>{
  if(!draggingPane)return;
  draggingPane=false;
  document.body.classList.remove('sizing-panes');
  sizePanels(Number(splitHandle.getAttribute('aria-valuenow')),true);
});
splitHandle.ondblclick=()=>sizePanels(document.documentElement.clientWidth*.44,true);
splitHandle.onkeydown=e=>{
  const delta=e.shiftKey?80:20;
  const now=Number(splitHandle.getAttribute('aria-valuenow'));
  const steps={ArrowLeft:now-delta,ArrowRight:now+delta,Home:0,End:innerWidth,Enter:document.documentElement.clientWidth*.44};
  if(Object.hasOwn(steps,e.key)){e.preventDefault();sizePanels(steps[e.key],true)}
};
function reflectReaderSave(){
  if(!paneArticle)return;
  const active=state.news[paneArticle.id]===1;
  saveControl.setAttribute('aria-pressed', String(active));
  const label=active?'取消收藏':'收藏';
  saveControl.setAttribute('aria-label',label);
  saveControl.title=label;
  saveControl.querySelector('span').textContent=active?'已收藏':'收藏';
}
// A saved story moves between lists. Refresh the left side without rebuilding
// the article, losing the current tab, or closing a mobile modal.
function refreshAfterSave(){
  if(!reader.open || !paneArticle){ render(); return }
  refreshingList=true;
  try { render() } finally { refreshingList=false }
  const card=document.getElementById(paneArticle.id);
  const replacement=card?.querySelector('.open-reading');
  if(replacement){
    readingFrom=replacement;
    readingFrom.setAttribute('aria-expanded','true');
  }
  reflectReaderSave();
}
saveControl.onclick=()=>{
  if(!paneArticle)return;
  const id=paneArticle.id;
  changeNewsState(id,state.news[id]===1?0:1);
};
