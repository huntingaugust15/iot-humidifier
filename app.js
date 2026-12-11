'use strict';
(()=>{
const $=(s)=>document.querySelector(s);const $$=(s)=>Array.from(document.querySelectorAll(s));
const stages=[{"name":"目標與日程","start":0},{"name":"生活新聞","start":2},{"name":"霧化原理","start":3},{"name":"操作任務","start":4},{"name":"總結與設計","start":14}];
const slides=$$('.slide');let current=0;let galleryTimer=null;let toastTimer;
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3500);}
stages.forEach((s,i)=>{const b=document.createElement('button');b.className='stage-btn';b.textContent=s.name;b.addEventListener('click',()=>go(s.start));b.dataset.stage=i;$('#stageNav').append(b);});
function stopGallery(){if(galleryTimer){clearInterval(galleryTimer);galleryTimer=null;}$('#galleryAuto').textContent='輪播';$('#galleryAuto').setAttribute('aria-pressed','false');}
function go(index){const n=Math.max(0,Math.min(slides.length-1,index));if(n!==current){document.dispatchEvent(new CustomEvent('lesson:slide',{detail:n}));$$('video').forEach(v=>v.pause());stopGallery();}current=n;slides.forEach((s,i)=>{s.classList.toggle('active',i===n);s.setAttribute('aria-hidden',String(i!==n));});const st=slides[n].dataset.stage;document.body.dataset.lessonStage=st;$$('.stage-btn').forEach(b=>{if(b.dataset.stage===st)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});$('#pageNumber').textContent=String(n+1).padStart(2,'0');$('#pageTitle').textContent=slides[n].dataset.title;$('#prev').disabled=n===0;$('#next').disabled=n===slides.length-1;$('#progress').style.width=((n+1)/slides.length*100)+'%';try{history.replaceState(null,'','#p'+(n+1));}catch(e){}if(matchMedia('(max-width:900px)').matches)window.scrollTo({top:0,behavior:'instant'});}
$('#prev').addEventListener('click',()=>go(current-1));$('#next').addEventListener('click',()=>go(current+1));
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch(e){toast('此瀏覽器未能開啟全螢幕，可使用F11。');}}$('#fullBtn').addEventListener('click',fullscreen);document.addEventListener('fullscreenchange',()=>{$('#fullBtn').textContent=document.fullscreenElement?'離開全螢幕':'全螢幕';});
$$('[data-close]').forEach(b=>b.addEventListener('click',()=>$('#'+b.dataset.close).close()));$$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}}));
document.addEventListener('keydown',e=>{if($$('dialog').some(d=>d.open)||/^(INPUT|SELECT|TEXTAREA|VIDEO|BUTTON|A|SUMMARY)$/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='ArrowRight'||e.key==='PageDown'||e.key===' '){e.preventDefault();go(current+1);}else if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();go(current-1);}else if(e.key==='Home'){e.preventDefault();go(0);}else if(e.key==='End'){e.preventDefault();go(slides.length-1);}else if(e.key.toLowerCase()==='f'){e.preventDefault();fullscreen();}});
$$('.reveal-card').forEach(b=>b.addEventListener('click',()=>{const expanded=b.getAttribute('aria-expanded')==='true';b.setAttribute('aria-expanded',String(!expanded));b.querySelector('.answer').hidden=expanded;b.querySelector('.prompt').hidden=!expanded;}));
$$('.reveal-btn').forEach(b=>b.addEventListener('click',()=>{const target=$('#'+b.dataset.answer);target.hidden=!target.hidden;b.setAttribute('aria-expanded',String(!target.hidden));b.textContent=target.hidden?'顯示說明':'收起說明';}));
$('#replay').addEventListener('click',()=>{const v=$('#principleVideo');v.currentTime=0;v.play().catch(()=>toast('請使用影片上的播放按鈕。'));});
const catalog=window.lessonDesignCatalog;
const designNames=catalog.names;
const rememberedDesigns={SC3A:10,SC3B:1};
function selectedClass(){return catalog.classes.find(c=>c.id===$('#classSelect').value)||catalog.classes[0];}
function populateDesigns(){const group=selectedClass();$('#designSelect').replaceChildren();group.designs.forEach((n,i)=>{const o=document.createElement('option');o.value=String(n);o.textContent=(i+1)+' · '+designNames[n-1];$('#designSelect').append(o);});$('#designSelect').value=String(rememberedDesigns[group.id]||group.designs[0]);}
function designChange(){const n=Number($('#designSelect').value),group=selectedClass();rememberedDesigns[group.id]=n;document.body.dataset.designClass=group.id;$('#sketchImg').src='assets/sketch-'+n+'.png';$('#sketchImg').alt=group.name+'：'+designNames[n-1]+'的學生原草圖';$('#designImg').src=catalog.extras[n]?.image||('assets/design-'+n+(n>9?'.jpg':'.png'));const presentation=catalog.extras[n]?.presentation;$('#designImg').style.transform=presentation?'scale('+presentation.scale+')':'';$('#designImg').style.transformOrigin=presentation?.origin||'';$('#designImg').alt=group.name+'：'+designNames[n-1]+'AI外觀預想圖';$('#sketchPanel figcaption').textContent=group.name+' · 學生原草圖';$('#aiPanel figcaption').firstChild.textContent=group.name+' · AI外觀預想圖 ';document.dispatchEvent(new CustomEvent('lesson:design',{detail:n}));}
$('#classSelect').addEventListener('change',()=>{stopGallery();populateDesigns();designChange();});
$('#designSelect').addEventListener('change',()=>{stopGallery();designChange();});
$('#galleryAuto').addEventListener('click',()=>{if(galleryTimer){stopGallery();return;}$('#galleryAuto').textContent='停止輪播';$('#galleryAuto').setAttribute('aria-pressed','true');galleryTimer=setInterval(()=>{const ids=selectedClass().designs,index=ids.indexOf(Number($('#designSelect').value));$('#designSelect').value=String(ids[(index+1)%ids.length]);designChange();},7000);});
populateDesigns();designChange();

$$('[data-zoom]').forEach(b=>b.addEventListener('click',()=>{const img=$('#'+b.dataset.zoom);$('#zoomImg').src=img.src;$('#zoomImg').alt=img.alt;$('#zoomDialog').showModal();}));
$$('video').forEach(v=>v.addEventListener('error',()=>toast('影片未能播放，請重新整理頁面。')));
function fromHash(){const n=Number((location.hash.match(/^#p(\d+)$/)||[])[1])-1;go(Number.isFinite(n)?n:0);}
window.addEventListener('hashchange',fromHash);fromHash();
})();