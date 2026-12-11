'use strict';
(()=>{
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let traceVersion=0,traceStep=0,traceValue=1;
function setBranch(v){const box=v?'40 95 785 260':'40 360 785 220';$('#taskABlocksView').setAttribute('viewBox',box);box.split(' ').forEach((n,i)=>$('#taskABlocksCrop').setAttribute(['x','y','width','height'][i],n));$$('[data-code-focus="taskABlocks"]').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent.startsWith(String(v)))));}
function traceOutputs(n){const values=[1,2,3].map(k=>n>=k?traceValue:1-traceValue);['#traceD5','#traceD6','#traceLed'].forEach((id,i)=>{const e=$(id);e.hidden=n<i+1;e.classList.toggle('trace-current',n===i+1);e.classList.toggle('output-on',Boolean(values[i]));const led=e.querySelector('.led');if(led)led.classList.toggle('on',Boolean(values[i]));});$('#traceD5Text').textContent=values[0]?'噴霧':'停霧';$('#traceD6Text').textContent=values[1]?'亮':'滅';$('#traceLedText').textContent='收到'+values[2]+'：'+(values[2]?'亮':'滅');}
function initTrace(v){traceVersion++;traceValue=v;traceStep=0;setBranch(v);traceOutputs(0);$('#codeTraceHighlight').setAttribute('visibility','hidden');$('#codeOne').setAttribute('aria-pressed',String(v===1));$('#codeZero').setAttribute('aria-pressed',String(v===0));}
function stepTrace(n){traceStep=n;const rect=$('#codeTraceHighlight');rect.setAttribute('visibility','visible');rect.setAttribute('y',(traceValue?[165,228,291]:[374,436,499])[n-1]);rect.setAttribute('width',n===3?'690':'655');traceOutputs(n);const text=['D5設為'+(traceValue?'高，開啟噴霧。':'低，停止噴霧。'),'D6設為'+(traceValue?'高，實體LED亮。':'低，實體LED滅。'),'向led發布'+traceValue+'，平台指示燈'+(traceValue?'亮。':'滅。')];$('#codeTraceCaption').textContent=n+'／3 · '+text[n-1];}
async function runTrace(v){initTrace(v);const version=traceVersion;for(let n=1;n<=3;n++){if(version!==traceVersion)return;stepTrace(n);await pause(reduced()?450:1100);}}
$('#codeOne').addEventListener('click',()=>runTrace(1));$('#codeZero').addEventListener('click',()=>runTrace(0));$('#codeReplay').addEventListener('click',()=>runTrace(traceValue));$('#codeNext').addEventListener('click',()=>{traceVersion++;if(traceStep===0||traceStep===3)initTrace(traceValue);stepTrace(traceStep+1);});
$$('[data-code-focus="taskABlocks"]').forEach(b=>b.addEventListener('click',()=>{traceVersion++;$('#codeTraceHighlight').setAttribute('visibility','hidden');$$('.trace-current').forEach(e=>e.classList.remove('trace-current'));$$('.trace-result').forEach(e=>e.hidden=true);$('#codeTraceCaption').textContent='選擇收到1或0，觀察積木與輸出如何對應。';}));

function fitLayer(img,layer,canvas){if(!img.naturalWidth||!canvas.clientWidth)return;const r=img.getBoundingClientRect(),p=canvas.getBoundingClientRect(),ratio=Math.min(r.width/img.naturalWidth,r.height/img.naturalHeight),w=img.naturalWidth*ratio,h=img.naturalHeight*ratio;Object.assign(layer.style,{left:(r.left-p.left+(r.width-w)/2)+'px',top:(r.top-p.top+(r.height-h)/2)+'px',width:w+'px',height:h+'px'});}


let engineering=false;
const engineeringDefaults=[
{water:[48,73],circuit:[72,27],mist:[31,10]},
{water:[40,83],circuit:[65,83],mist:[50,47]},
{water:[64,64],circuit:[30,65],mist:[77,23]},
{water:[68,53],circuit:[34,53],mist:[15,28]},
{water:[48,72],circuit:[73,73],mist:[50,46]},
{water:[50,77],circuit:[85,83],mist:[17,67]},
{water:[48,46],circuit:[56,83],mist:[38,28]},
{water:[68,55],circuit:[38,62],mist:[34,30]},
{water:[40,84],circuit:[68,84],mist:[50,76]}
];
let plans={};try{plans=JSON.parse(localStorage.getItem('iot-humidifier-engineering-v1')||'{}');}catch(e){}
function designNumber(){return Number($('#designSelect').value||1);}
function positions(){const n=designNumber();if(!plans[n])plans[n]=JSON.parse(JSON.stringify(engineeringDefaults[n-1]||window.lessonDesignCatalog.extras[n].engineering));return plans[n];}
function savePlans(){try{localStorage.setItem('iot-humidifier-engineering-v1',JSON.stringify(plans));}catch(e){}}
function stopAutoGallery(){if($('#galleryAuto').getAttribute('aria-pressed')==='true')$('#galleryAuto').click();}
function placeZones(){const points=positions();$$('[data-zone]').forEach(e=>{e.style.left=points[e.dataset.zone][0]+'%';e.style.top=points[e.dataset.zone][1]+'%';});fitLayer($('#designImg'),$('#engineeringOverlay'),$('#designCanvas'));}
function explainZone(zone){const labels={water:['水箱：先核對深度。','確認容納加濕模組的深度至少5cm，並按實物試放。'],circuit:['電路：避開水箱與霧流。','主板、接點及線材需固定，並與水區分隔。'],mist:['出霧：保持暢通。','出霧口不遮擋；DHT11避開水霧直吹。']};$('#engineeringTitle').textContent=labels[zone][0];$('#engineeringText').textContent=labels[zone][1];$$('[data-zone]').forEach(b=>b.classList.toggle('zone-selected',b.dataset.zone===zone));}
function engineeringIntro(){$('#engineeringTitle').textContent='配置水箱、電路及出霧口';$('#engineeringText').textContent='拖動標記，安排水箱、電路及出霧口位置。';$$('[data-zone]').forEach(e=>e.classList.remove('zone-selected'));}
function setEngineering(on){engineering=on;$('#designCaptionHint').textContent=on?'拖動標記配置元件':'';$('#engineeringOverlay').hidden=!on;$('#engineeringReadout').hidden=!on;$('.design-criteria').hidden=on;$('#engineeringToggle').setAttribute('aria-pressed',String(on));$('#engineeringToggle').textContent=on?'關閉工程檢視':'工程檢視';if(on){stopAutoGallery();engineeringIntro();placeZones();}}
$('#engineeringToggle').addEventListener('click',()=>setEngineering(!engineering));
$('#engineeringReset').addEventListener('click',()=>{delete plans[designNumber()];placeZones();savePlans();engineeringIntro();});
$$('[data-zone]').forEach(b=>{let drag=null;b.addEventListener('pointerdown',e=>{if(e.button!==0)return;stopAutoGallery();b.focus();explainZone(b.dataset.zone);const r=$('#engineeringOverlay').getBoundingClientRect();drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,start:[...positions()[b.dataset.zone]],rect:r};b.setPointerCapture(e.pointerId);e.preventDefault();});b.addEventListener('pointermove',e=>{if(!drag||drag.pointer!==e.pointerId)return;const x=Math.max(8,Math.min(92,drag.start[0]+100*(e.clientX-drag.x)/drag.rect.width)),y=Math.max(10,Math.min(90,drag.start[1]+100*(e.clientY-drag.y)/drag.rect.height));positions()[b.dataset.zone]=[x,y];placeZones();});function finish(e){if(drag&&drag.pointer===e.pointerId){drag=null;savePlans();}}b.addEventListener('pointerup',finish);b.addEventListener('pointercancel',finish);b.addEventListener('click',()=>explainZone(b.dataset.zone));b.addEventListener('keydown',e=>{const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(!dirs[e.key])return;e.preventDefault();const [dx,dy]=dirs[e.key],p=positions()[b.dataset.zone];p[0]=Math.max(8,Math.min(92,p[0]+dx));p[1]=Math.max(10,Math.min(90,p[1]+dy));explainZone(b.dataset.zone);placeZones();savePlans();});});

const sketchDrawingBoxes=[[480,80,340,370],[170,50,475,430],[100,75,630,405],[170,70,740,300],[80,260,430,225],[250,110,480,310],[260,135,380,235],[105,75,360,420],[320,65,390,440]];
function cropSketch(){const img=$('#sketchImg');if(!img.naturalWidth)return;const n=designNumber(),box=sketchDrawingBoxes[n-1],scale=img.naturalWidth/998,removed=Math.max(0,img.naturalHeight/scale-1200),actual=n>9?[0,0,img.naturalWidth,img.naturalHeight]:[box[0]*scale,(box[1]+removed)*scale,box[2]*scale,box[3]*scale];$('#sketchView').setAttribute('viewBox',actual.join(' '));actual.forEach((v,i)=>$('#sketchCrop').setAttribute(['x','y','width','height'][i],v));$('#sketchDrawing').setAttribute('href',img.getAttribute('src'));$('#sketchDrawing').setAttribute('width',img.naturalWidth);$('#sketchDrawing').setAttribute('height',img.naturalHeight);}
$('#sketchImg').addEventListener('load',cropSketch);
function syncDesign(){engineeringIntro();placeZones();cropSketch();}
document.addEventListener('lesson:design',syncDesign);$('#designImg').addEventListener('load',placeZones);
document.addEventListener('lesson:slide',()=>{traceVersion++;});
const resize=new ResizeObserver(()=>{if(engineering)placeZones();});resize.observe($('#designCanvas'));
syncDesign();
})();
