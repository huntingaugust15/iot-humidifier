'use strict';
(()=>{
const $=s=>document.querySelector(s);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let enabled=!motion.matches,explicitChoice=false,raf=null,lastPaint=0;
const layers=[{canvas:$('#designMistCanvas'),img:$('#designImg'),host:$('#designCanvas')},{canvas:$('#compareMistCanvas'),img:$('#compareAI'),host:$('#compareStage')},{canvas:$('#zoomMistCanvas'),img:$('#zoomImg'),host:$('#zoomDialog')}];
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
function clearLayer(layer){const ctx=layer.canvas.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,layer.canvas.width,layer.canvas.height);}
function clearAll(){layers.forEach(clearLayer);}
function selectedDesign(){return Number($('#designSelect').value||1);}
function visibleTarget(){if(document.hidden)return null;const zoom=$('#zoomDialog');if(zoom.open){const match=($('#zoomImg').currentSrc||$('#zoomImg').src||'').match(/design-(\d+)\.png(?:$|\?)/);return match?{layer:layers[2],number:Number(match[1]),compare:false}:null;}if(!$('.gallery-slide').classList.contains('active'))return null;if(!$('#compareStage').hidden)return{layer:layers[1],number:selectedDesign(),compare:true};if(!$('.gallery-pair').hidden&&!$('#aiPanel').hidden)return{layer:layers[0],number:selectedDesign(),compare:false};return null;}
function geometry(layer){const {canvas,img,host}=layer;if(!img.complete||!img.naturalWidth||!host.clientWidth||!host.clientHeight)return null;const w=host.clientWidth,h=host.clientHeight,dpr=Math.min(devicePixelRatio||1,1.5);const pw=Math.round(w*dpr),ph=Math.round(h*dpr);if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}const image=img.getBoundingClientRect(),outer=host.getBoundingClientRect(),scale=Math.min(image.width/img.naturalWidth,image.height/img.naturalHeight);const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;return{w,h,dpr,iw,ih,left:image.left-outer.left+(image.width-iw)/2,top:image.top-outer.top+(image.height-ih)/2};}
function puff(ctx,x,y,r,aspect,angle,opacity){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(r*aspect,r);ctx.globalAlpha=opacity;const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(205,219,227,.46)');g.addColorStop(.30,'rgba(221,233,239,.30)');g.addColorStop(.64,'rgba(236,244,248,.12)');g.addColorStop(1,'rgba(236,244,248,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore();}
function draw(layer,number,compare,t){const m=geometry(layer);if(!m)return;const p=profiles[number-1];if(!p)return;const ctx=layer.canvas.getContext('2d');ctx.setTransform(m.dpr,0,0,m.dpr,0,0);ctx.save();if(compare){const split=Number($('#compareRange').value)/100;ctx.beginPath();ctx.rect(m.w*split,0,m.w*(1-split),m.h);ctx.clip();}p.emitters.forEach((em,e)=>{for(let i=0;i<p.count;i++){const seed=i*2.399963+e*1.73;const phase=(t/p.duration+i/p.count+e*.173)%1;const envelope=Math.pow(Math.sin(Math.PI*phase),.78);const riseLength=Math.min(p.rise*m.ih,Math.max(8,(m.top+em.y*m.ih)*.88));const rise=riseLength*phase;const drift=(em.drift===undefined?p.drift:em.drift)*m.iw*phase;const sway=Math.sin(phase*7.5+seed+t*.38)*p.spread*m.iw*phase;const x=m.left+em.x*m.iw+drift+sway;const y=m.top+em.y*m.ih-rise;const r=Math.max(2,p.radius*m.iw)*(.48+phase*1.95)*(1+.12*Math.sin(seed+t*.7));const alpha=envelope*(p.sheet ? .52 : .72);const aspect=p.sheet?1.8:.60+phase*.40+.15*Math.sin(seed+t*.43);puff(ctx,x,y,r,aspect,Math.sin(seed+t*.24)*.4,alpha);puff(ctx,x+r*.42*Math.sin(seed),y-r*.2,r*.76,aspect*.86,-.3,alpha*.6);}});ctx.restore();layer.canvas.dataset.design=String(number);}
function tick(timestamp){raf=null;if(!enabled){clearAll();return;}const target=visibleTarget();if(!target){clearAll();return;}if(timestamp-lastPaint>=1000/30){lastPaint=timestamp;layers.forEach(clearLayer);draw(target.layer,target.number,target.compare,timestamp/1000);}raf=requestAnimationFrame(tick);}
function refresh(){if(!enabled){if(raf!==null){cancelAnimationFrame(raf);raf=null;}clearAll();return;}if(raf===null)raf=requestAnimationFrame(tick);}
function updateButton(){$('#mistToggle').setAttribute('aria-pressed',String(enabled));$('#mistToggle').textContent='水霧動態：'+(enabled?'開':'關');}
$('#mistToggle').addEventListener('click',()=>{enabled=!enabled;explicitChoice=true;if(enabled&&$('#gallerySketch').getAttribute('aria-pressed')==='true')$('#galleryView').click();updateButton();refresh();});
motion.addEventListener('change',()=>{if(!explicitChoice){enabled=!motion.matches;updateButton();refresh();}});
document.addEventListener('visibilitychange',refresh);document.addEventListener('lesson:slide',refresh);document.addEventListener('lesson:design',()=>{clearAll();refresh();});
const observer=new MutationObserver(refresh);observer.observe($('.gallery-slide'),{subtree:true,attributes:true,attributeFilter:['hidden','class','aria-pressed','style']});observer.observe($('#zoomDialog'),{attributes:true,attributeFilter:['open']});$('#zoomDialog').addEventListener('close',refresh);
layers.forEach(layer=>layer.img.addEventListener('load',refresh));const resize=new ResizeObserver(refresh);layers.forEach(layer=>resize.observe(layer.host));
if(new URLSearchParams(location.search).get('view')==='ai')$('#galleryView').click();
updateButton();refresh();
})();
