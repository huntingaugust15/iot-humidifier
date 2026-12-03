'use strict';
(()=>{
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let travelVersion=0,travelStep=0,travelValue=1,manualTravel=false;
let packetDestination=null;
const ARRIVAL_HOLD_MS=3000,TRAVEL_MS=1100;
function stopTravel(clearPacket=true){travelVersion++;const p=$('#mqttPacket');p.style.transition='none';if(clearPacket){p.hidden=true;packetDestination=null;p.dataset.arrived='false';}else if(!p.hidden&&packetDestination){parkPacket(packetDestination);}}
function lamp(id,on){$(id).classList.toggle('on',Boolean(on));}
function boardOutput(on){lamp('#mistSymbol',on);lamp('#physicalLed',on);$('#mistStatus').textContent='D5：'+(on?'噴霧（示意）':'停霧');}
function virtualOutput(on){lamp('#virtualLed',on);}
function journeyProgress(n){$$('[data-journey-step]').forEach(s=>{const k=Number(s.dataset.journeyStep);s.classList.toggle('is-current',k===n);s.classList.toggle('is-done',k<n);});$$('.journey-active').forEach(e=>e.classList.remove('journey-active'));const ids={1:'#mqttMixio',2:'#mqttBroker',3:'#mqttBoard',4:'#mqttReturnBroker',5:'#mqttVirtual'};if(ids[n])$(ids[n]).classList.add('journey-active');}
function point(id,packetWidth=0){const r=$(id).getBoundingClientRect(),s=$('#mqttScene').getBoundingClientRect();let x=r.left-s.left+r.width/2,y=r.top-s.top+r.height/2;if(['#mqttBroker','#mqttReturnBroker','#mqttVirtual'].includes(id))x=r.right-s.left+packetWidth/2+9;if(id==='#mqttBroker'&&s.width>=700)y+=48;if(id==='#mqttBoard'){y+=48;x=r.left-s.left-packetWidth/2-9;if(s.width<700){x=r.right-s.left-packetWidth/2-12;y=r.top-s.top+30;}}x=Math.max(packetWidth/2+4,Math.min(s.width-packetWidth/2-4,x));return{x,y};}
function parkPacket(id,label){const p=$('#mqttPacket');if(label!==undefined)p.textContent=label;p.hidden=false;const rect=p.getBoundingClientRect(),a=point(id,rect.width);p.style.transform='translate('+(a.x-rect.width/2)+'px,'+(a.y-rect.height/2)+'px)';p.dataset.arrived='true';packetDestination=id;}
async function fly(ids,label,version){if(version!==travelVersion)return false;const p=$('#mqttPacket');p.textContent=label;p.hidden=false;p.dataset.arrived='false';packetDestination=ids[ids.length-1];const rect=p.getBoundingClientRect();const positions=ids.map(id=>{const q=point(id,rect.width);return 'translate('+(q.x-rect.width/2)+'px,'+(q.y-rect.height/2)+'px)';});p.style.transition='none';p.style.transform=positions[0];if(!reduced()){void p.offsetWidth;p.style.transition='transform '+TRAVEL_MS+'ms ease-in-out';p.style.transform=positions[positions.length-1];await pause(TRAVEL_MS);}if(version!==travelVersion)return false;p.style.transition='none';parkPacket(packetDestination,label);return true;}
const journeyText=[
'選擇開啟或關閉，觀察指令與狀態的旅程。',
'① MixIO發布button指令；Broker接收。',
'② Broker把button指令轉發給已訂閱的NodeMCU。',
'③ NodeMCU判斷訊息，控制D5加濕器與D6實體LED。',
'④ NodeMCU向led主題發布狀態，經Broker回傳。',
'⑤ 平台收到led狀態後，更新虛擬LED。'];
function initTravel(v){stopTravel();travelValue=v;travelStep=0;$('#demoOn').setAttribute('aria-pressed',String(v===1));$('#demoOff').setAttribute('aria-pressed',String(v===0));$('#commandReadout').textContent='button：'+v;boardOutput(!v);virtualOutput(!v);$('#stateReadout').textContent='led：'+(1-v);journeyProgress(0);$('#journeyCaption').textContent='起始：加濕器及兩燈'+(v?'已關閉':'已開啟')+'。現在發出'+v+'。';}
async function performTravel(n,version,animate=true){if(version!==travelVersion)return;travelStep=n;journeyProgress(n);setCaption(journeyText[n]);if(n===1){if(animate&&!await fly(['#mqttMixio','#mqttBroker'],'button：'+travelValue,version))return;if(version===travelVersion)setCaption('① Broker已收到｜主題 button · 訊息 '+travelValue+'。');}if(n===2){if(animate&&!await fly(['#mqttBroker','#mqttBoard'],'button：'+travelValue,version))return;if(version===travelVersion)setCaption('② NodeMCU已收到｜主題 button · 訊息 '+travelValue+'。');}if(n===3){boardOutput(travelValue);if(animate)await pause(900);}if(n===4){$('#stateReadout').textContent='led：'+travelValue;if(animate&&!await fly(['#mqttBoard','#mqttReturnBroker'],'led：'+travelValue,version))return;if(version===travelVersion)setCaption('④ Broker已收到回報｜主題 led · 訊息 '+travelValue+'。');}if(version!==travelVersion)return;if(n===5){if(animate&&!await fly(['#mqttReturnBroker','#mqttVirtual'],'led：'+travelValue,version))return;if(version===travelVersion){virtualOutput(travelValue);setCaption('⑤ MixIO平台已收到｜主題 led · 訊息 '+travelValue+'；虛擬LED已更新。');}}}
async function autoTravel(){const version=travelVersion;for(let n=travelStep+1;n<=5;n++){if(version!==travelVersion)return;await performTravel(n,version,true);if(version!==travelVersion)return;if(n===1||n===2||n===4)await pause(ARRIVAL_HOLD_MS);else if(n<5)await pause(180);}}
function startTravel(v){initTravel(v);if(manualTravel)performTravel(1,travelVersion);else autoTravel();}
$('#demoOn').addEventListener('click',()=>startTravel(1));$('#demoOff').addEventListener('click',()=>startTravel(0));
function updateMode(){$('#travelMode').setAttribute('aria-pressed',String(manualTravel));$('#travelMode').textContent=manualTravel?'模式：逐步':'模式：自動';}
function setCaption(text){$('#journeyCaption').textContent=text+(manualTravel&&travelStep>0&&travelStep<5?' 按「下一步」繼續。':'');}
$('#travelMode').addEventListener('click',()=>{stopTravel(false);manualTravel=!manualTravel;updateMode();if(manualTravel){$('#journeyCaption').textContent='逐步模式：按「下一步」開始或繼續。';}else if(travelStep>0&&travelStep<5){setCaption('已切至自動模式，繼續播放。');autoTravel();}else{setCaption('自動模式：按「開啟 · 1」或「關閉 · 0」播放。');}});
$('#travelNext').addEventListener('click',()=>{stopTravel(false);manualTravel=true;updateMode();if(travelStep===0||travelStep>=5)initTravel(travelValue);performTravel(travelStep+1,travelVersion);});
$('#travelReplay').addEventListener('click',()=>startTravel(travelValue));
$('#travelSkip').addEventListener('click',()=>{stopTravel();travelStep=5;boardOutput(travelValue);virtualOutput(travelValue);parkPacket('#mqttVirtual','led：'+travelValue);$('#stateReadout').textContent='led：'+travelValue;journeyProgress(5);$('#journeyCaption').textContent='結果：'+(travelValue?'有霧、D6燈亮、平台燈亮。':'停霧、D6燈滅、平台燈滅。')+'（示意）';});


const packetResize=typeof ResizeObserver==='function'?new ResizeObserver(()=>{if(!$('#mqttPacket').hidden&&$('#mqttPacket').dataset.arrived==='true'&&packetDestination&&$('#mqttScene').clientWidth)parkPacket(packetDestination);}):null;if(packetResize)packetResize.observe($('#mqttScene'));window.addEventListener('resize',()=>{if(!$('#mqttPacket').hidden&&packetDestination)parkPacket(packetDestination);});

function resetJourney(){stopTravel();travelStep=0;travelValue=1;manualTravel=false;updateMode();boardOutput(0);virtualOutput(0);$('#commandReadout').textContent='button：0';$('#stateReadout').textContent='led：0';$('#demoOn').setAttribute('aria-pressed','false');$('#demoOff').setAttribute('aria-pressed','true');journeyProgress(0);setCaption('按「開啟 · 1」播放完整旅程；也可切至逐步模式。');}
document.addEventListener('lesson:slide',e=>{if(document.querySelectorAll('.slide')[e.detail]===document.querySelector('.mqtt-effects-slide'))resetJourney();else stopTravel();});resetJourney();document.querySelector('.mqtt-effects-slide').dataset.interactiveReady='true';
})();
