'use strict';
(()=>{
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let travelVersion=0,travelStep=0,travelValue=1,manualTravel=false,packetAnimation=null;
let traceVersion=0,traceStep=0,traceValue=1;
let packetDestination=null;
const ARRIVAL_HOLD_MS=3000,TRAVEL_MS=1100;
function stopTravel(clearPacket=true){travelVersion++;if(packetAnimation){packetAnimation.cancel();packetAnimation=null;}const p=$('#mqttPacket');if(clearPacket){p.hidden=true;packetDestination=null;p.dataset.arrived='false';}else if(!p.hidden&&packetDestination){parkPacket(packetDestination);}}
function lamp(id,on){$(id).classList.toggle('on',Boolean(on));}
function boardOutput(on){lamp('#mistSymbol',on);lamp('#physicalLed',on);$('#mistStatus').textContent='D5：'+(on?'噴霧（示意）':'停霧');}
function virtualOutput(on){lamp('#virtualLed',on);}
function journeyProgress(n){$$('[data-journey-step]').forEach(s=>{const k=Number(s.dataset.journeyStep);s.classList.toggle('is-current',k===n);s.classList.toggle('is-done',k<n);});$$('.journey-active').forEach(e=>e.classList.remove('journey-active'));const ids={1:'#mqttMixio',2:'#mqttBroker',3:'#mqttBoard',4:'#mqttReturnBroker',5:'#mqttVirtual'};if(ids[n])$(ids[n]).classList.add('journey-active');}
function point(id,packetWidth=0){const r=$(id).getBoundingClientRect(),s=$('#mqttScene').getBoundingClientRect();let x=r.left-s.left+r.width/2,y=r.top-s.top+r.height/2;if(['#mqttBroker','#mqttReturnBroker','#mqttVirtual'].includes(id))x=r.right-s.left+packetWidth/2+9;if(id==='#mqttBroker'&&s.width>=700)y+=48;if(id==='#mqttBoard'){y+=48;x=r.left-s.left-packetWidth/2-9;if(s.width<700){x=r.right-s.left-packetWidth/2-12;y=r.top-s.top+30;}}x=Math.max(packetWidth/2+4,Math.min(s.width-packetWidth/2-4,x));return{x,y};}
function parkPacket(id,label){const p=$('#mqttPacket');if(label!==undefined)p.textContent=label;p.hidden=false;const rect=p.getBoundingClientRect(),a=point(id,rect.width);p.style.transform='translate('+(a.x-rect.width/2)+'px,'+(a.y-rect.height/2)+'px)';p.dataset.arrived='true';packetDestination=id;}
async function fly(ids,label,version){if(version!==travelVersion)return false;const p=$('#mqttPacket');if(packetAnimation){packetAnimation.cancel();packetAnimation=null;}p.textContent=label;p.hidden=false;p.dataset.arrived='false';packetDestination=ids[ids.length-1];const rect=p.getBoundingClientRect();const frames=ids.map(id=>{const a=point(id,rect.width);return{transform:'translate('+(a.x-rect.width/2)+'px,'+(a.y-rect.height/2)+'px)'};});p.style.transform=frames[0].transform;if(!reduced()){const animation=p.animate(frames,{duration:TRAVEL_MS,easing:'ease-in-out',fill:'forwards'});packetAnimation=animation;try{await animation.finished;}catch(e){return false;}if(packetAnimation===animation)packetAnimation=null;animation.cancel();animation.finished.catch(()=>{});}if(version!==travelVersion)return false;parkPacket(packetDestination,label);return true;}
const journeyText=[
'選擇開啟或關閉，觀察指令與狀態的旅程。',
'① MixIO發布button指令；Broker接收。',
'② Broker把button指令轉發給已訂閱的NodeMCU。',
'③ NodeMCU判斷訊息，控制D5加濕器與D6實體LED。',
'④ NodeMCU向led主題發布狀態，經Broker回傳。',
'⑤ 平台收到led狀態後，更新虛擬LED。'];
function initTravel(v){stopTravel();travelValue=v;travelStep=0;$('#demoOn').setAttribute('aria-pressed',String(v===1));$('#demoOff').setAttribute('aria-pressed',String(v===0));$('#commandReadout').textContent='button：'+v;boardOutput(!v);virtualOutput(!v);$('#stateReadout').textContent='led：'+(1-v);journeyProgress(0);$('#journeyCaption').textContent='起始：加濕器及兩燈'+(v?'已關閉':'已開啟')+'。現在發出'+v+'。';}
async function performTravel(n,version,animate=true){if(version!==travelVersion)return;travelStep=n;journeyProgress(n);$('#journeyCaption').textContent=journeyText[n];if(n===1){if(animate&&!await fly(['#mqttMixio','#mqttBroker'],'button：'+travelValue,version))return;if(version===travelVersion)$('#journeyCaption').textContent='① Broker已收到｜主題 button · 訊息 '+travelValue+'。';}if(n===2){if(animate&&!await fly(['#mqttBroker','#mqttBoard'],'button：'+travelValue,version))return;if(version===travelVersion)$('#journeyCaption').textContent='② NodeMCU已收到｜主題 button · 訊息 '+travelValue+'。';}if(n===3){boardOutput(travelValue);if(animate)await pause(900);}if(n===4){$('#stateReadout').textContent='led：'+travelValue;if(animate&&!await fly(['#mqttBoard','#mqttReturnBroker'],'led：'+travelValue,version))return;if(version===travelVersion)$('#journeyCaption').textContent='④ Broker已收到回報｜主題 led · 訊息 '+travelValue+'。';}if(version!==travelVersion)return;if(n===5){if(animate&&!await fly(['#mqttReturnBroker','#mqttVirtual'],'led：'+travelValue,version))return;if(version===travelVersion){virtualOutput(travelValue);$('#journeyCaption').textContent='⑤ MixIO平台已收到｜主題 led · 訊息 '+travelValue+'；虛擬LED已更新。';}}}
async function autoTravel(){const version=travelVersion;for(let n=travelStep+1;n<=5;n++){if(version!==travelVersion)return;await performTravel(n,version,true);if(version!==travelVersion)return;if(n===1||n===2||n===4)await pause(ARRIVAL_HOLD_MS);else if(n<5)await pause(180);}}
function startTravel(v){initTravel(v);if(manualTravel)performTravel(1,travelVersion);else autoTravel();}
$('#demoOn').addEventListener('click',()=>startTravel(1));$('#demoOff').addEventListener('click',()=>startTravel(0));
$('#travelMode').addEventListener('click',()=>{stopTravel(false);manualTravel=!manualTravel;$('#travelMode').setAttribute('aria-pressed',String(manualTravel));$('#travelMode').textContent=manualTravel?'自動播放':'逐步模式';$('#journeyCaption').textContent=manualTravel?'逐步模式：選擇1或0，之後按「下一步」。':'自動播放：選擇1或0，觀看完整旅程。';});
$('#travelNext').addEventListener('click',()=>{stopTravel(false);if(travelStep>=5)initTravel(travelValue);performTravel(travelStep+1,travelVersion);});
$('#travelReplay').addEventListener('click',()=>startTravel(travelValue));
$('#travelSkip').addEventListener('click',()=>{stopTravel();travelStep=5;boardOutput(travelValue);virtualOutput(travelValue);parkPacket('#mqttVirtual','led：'+travelValue);$('#stateReadout').textContent='led：'+travelValue;journeyProgress(5);$('#journeyCaption').textContent='結果：'+(travelValue?'有霧、D6燈亮、平台燈亮。':'停霧、D6燈滅、平台燈滅。')+'（示意）';});


const packetResize=new ResizeObserver(()=>{if(!$('#mqttPacket').hidden&&$('#mqttPacket').dataset.arrived==='true'&&packetDestination&&$('#mqttScene').clientWidth)parkPacket(packetDestination);});packetResize.observe($('#mqttScene'));
function setBranch(v){const box=v?'40 95 785 260':'40 360 785 220';$('#taskABlocksView').setAttribute('viewBox',box);box.split(' ').forEach((n,i)=>$('#taskABlocksCrop').setAttribute(['x','y','width','height'][i],n));$$('[data-code-focus="taskABlocks"]').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent.startsWith(String(v)))));}
function traceOutputs(n){const values=[1,2,3].map(k=>n>=k?traceValue:1-traceValue);['#traceD5','#traceD6','#traceLed'].forEach((id,i)=>{const e=$(id);e.hidden=n<i+1;e.classList.toggle('trace-current',n===i+1);e.classList.toggle('output-on',Boolean(values[i]));const led=e.querySelector('.led');if(led)led.classList.toggle('on',Boolean(values[i]));});$('#traceD5Text').textContent=values[0]?'噴霧（示意）':'停霧';$('#traceD6Text').textContent=values[1]?'亮':'滅';$('#traceLedText').textContent='收到'+values[2]+'：'+(values[2]?'亮':'滅');}
function initTrace(v){traceVersion++;traceValue=v;traceStep=0;setBranch(v);traceOutputs(0);$('#codeTraceHighlight').setAttribute('visibility','hidden');$('#codeOne').setAttribute('aria-pressed',String(v===1));$('#codeZero').setAttribute('aria-pressed',String(v===0));}
function stepTrace(n){traceStep=n;const rect=$('#codeTraceHighlight');rect.setAttribute('visibility','visible');rect.setAttribute('y',(traceValue?[165,228,291]:[374,436,499])[n-1]);rect.setAttribute('width',n===3?'690':'655');traceOutputs(n);const text=['D5設為'+(traceValue?'高，開啟噴霧。':'低，停止噴霧。'),'D6設為'+(traceValue?'高，實體LED亮。':'低，實體LED滅。'),'向led發布'+traceValue+'，平台指示燈'+(traceValue?'亮。':'滅。')];$('#codeTraceCaption').textContent=n+'／3 · '+text[n-1];}
async function runTrace(v){initTrace(v);const version=traceVersion;for(let n=1;n<=3;n++){if(version!==traceVersion)return;stepTrace(n);await pause(reduced()?450:1100);}}
$('#codeOne').addEventListener('click',()=>runTrace(1));$('#codeZero').addEventListener('click',()=>runTrace(0));$('#codeReplay').addEventListener('click',()=>runTrace(traceValue));$('#codeNext').addEventListener('click',()=>{traceVersion++;if(traceStep===0||traceStep===3)initTrace(traceValue);stepTrace(traceStep+1);});
$$('[data-code-focus="taskABlocks"]').forEach(b=>b.addEventListener('click',()=>{traceVersion++;$('#codeTraceHighlight').setAttribute('visibility','hidden');$$('.trace-current').forEach(e=>e.classList.remove('trace-current'));$$('.trace-result').forEach(e=>e.hidden=true);$('#codeTraceCaption').textContent='選擇收到1或0，觀察積木與輸出如何對應。';}));

const newsFocusData=[
[{label:'水箱用水',x:18,y:76,box:[65,360,590,570],text:'本專案使用蒸餾水；水箱與棉芯仍須保持清潔。'},{label:'棉芯供水',x:25,y:49,box:[75,360,580,570],text:'棉芯把水送到頂部，再由霧化片產生水霧。'},{label:'三項提醒',x:64,y:26,box:[700,225,1140,610],text:'水質與清潔、不隨意添加、按需要加濕。'}],
[{label:'選水',x:24,y:39,box:[60,240,600,680],text:'本專案使用蒸餾水，減少水中礦物質。'},{label:'換水',x:55,y:43,box:[655,240,590,680],text:'倒掉剩水、清理水箱，再加入新水。'},{label:'清潔',x:85,y:40,box:[1250,240,600,680],text:'先斷電，再按模組說明清潔水箱及出霧口。'}],
[{label:'不加添加物',x:49,y:38,box:[85,215,1740,445],text:'不向本專案水箱加入精油、香水或消毒劑。'},{label:'用水規則',x:75,y:73,box:[1000,675,810,300],text:'只加蒸餾水；香味不代表適合吸入。'}],
[{label:'水電分隔',x:22,y:51,box:[70,250,940,635],text:'水箱及霧流與主板、接點分隔，避免濺水或冷凝水。'},{label:'電子元件',x:40,y:62,box:[90,260,930,620],text:'元件固定、出霧暢通；DHT11避開水霧直吹。'},{label:'按需控制',x:79,y:72,box:[1020,260,820,640],text:'先完成MixIO手動開關，再加入自動模式及可調目標濕度。'}]
];
function fitLayer(img,layer,canvas){if(!img.naturalWidth||!canvas.clientWidth)return;const r=img.getBoundingClientRect(),p=canvas.getBoundingClientRect(),ratio=Math.min(r.width/img.naturalWidth,r.height/img.naturalHeight),w=img.naturalWidth*ratio,h=img.naturalHeight*ratio;Object.assign(layer.style,{left:(r.left-p.left+(r.width-w)/2)+'px',top:(r.top-p.top+(r.height-h)/2)+'px',width:w+'px',height:h+'px'});}
function openNewsFocus(n,index){const item=newsFocusData[n-1][index];$('#newsFocusTitle').textContent=item.label;$('#newsFocusText').textContent=item.text;$('#newsFocusImage').setAttribute('href','assets/news-pack-'+n+'.png');$('#newsFocusSVG').setAttribute('viewBox',item.box.join(' '));item.box.forEach((v,i)=>$('#newsFocusCrop').setAttribute(['x','y','width','height'][i],v));$('#newsFocusDialog').showModal();}
function newsHotspots(){const selected=$('[data-news-page][aria-pressed="true"]'),n=Number(selected?.dataset.newsPage||1),layer=$('#newsHotspots');layer.replaceChildren();newsFocusData[n-1].forEach((item,i)=>{const b=document.createElement('button');b.className='news-hotspot';b.textContent=String(i+1);b.title=item.label;b.setAttribute('aria-label','聚焦：'+item.label);b.style.left=item.x+'%';b.style.top=item.y+'%';b.addEventListener('click',()=>openNewsFocus(n,i));layer.append(b);});fitLayer($('#newsPackImg'),layer,$('#newsCanvas'));}
$$('[data-news-page]').forEach(b=>b.addEventListener('click',newsHotspots));$('#newsPackImg').addEventListener('load',newsHotspots);

let galleryMode='pair',engineering=false;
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
function positions(){const n=designNumber();if(!plans[n])plans[n]=JSON.parse(JSON.stringify(engineeringDefaults[n-1]));return plans[n];}
function savePlans(){try{localStorage.setItem('iot-humidifier-engineering-v1',JSON.stringify(plans));}catch(e){}}
function stopAutoGallery(){if($('#galleryAuto').getAttribute('aria-pressed')==='true')$('#galleryAuto').click();}
function placeZones(){const points=positions();$$('[data-zone]').forEach(e=>{e.style.left=points[e.dataset.zone][0]+'%';e.style.top=points[e.dataset.zone][1]+'%';});fitLayer($('#designImg'),$('#engineeringOverlay'),$('#designCanvas'));}
function explainZone(zone){const labels={water:['水箱：先核對深度。','確認容納加濕模組的深度至少5cm，並按實物試放。'],circuit:['電路：避開水箱與霧流。','主板、接點及線材需固定，並與水區分隔。'],mist:['出霧：保持暢通。','出霧口不遮擋；DHT11避開水霧直吹。']};$('#engineeringTitle').textContent=labels[zone][0];$('#engineeringText').textContent=labels[zone][1];$$('[data-zone]').forEach(b=>b.classList.toggle('zone-selected',b.dataset.zone===zone));}
function engineeringIntro(){$('#engineeringTitle').textContent='先規劃，再驗證。';$('#engineeringText').textContent='拖動標記提出配置；位置須按實物核對，並非已確認的內部結構。';$$('[data-zone]').forEach(e=>e.classList.remove('zone-selected'));}
function setGalleryMode(mode){galleryMode=mode;if(mode!=='ai'&&engineering)setEngineering(false);$('.gallery-pair').hidden=mode==='compare';$('#compareStage').hidden=mode!=='compare';$('#sketchPanel').hidden=mode==='ai';$('#aiPanel').hidden=mode==='sketch';$('.gallery-pair').classList.toggle('ai-only',mode!=='pair');$('#galleryCompare').setAttribute('aria-pressed',String(mode==='compare'));$('#galleryCompare').textContent='滑動比較';$('#galleryView').setAttribute('aria-pressed',String(mode==='ai'));$('#galleryView').textContent='AI示意';$('#gallerySketch').setAttribute('aria-pressed',String(mode==='sketch'));requestAnimationFrame(placeZones);}
function setEngineering(on){engineering=on;$('#designCaptionHint').textContent=on?'配置規劃示意 · 標記可拖動':'須按實物條件驗證';$('#engineeringOverlay').hidden=!on;$('#engineeringReadout').hidden=!on;$('.design-criteria').hidden=on;$('#engineeringToggle').setAttribute('aria-pressed',String(on));$('#engineeringToggle').textContent=on?'關閉工程檢視':'工程檢視';if(on){stopAutoGallery();setGalleryMode('ai');engineeringIntro();placeZones();}}
$('#gallerySketch').addEventListener('click',()=>{stopAutoGallery();setGalleryMode('sketch');});
$('#galleryView').addEventListener('click',()=>{stopAutoGallery();setGalleryMode('ai');});
$('#galleryCompare').addEventListener('click',()=>{stopAutoGallery();setGalleryMode('compare');});
$('#engineeringToggle').addEventListener('click',()=>setEngineering(!engineering));
$('#compareRange').addEventListener('input',()=>{stopAutoGallery();$('#compareStage').style.setProperty('--split',$('#compareRange').value+'%');$('#compareRange').setAttribute('aria-valuetext','左側草圖'+$('#compareRange').value+'%，右側AI示意'+(100-Number($('#compareRange').value))+'%');});

let compareDrag=null;
function moveComparison(e){const r=$('#compareStage').getBoundingClientRect(),v=Math.max(0,Math.min(100,Math.round((e.clientX-r.left)/r.width*100)));$('#compareRange').value=v;$('#compareRange').dispatchEvent(new Event('input',{bubbles:true}));}
$('#compareStage').addEventListener('pointerdown',e=>{if(e.button!==0||e.target===$('#compareRange'))return;compareDrag=e.pointerId;$('#compareStage').setPointerCapture(e.pointerId);$('#compareRange').focus();moveComparison(e);e.preventDefault();});
$('#compareStage').addEventListener('pointermove',e=>{if(compareDrag===e.pointerId)moveComparison(e);});
$('#compareStage').addEventListener('pointerup',()=>{compareDrag=null;});$('#compareStage').addEventListener('pointercancel',()=>{compareDrag=null;});
$('#engineeringReset').addEventListener('click',()=>{delete plans[designNumber()];placeZones();savePlans();engineeringIntro();});
$$('[data-zone]').forEach(b=>{let drag=null;b.addEventListener('pointerdown',e=>{if(e.button!==0)return;stopAutoGallery();b.focus();explainZone(b.dataset.zone);const r=$('#engineeringOverlay').getBoundingClientRect();drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,start:[...positions()[b.dataset.zone]],rect:r};b.setPointerCapture(e.pointerId);e.preventDefault();});b.addEventListener('pointermove',e=>{if(!drag||drag.pointer!==e.pointerId)return;const x=Math.max(8,Math.min(92,drag.start[0]+100*(e.clientX-drag.x)/drag.rect.width)),y=Math.max(10,Math.min(90,drag.start[1]+100*(e.clientY-drag.y)/drag.rect.height));positions()[b.dataset.zone]=[x,y];placeZones();});function finish(e){if(drag&&drag.pointer===e.pointerId){drag=null;savePlans();}}b.addEventListener('pointerup',finish);b.addEventListener('pointercancel',finish);b.addEventListener('click',()=>explainZone(b.dataset.zone));b.addEventListener('keydown',e=>{const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(!dirs[e.key])return;e.preventDefault();const [dx,dy]=dirs[e.key],p=positions()[b.dataset.zone];p[0]=Math.max(8,Math.min(92,p[0]+dx));p[1]=Math.max(10,Math.min(90,p[1]+dy));explainZone(b.dataset.zone);placeZones();savePlans();});});

const sketchDrawingBoxes=[[480,80,340,370],[170,50,475,430],[100,75,630,405],[170,70,740,300],[80,260,430,225],[250,110,480,310],[260,135,380,235],[105,75,360,420],[320,65,390,440]];
function cropSketch(){const img=$('#compareSketch');if(!img.naturalWidth)return;const box=sketchDrawingBoxes[designNumber()-1],scale=img.naturalWidth/998,removed=Math.max(0,img.naturalHeight/scale-1200),actual=[box[0]*scale,(box[1]+removed)*scale,box[2]*scale,box[3]*scale];$('#compareSketchView').setAttribute('viewBox',actual.join(' '));actual.forEach((v,i)=>$('#compareSketchCrop').setAttribute(['x','y','width','height'][i],v));$('#compareSketchDrawing').setAttribute('href',img.getAttribute('src'));$('#compareSketchDrawing').setAttribute('width',img.naturalWidth);$('#compareSketchDrawing').setAttribute('height',img.naturalHeight);}
$('#compareSketch').addEventListener('load',cropSketch);
function syncDesign(){const n=designNumber();$('#compareSketch').src='assets/sketch-'+n+'.png';$('#compareSketch').alt=$('#sketchImg').alt;$('#compareAI').src='assets/design-'+n+'.png';$('#compareAI').alt=$('#designImg').alt;$('#compareRange').value=50;$('#compareRange').setAttribute('aria-valuetext','左側草圖50%，右側AI示意50%');$('#compareStage').style.setProperty('--split','50%');engineeringIntro();placeZones();cropSketch();}
document.addEventListener('lesson:design',syncDesign);$('#designImg').addEventListener('load',placeZones);
document.addEventListener('lesson:slide',()=>{stopTravel();traceVersion++;});
const resize=new ResizeObserver(()=>{fitLayer($('#newsPackImg'),$('#newsHotspots'),$('#newsCanvas'));if(engineering)placeZones();});resize.observe($('#newsCanvas'));resize.observe($('#designCanvas'));
newsHotspots();syncDesign();setGalleryMode('compare');
})();
