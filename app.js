'use strict';
(()=>{
const $=(s)=>document.querySelector(s);const $$=(s)=>Array.from(document.querySelectorAll(s));
const stages=[{"name":"目標與日程","start":0},{"name":"生活新聞","start":2},{"name":"霧化原理","start":3},{"name":"恢復進度","start":4},{"name":"任務A","start":5},{"name":"任務B","start":10},{"name":"設計銜接","start":13}];
const slides=$$('.slide');let current=0;let galleryTimer=null;let toastTimer;
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3500);}
stages.forEach((s,i)=>{const b=document.createElement('button');b.className='stage-btn';b.textContent=s.name;b.addEventListener('click',()=>go(s.start));b.dataset.stage=i;$('#stageNav').append(b);});
function stopGallery(){if(galleryTimer){clearInterval(galleryTimer);galleryTimer=null;}$('#galleryAuto').textContent='輪播';$('#galleryAuto').setAttribute('aria-pressed','false');}
function go(index){const n=Math.max(0,Math.min(slides.length-1,index));if(n!==current){document.dispatchEvent(new CustomEvent('lesson:slide',{detail:n}));$$('video').forEach(v=>v.pause());stopGallery();}current=n;slides.forEach((s,i)=>{s.classList.toggle('active',i===n);s.setAttribute('aria-hidden',String(i!==n));});const st=slides[n].dataset.stage;document.body.dataset.lessonStage=st;$$('.stage-btn').forEach(b=>{if(b.dataset.stage===st)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});$('#pageNumber').textContent=String(n+1).padStart(2,'0');$('#pageTitle').textContent=slides[n].dataset.title;$('#prev').disabled=n===0;$('#next').disabled=n===slides.length-1;$('#progress').style.width=((n+1)/slides.length*100)+'%';try{history.replaceState(null,'','#p'+(n+1));}catch(e){}if(matchMedia('(max-width:900px)').matches)window.scrollTo({top:0,behavior:'instant'});}
$('#prev').addEventListener('click',()=>go(current-1));$('#next').addEventListener('click',()=>go(current+1));
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch(e){toast('此瀏覽器未能開啟全螢幕，可使用F11。');}}$('#fullBtn').addEventListener('click',fullscreen);document.addEventListener('fullscreenchange',()=>{$('#fullBtn').textContent=document.fullscreenElement?'離開全螢幕':'全螢幕';});
$('#bTestBtn').addEventListener('click',()=>$('#bTestDialog').showModal());$$('[data-close]').forEach(b=>b.addEventListener('click',()=>$('#'+b.dataset.close).close()));$$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}}));
document.addEventListener('keydown',e=>{if($$('dialog').some(d=>d.open)||/^(INPUT|SELECT|TEXTAREA|VIDEO|BUTTON|A|SUMMARY)$/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='ArrowRight'||e.key==='PageDown'||e.key===' '){e.preventDefault();go(current+1);}else if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();go(current-1);}else if(e.key==='Home'){e.preventDefault();go(0);}else if(e.key==='End'){e.preventDefault();go(slides.length-1);}else if(e.key.toLowerCase()==='f'){e.preventDefault();fullscreen();}});
$$('.reveal-card').forEach(b=>b.addEventListener('click',()=>{const expanded=b.getAttribute('aria-expanded')==='true';b.setAttribute('aria-expanded',String(!expanded));b.querySelector('.answer').hidden=expanded;b.querySelector('.prompt').hidden=!expanded;}));
$$('.reveal-btn').forEach(b=>b.addEventListener('click',()=>{const target=$('#'+b.dataset.answer);target.hidden=!target.hidden;b.setAttribute('aria-expanded',String(!target.hidden));b.textContent=target.hidden?'顯示說明':'收起說明';}));
$('#replay').addEventListener('click',()=>{const v=$('#principleVideo');v.currentTime=0;v.play().catch(()=>toast('請使用影片上的播放按鈕。'));});
const designNames=['直立機箱','雲上浮島城堡','風車小屋','蒸汽火車','石中劍','山水樹景','鯨魚','笑臉小火車','分類帽'];designNames.forEach((n,i)=>{const o=document.createElement('option');o.value=i+1;o.textContent=(i+1)+' · '+n;$('#designSelect').append(o);});
function designChange(){const n=Number($('#designSelect').value);$('#sketchImg').src='assets/sketch-'+n+'.png';$('#sketchImg').alt='設計'+n+'：'+designNames[n-1]+'的學生原草圖';$('#designImg').src='assets/design-'+n+'.png';$('#designImg').alt=designNames[n-1]+'AI外觀示意';document.dispatchEvent(new CustomEvent('lesson:design',{detail:n}));}
$('#designSelect').addEventListener('change',()=>{stopGallery();designChange();});$('#galleryAuto').addEventListener('click',()=>{if(galleryTimer){stopGallery();return;}$('#galleryAuto').textContent='停止輪播';$('#galleryAuto').setAttribute('aria-pressed','true');galleryTimer=setInterval(()=>{$('#designSelect').value=String(Number($('#designSelect').value)%designNames.length+1);designChange();},7000);});


const newsPages=[{title:'新聞導讀',alt:'新聞導讀：加濕器須注意水質與清潔、不隨意添加，以及按需要加濕；新聞標題的毒霧不代表使用水喉水必然致病。'},{title:'用水與清潔',alt:'選水與清潔：本專案使用蒸餾水；換水及清潔水箱，棉芯按要求保養或更換；先斷電再清潔。'},{title:'精油與添加物',alt:'不向本專案水箱加入精油、香水或消毒劑；香味不代表適合吸入。'},{title:'工程設計與控制',alt:'工程設計：水電分隔、模型元件固定、出霧口暢通，DHT11避開水霧直吹；先完成手動開關，再加入自動模式及目標濕度。'}];
$$('[data-news-page]').forEach(b=>b.addEventListener('click',()=>{const n=Number(b.dataset.newsPage);const img=$('#newsPackImg');img.src='assets/news-pack-'+n+'.png';img.alt=newsPages[n-1].alt;$('#newsPackTitle').textContent=newsPages[n-1].title+' · '+n+'／4';$$('[data-news-page]').forEach(p=>p.setAttribute('aria-pressed',String(p===b)));}));
$$('[data-code-focus]').forEach(b=>b.addEventListener('click',()=>{
 const id=b.dataset.codeFocus;$('#'+id+'View').setAttribute('viewBox',b.dataset.viewbox);const box=b.dataset.viewbox.split(' ');['x','y','width','height'].forEach((a,i)=>$('#'+id+'Crop').setAttribute(a,box[i]));
 const peers=$$('[data-code-focus="'+id+'"]');peers.forEach(p=>p.setAttribute('aria-pressed',String(p===b)));
 const li=b.closest('.slide').querySelectorAll('.platform-settings ol>li,.auto-code-summary ol>li');
 const pos=peers.indexOf(b)-1;li.forEach((p,i)=>p.classList.toggle('focus-current',i===pos));
}));
$$('[data-zoom]').forEach(b=>b.addEventListener('click',()=>{const img=$('#'+b.dataset.zoom);$('#zoomImg').src=img.src;$('#zoomImg').alt=img.alt;$('#zoomDialog').showModal();}));
$$('video').forEach(v=>v.addEventListener('error',()=>toast('影片未能播放，請重新整理頁面。')));
function fromHash(){const n=Number((location.hash.match(/^#p(\d+)$/)||[])[1])-1;go(Number.isFinite(n)?n:0);}
window.addEventListener('hashchange',fromHash);fromHash();
})();