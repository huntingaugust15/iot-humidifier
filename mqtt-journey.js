'use strict';
(()=>{
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let travelVersion=0,travelStep=0,travelValue=1,moving=false,packetDestination=null;
const TRAVEL_MS=1100;
const dialog=$('#journeyCodeDialog');
function controls(){ $('#travelNext').disabled=moving||travelStep>=5||dialog.open; $('#journeyViewCode').disabled=moving; }
function stopTravel(clearPacket=true){travelVersion++;moving=false;const p=$('#mqttPacket');p.style.transition='none';if(clearPacket){p.hidden=true;packetDestination=null;p.dataset.arrived='false';}else if(!p.hidden&&packetDestination)parkPacket(packetDestination);controls();}
function lamp(id,on){$(id).classList.toggle('on',Boolean(on));}
function boardOutput(on){lamp('#mistSymbol',on);lamp('#physicalLed',on);$('#mistStatus').textContent='D5：'+(on?'噴霧':'停霧');}
function virtualOutput(on){lamp('#virtualLed',on);}
function journeyProgress(n){$$('[data-journey-step]').forEach(s=>{const k=Number(s.dataset.journeyStep);s.classList.toggle('is-current',k===n);s.classList.toggle('is-done',k<n);});$$('.journey-active').forEach(e=>e.classList.remove('journey-active'));const ids={1:'#mqttMixio',2:'#mqttBroker',3:'#mqttBoard',4:'#mqttReturnBroker',5:'#mqttVirtual'};if(ids[n])$(ids[n]).classList.add('journey-active');$('.mqtt-effects-slide').dataset.journeyStep=String(n);}
function point(id,packetWidth=0){const target=id==='#mqttBoardRight'?'#mqttBoard':id,r=$(target).getBoundingClientRect(),s=$('#mqttScene').getBoundingClientRect();let x=r.left-s.left+r.width/2,y=r.top-s.top+r.height/2;if(['#mqttBroker','#mqttReturnBroker','#mqttVirtual'].includes(id))x=r.right-s.left+packetWidth/2+9;if(id==='#mqttBroker'&&s.width>=700)y+=48;if(id==='#mqttBoard'){y+=48;x=r.left-s.left-packetWidth/2-9;if(s.width<700){x=r.right-s.left-packetWidth/2-12;y=r.top-s.top+31;}}if(id==='#mqttBoardRight'){x=r.right-s.left-packetWidth/2-14;y=r.top-s.top+30;}x=Math.max(packetWidth/2+4,Math.min(s.width-packetWidth/2-4,x));return{x,y};}
function parkPacket(id,label){const p=$('#mqttPacket');if(label!==undefined)p.textContent=label;p.hidden=false;const rect=p.getBoundingClientRect(),a=point(id,rect.width);p.style.transform='translate('+(a.x-rect.width/2)+'px,'+(a.y-rect.height/2)+'px)';p.dataset.arrived='true';packetDestination=id;}
async function fly(ids,label,version){if(version!==travelVersion)return false;const p=$('#mqttPacket');p.textContent=label;p.hidden=false;p.dataset.arrived='false';packetDestination=ids[ids.length-1];const rect=p.getBoundingClientRect(),positions=ids.map(id=>{const a=point(id,rect.width);return 'translate('+(a.x-rect.width/2)+'px,'+(a.y-rect.height/2)+'px)';});p.style.transition='none';p.style.transform=positions[0];if(!reduced()){void p.offsetWidth;p.style.transition='transform '+TRAVEL_MS+'ms ease-in-out';p.style.transform=positions[positions.length-1];await pause(TRAVEL_MS);}if(version!==travelVersion)return false;p.style.transition='none';parkPacket(packetDestination,label);return true;}
function caption(text){$('#journeyCaption').textContent=text+(travelStep>0&&travelStep<5?' 按「下一步」繼續。':'');}
function codeBranch(){const on=travelValue===1;$('#journeyCodeBranchLabel').textContent=on?'開啟 · 1｜如果分支':'關閉 · 0｜否則分支';$('#journeyBranchHighlight').setAttribute('y',on?'158':'366');$('#journeyBranchDim').setAttribute('y',on?'366':'158');dialog.dataset.branch=on?'on':'off';}
function initTravel(v){stopTravel();travelValue=v;travelStep=0;$('#demoOn').setAttribute('aria-pressed',String(v===1));$('#demoOff').setAttribute('aria-pressed',String(v===0));$('#commandReadout').textContent='button：'+v;boardOutput(!v);virtualOutput(!v);$('#stateReadout').textContent='led：'+(1-v);journeyProgress(0);codeBranch();caption('已選「'+(v?'開啟 · 1':'關閉 · 0')+'」，按「下一步」開始。');controls();}
async function nextStep(){if(moving||dialog.open||travelStep>=5)return;const version=travelVersion,n=++travelStep;moving=true;controls();journeyProgress(n);try{
if(n===1){caption('① MixIO發布button指令。');if(!await fly(['#mqttMixio','#mqttBroker'],'button：'+travelValue,version))return;caption('① Broker已收到｜主題 button · 訊息 '+travelValue+'。');}
if(n===2){caption('② Broker轉發button指令。');if(!await fly(['#mqttBroker','#mqttBoard'],'button：'+travelValue,version))return;caption('② NodeMCU已收到｜主題 button · 訊息 '+travelValue+'。');}
if(n===3){boardOutput(travelValue);parkPacket('#mqttBoardRight','button：'+travelValue);caption('③ NodeMCU判斷訊息，控制D5加濕器與D6實體LED。');}
if(n===4){$('#stateReadout').textContent='led：'+travelValue;caption('④ NodeMCU向led主題發布狀態。');if(!await fly(['#mqttBoardRight','#mqttReturnBroker'],'led：'+travelValue,version))return;caption('④ Broker已收到回報｜主題 led · 訊息 '+travelValue+'。');}
if(n===5){caption('⑤ Broker向平台轉發led狀態。');if(!await fly(['#mqttReturnBroker','#mqttVirtual'],'led：'+travelValue,version))return;virtualOutput(travelValue);caption('⑤ MixIO平台已收到｜主題 led · 訊息 '+travelValue+'；虛擬LED已更新。');}
}finally{if(version===travelVersion){moving=false;controls();}}}
$('#demoOn').addEventListener('click',()=>initTravel(1));$('#demoOff').addEventListener('click',()=>initTravel(0));$('#travelNext').addEventListener('click',nextStep);$('#travelReplay').addEventListener('click',()=>initTravel(travelValue));
$('#travelSkip').addEventListener('click',()=>{stopTravel();travelStep=5;boardOutput(travelValue);virtualOutput(travelValue);parkPacket('#mqttVirtual','led：'+travelValue);$('#stateReadout').textContent='led：'+travelValue;journeyProgress(5);caption('結果：'+(travelValue?'有霧、D6燈亮、平台燈亮。':'停霧、D6燈滅、平台燈滅。'));controls();});
$('#journeyViewCode').addEventListener('click',()=>{if(moving)return;codeBranch();dialog.showModal();controls();});dialog.addEventListener('close',controls);
const resize=typeof ResizeObserver==='function'?new ResizeObserver(()=>{if(!$('#mqttPacket').hidden&&$('#mqttPacket').dataset.arrived==='true'&&packetDestination&&$('#mqttScene').clientWidth)parkPacket(packetDestination);}):null;if(resize)resize.observe($('#mqttScene'));window.addEventListener('resize',()=>{if(!$('#mqttPacket').hidden&&packetDestination)parkPacket(packetDestination);});
function resetJourney(){if(dialog.open)dialog.close();initTravel(1);caption('選擇開啟或關閉，按「下一步」開始。');}
document.addEventListener('lesson:slide',e=>{if(document.querySelectorAll('.slide')[e.detail]===$('.mqtt-effects-slide'))resetJourney();else{if(dialog.open)dialog.close();stopTravel();}});resetJourney();$('.mqtt-effects-slide').dataset.interactiveReady='true';
})();
