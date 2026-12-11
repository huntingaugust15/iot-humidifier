'use strict';
(()=>{
const $=s=>document.querySelector(s);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let enabled=!motion.matches,explicitChoice=false,raf=null,lastPaint=0;
const layers=[{canvas:$('#designMistCanvas'),img:$('#designImg'),host:$('#designCanvas')},{canvas:$('#zoomMistCanvas'),img:$('#zoomImg'),host:$('#zoomDialog')}];
// Positions are fractions of the original AI image, independent of engineering proposals.
const profiles=[
{emitters:[{x:.363,y:.162}],rise:.29,drift:.012,spread:.026,radius:.015,duration:4.5,count:26},
{emitters:[{x:.50,y:.659}],rise:.28,drift:0,spread:.032,radius:.023,duration:4.6,count:27},
{emitters:[{x:.704,y:.305}],rise:.29,drift:.095,spread:.036,radius:.014,duration:4.8,count:27},
{emitters:[{x:.20,y:.354}],rise:.34,drift:.028,spread:.030,radius:.012,duration:4.8,count:27},
{emitters:[{x:.515,y:.53}],rise:.39,drift:.16,spread:.035,radius:.014,duration:5.0,count:28},
{emitters:[{x:.12,y:.78}],rise:.46,drift:-.045,spread:.043,radius:.018,duration:5.4,count:29},
{emitters:[{x:.36,y:.354}],rise:.34,drift:.004,spread:.025,radius:.012,duration:4.8,count:27},
{emitters:[{x:.355,y:.163}],rise:.25,drift:.018,spread:.030,radius:.014,duration:4.6,count:26},
{emitters:[{x:.25,y:.816,drift:-.09},{x:.375,y:.82,drift:-.04},{x:.50,y:.824,drift:.0},{x:.625,y:.82,drift:.04},{x:.75,y:.816,drift:.09}],rise:.075,drift:0,spread:.035,radius:.022,duration:3.9,count:11,sheet:true}
];

// Flow only the baked mist region; the model and source assets remain stationary.
const flowRegions=[
[[.24,0],[.52,0],[.383,.151],[.348,.151]],
[[.45,.456],[.59,.456],[.56,.59],[.531,.652],[.477,.652],[.43,.55]],
[[.65,0],[.86,0],[.716,.297],[.687,.297]],
[[.12,0],[.34,0],[.213,.338],[.189,.338]],
[[.511,.49],[.538,.49],[.54,.43],[.61,.32],[.73,.13],[.65,.10],[.56,.25],[.52,.38]],
[[.106,.77],[.14,.755],[.165,.59],[.155,.48],[.20,.20],[.17,0],[0,0],[0,.47],[.07,.65]],
[[.29,0],[.49,0],[.374,.354],[.348,.354]],
[[.28,0],[.48,0],[.385,.147],[.34,.147]],
[[.205,.805],[.34,.803],[.49,.805],[.65,.802],[.79,.793],[.80,.82],[.73,.84],[.62,.845],[.49,.842],[.35,.84],[.22,.828]]
];
function flowingMist(layer,number,m,t){
 const poly=flowRegions[number-1];if(!poly)return;
 const key=[number,m.w,m.h,m.dpr].join(':');
 if(layer.flowKey!==key){
  layer.flowKey=key;layer.flow=document.createElement('canvas');layer.mask=document.createElement('canvas');
  for(const c of [layer.flow,layer.mask]){c.width=layer.canvas.width;c.height=layer.canvas.height;}
  const mask=layer.mask.getContext('2d');mask.setTransform(m.dpr,0,0,m.dpr,0,0);mask.filter='blur('+Math.max(.7,m.iw*.0025)+'px)';mask.beginPath();poly.forEach(([x,y],i)=>{const px=m.left+x*m.iw,py=m.top+y*m.ih;i?mask.lineTo(px,py):mask.moveTo(px,py);});mask.closePath();mask.fillStyle='#fff';mask.fill();
 }
 const flow=layer.flow.getContext('2d');flow.setTransform(1,0,0,1,0,0);flow.clearRect(0,0,layer.flow.width,layer.flow.height);flow.setTransform(m.dpr,0,0,m.dpr,0,0);
 const top=Math.min(...poly.map(p=>p[1])),bottom=Math.max(...poly.map(p=>p[1]));const sw=layer.img.naturalWidth,sh=layer.img.naturalHeight,band=1.5;
 for(let y=top*m.ih;y<bottom*m.ih;y+=band){
  const n=y/m.ih,progress=Math.max(0,Math.min(1,(bottom-n)/(bottom-top))),strength=Math.sin(progress*Math.PI*.72);
  const dx=(Math.sin(n*27-t*2.7)+.35*Math.sin(n*51-t*1.8))*m.iw*(number===9?.008:.014)*strength;
  const dy=(Math.sin(t*1.6-n*18)+.45*Math.sin(t*2.3+n*31))*m.ih*(number===9?.007:.021)*strength;
  const sy=Math.max(0,Math.min(sh-band*sh/m.ih,(y+dy)*sh/m.ih));
  flow.drawImage(layer.img,0,sy,sw,Math.min(band,bottom*m.ih-y)*sh/m.ih,m.left+dx,m.top+y,m.iw,Math.min(band,bottom*m.ih-y)+.4);
 }
 flow.setTransform(1,0,0,1,0,0);flow.globalCompositeOperation='destination-in';flow.drawImage(layer.mask,0,0);flow.globalCompositeOperation='source-over';
 const ctx=layer.canvas.getContext('2d');ctx.drawImage(layer.flow,0,0,layer.flow.width,layer.flow.height,0,0,m.w,m.h);
}

function clearLayer(layer){const ctx=layer.canvas.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,layer.canvas.width,layer.canvas.height);}
function clearAll(){layers.forEach(clearLayer);}
function selectedDesign(){return Number($('#designSelect').value||1);}
function visibleTarget(){if(document.hidden)return null;const zoom=$('#zoomDialog');if(zoom.open){const match=($('#zoomImg').currentSrc||$('#zoomImg').src||'').match(/design-(\d+)\.(?:png|jpe?g)(?:$|\?)/);return match?{layer:layers[1],number:Number(match[1]),compare:false}:null;}if(!$('.gallery-slide').classList.contains('active'))return null;if(!$('.gallery-pair').hidden&&!$('#aiPanel').hidden)return{layer:layers[0],number:selectedDesign(),compare:false};return null;}
function geometry(layer){const {canvas,img,host}=layer;if(!img.complete||!img.naturalWidth||!host.clientWidth||!host.clientHeight)return null;const w=host.clientWidth,h=host.clientHeight,dpr=Math.min(devicePixelRatio||1,1.5);const pw=Math.round(w*dpr),ph=Math.round(h*dpr);if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}const image=img.getBoundingClientRect(),outer=host.getBoundingClientRect(),scale=Math.min(image.width/img.naturalWidth,image.height/img.naturalHeight);const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;return{w,h,dpr,iw,ih,left:image.left-outer.left+(image.width-iw)/2,top:image.top-outer.top+(image.height-ih)/2};}
function puff(ctx,x,y,r,aspect,angle,opacity){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(r*aspect,r);ctx.globalAlpha=opacity;const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(177,182,184,.64)');g.addColorStop(.30,'rgba(207,213,216,.40)');g.addColorStop(.64,'rgba(235,239,241,.15)');g.addColorStop(1,'rgba(236,244,248,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore();}
function draw(layer,number,compare,t){const m=geometry(layer);if(!m)return;const p=profiles[number-1]||window.lessonDesignCatalog?.extras?.[number]?.mist;if(!p)return;const ctx=layer.canvas.getContext('2d');ctx.setTransform(m.dpr,0,0,m.dpr,0,0);ctx.save();flowingMist(layer,number,m,t);p.emitters.forEach((em,e)=>{for(let i=0;i<p.count;i++){const seed=i*2.399963+e*1.73;const phase=(t/(p.duration*.66)+i/p.count+e*.173)%1;const envelope=Math.pow(Math.sin(Math.PI*phase),.78);const riseLength=Math.min(p.rise*m.ih,Math.max(8,(m.top+em.y*m.ih)*.88));const rise=riseLength*phase;const drift=(em.drift===undefined?p.drift:em.drift)*m.iw*phase;const sway=Math.sin(phase*7.5+seed+t*.38)*p.spread*m.iw*phase;const x=m.left+em.x*m.iw+drift+sway;const y=m.top+em.y*m.ih-rise;const r=Math.max(2,p.radius*m.iw)*(.48+phase*1.95)*(1+.12*Math.sin(seed+t*.7));const pulse=.65+.35*Math.sin(t*2.8-phase*7+e);const alpha=envelope*pulse*(p.sheet ? .60 : .87);const aspect=p.sheet?1.8:.40+phase*.33+.10*Math.sin(seed+t*.43);puff(ctx,x,y,r,aspect,Math.sin(seed+t*.24)*.4,alpha);puff(ctx,x+r*.42*Math.sin(seed),y-r*.2,r*.76,aspect*.86,-.3,alpha*.6);}});ctx.restore();layer.canvas.dataset.design=String(number);}
function tick(timestamp){raf=null;if(!enabled){clearAll();return;}const target=visibleTarget();if(!target){clearAll();return;}if(timestamp-lastPaint>=1000/30){lastPaint=timestamp;layers.forEach(clearLayer);draw(target.layer,target.number,target.compare,timestamp/1000);}raf=requestAnimationFrame(tick);}
function refresh(){if(!enabled){if(raf!==null){cancelAnimationFrame(raf);raf=null;}clearAll();return;}if(raf===null)raf=requestAnimationFrame(tick);}
function updateButton(){$('#mistToggle').setAttribute('aria-pressed',String(enabled));$('#mistToggle').textContent='水霧動態：'+(enabled?'開':'關');}
$('#mistToggle').addEventListener('click',()=>{enabled=!enabled;explicitChoice=true;updateButton();refresh();});
motion.addEventListener('change',()=>{if(!explicitChoice){enabled=!motion.matches;updateButton();refresh();}});
document.addEventListener('visibilitychange',refresh);document.addEventListener('lesson:slide',refresh);document.addEventListener('lesson:design',()=>{clearAll();refresh();});
const observer=new MutationObserver(refresh);observer.observe($('.gallery-slide'),{subtree:true,attributes:true,attributeFilter:['hidden','class','aria-pressed','style']});observer.observe($('#zoomDialog'),{attributes:true,attributeFilter:['open']});$('#zoomDialog').addEventListener('close',refresh);
layers.forEach(layer=>layer.img.addEventListener('load',refresh));const resize=new ResizeObserver(refresh);layers.forEach(layer=>resize.observe(layer.host));
updateButton();refresh();
})();
