import './style.css';
import './pet.css';
import {normalizeConfig,clockIn,clockOut,snapshot,presentationSnapshot,startOvertime,stopOvertime} from './core';
import * as platform from './platform';
import {buildSettings} from './settings';
const app=document.querySelector<HTMLElement>('#app')!;
const isSettings=location.hash==='#settings'||new URLSearchParams(location.search).get('view')==='settings';
let state:platform.State;
const icons:Record<string,string>={appearance:'<path d="M2 11c0-4 2.5-7 6-7s6 3 6 7c-2 2-10 2-12 0Z"/><path d="M5 4 4 2m7 2 1-2M6 8h.1m4 0h.1"/>',privacy:'<path d="M1.5 8s2-4.5 6.5-4.5S14.5 8 14.5 8s-2 4.5-6.5 4.5S1.5 8 1.5 8Z"/><circle cx="8" cy="8" r="1.8"/>',mode:'<rect x="2" y="4" width="12" height="8" rx="3"/><path d="M6 8h4"/>',pin:'<path d="m6 2 6 2-2 2-.3 4-6-2 2.2-3zM7 9l-2 5"/>',settings:'<path d="M2 5h12M2 11h12"/><circle cx="6" cy="5" r="2"/><circle cx="10" cy="11" r="2"/>'};
function button(id:string,label:string){return `<button id="${id}" aria-label="${label}" title="${label}"><svg viewBox="0 0 16 16" aria-hidden="true">${icons[id]}</svg></button>`}
const el=(id:string)=>document.getElementById(id)!;
function error(e:unknown){console.error(e);const note=document.getElementById('feedback')||document.getElementById('status');if(note)note.textContent=String(e)}
const save=(value:Partial<platform.State>)=>platform.patch(value).then(apply).catch(error);
let syncForm:((s:platform.State)=>void)|undefined;
let lastTip='';
function apply(s:platform.State){state=s;const c=normalizeConfig(s.config||{});document.documentElement.dataset.theme=c.theme;syncForm?.(s);if(!isSettings)tick()}
function tick(){
 const c=normalizeConfig(state.config||{});
 const v=presentationSnapshot(c,Date.now(),state.config?.session,state.privacy);
 const pet=state.widgetMode==='pet',mini=!pet&&state.mode==='mini';
 const card=el('widget');card.classList.toggle('mini',mini);card.classList.toggle('pet',pet);card.dataset.phase=v.phase;
 el('petStage').hidden=!pet;el('mode').hidden=pet;
 el('appearance').setAttribute('aria-pressed',String(pet));
 const money='¥ '+(mini?v.miniEarnedAmount:v.earnedAmount),clock=v.countdown;
 const amount=el('amount');if(amount.textContent!==money){amount.textContent=money;if(!state.privacy&&!matchMedia('(prefers-reduced-motion: reduce)').matches)amount.animate([{transform:'translateY(1.2px)',opacity:.83},{transform:'none',opacity:1}],{duration:180})}
 el('status').textContent=v.label;el('clockLabel').textContent=v.phase==='lunch'?'午休剩余':v.awaitingClockIn?'待打卡':v.beforeShift?'距上班':v.phase==='overtime'?'已加班':'距下班';
 el('countdown').textContent=v.phase==='lunch'?v.lunchClock:v.phase==='overtime'?v.overtimeClock:clock;
 el('pct').textContent=v.progress+'%';el('progress').style.width=v.progress+'%';
 el('privacy').setAttribute('aria-pressed',String(state.privacy));el('pin').setAttribute('aria-pressed',String(state.alwaysOnTop));
 const stamp=new Date(v.expectedOffAt).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false});
 const meta=el('shiftMeta');meta.textContent='预计下班 '+stamp;
 const punch=el('punch') as HTMLButtonElement;
 punch.textContent=v.canClockIn?'上班打卡':'下班打卡';
 punch.hidden=!v.canClockIn&&!v.canClockOut;
 const ot=el('overtime');ot.hidden=!(v.canStartOvertime||v.phase==='overtime');ot.textContent=v.phase==='overtime'?'结束加班':`加班 ×${c.overtimeMultiplier}`;
 const tip=`${v.label} · ${meta.textContent} · ${money} · ${el('clockLabel').textContent} ${el('countdown').textContent}`;if(tip!==lastTip){lastTip=tip;Promise.resolve(platform.tooltip(tip)).catch(error)}
}
function widget(){
 app.innerHTML=`<article id="widget" aria-label="下班倒计时挂件"><div id="petStage" hidden><img id="petImage" src="./pet.png" draggable="false" alt="摸鱼小桌宠"></div><header><i class="pulse"></i><span id="status"></span><nav>${button('appearance','切换挂件外观')}${button('privacy','隐私打码')}${button('mode','切换形态')}${button('pin','窗口置顶')}${button('settings','打开设置')}</nav></header><strong id="amount"></strong><span id="shiftMeta"></span><button type="button" id="punch" hidden></button><button id="overtime" hidden></button><footer><span id="clockLabel"></span><time id="countdown"></time><span id="pct"></span></footer><div class="track"><div id="progress"></div></div></article>`;
 const toggle=()=>save({mode:state.mode==='mini'?'standard':'mini'});
 el('appearance').onclick=()=>save({widgetMode:state.widgetMode==='pet'?'dashboard':'pet'});
 el('privacy').onclick=()=>save({privacy:!state.privacy});el('mode').onclick=toggle;el('pin').onclick=()=>save({alwaysOnTop:!state.alwaysOnTop});el('settings').onclick=()=>Promise.resolve(platform.settings()).catch(error);
 el('punch').onclick=async()=>{
   const config=normalizeConfig(state.config||{}),now=Date.now(),session=state.config?.session;
   const v=presentationSnapshot(config,now,session,state.privacy);
   if(!v.canClockIn&&!v.canClockOut)return;
   await save({config:{...config,session:(v.canClockIn?clockIn:clockOut)(config,now,session)}});
 };
 el('overtime').onclick=()=>{const c=normalizeConfig(state.config||{}),n=Date.now(),session=state.config?.session;const active=snapshot(c,n,session).phase==='overtime';return save({config:{...c,session:(active?stopOvertime:startOvertime)(c,n,session)}})};
 const card=el('widget');card.ondblclick=e=>{if(state.widgetMode!=='pet'&&!(e.target as Element).closest('button'))void toggle()};
 let start:{x:number,y:number}|null=null;card.onpointerdown=e=>{if(e.button===0&&!(e.target as Element).closest('button'))start={x:e.clientX,y:e.clientY}};card.onpointermove=e=>{if(start&&e.buttons===1&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>3){start=null;void Promise.resolve(platform.drag()).catch(error)}};card.onpointerup=card.onpointercancel=()=>{start=null};
}
async function boot(){
 if(isSettings){document.body.className='settings-page';syncForm=buildSettings(app,()=>state,value=>platform.patch(value).then(apply))}else widget();
 await platform.subscribe(apply);apply(await platform.read());if(!isSettings)setInterval(tick,1000);
 addEventListener('hashchange',()=>location.reload());
 if(!platform.desktop)addEventListener('keydown',e=>{const seq=state.shortcut.toLowerCase().split('+');if(!e.repeat&&e.key.toLowerCase()===seq.at(-1)&&e.altKey===seq.includes('alt')&&e.ctrlKey===seq.includes('ctrl')&&e.shiftKey===seq.includes('shift')&&e.metaKey===seq.includes('meta')){e.preventDefault();void save({privacy:!state.privacy})}});
}
boot().catch(error);
