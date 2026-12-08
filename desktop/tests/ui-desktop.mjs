// Node 22+; no browser automation dependencies. Use UI_CDP to attach to a private WebView2 endpoint.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
const native=!!process.env.UI_CDP;
const out=path.resolve('build/test-artifacts/ui-desktop',native?'tauri':'browser');
const base=process.env.UI_URL || 'http://127.0.0.1:1420/';
await fs.mkdir(out,{recursive:true});
const profile=path.join(out,`profile-${process.pid}`);
const observations={host:native?'Tauri WebView2':'Chrome',checks:[],screenshots:{},errors:[]};
let proc, endpoint=process.env.UI_CDP; const sockets=[];
async function until(fn,description,ms=10000){let last;for(const limit=Date.now()+ms;Date.now()<limit;){try{const v=await fn();if(v)return v;}catch(e){last=e;}await delay(80);}throw Error(`${description} timed out (${last||''})`);}
async function connect(target){
 const ws=new WebSocket(target.webSocketDebuggerUrl);sockets.push(ws);await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no;});
 let seq=0;const pending=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown') observations.errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
 if(m.id){const pair=pending.get(m.id);if(pair){pending.delete(m.id);m.error?pair[1](Error(JSON.stringify(m.error))):pair[0](m.result);}}};
 function call(method,params={}){return new Promise((ok,no)=>{const id=++seq;pending.set(id,[ok,no]);ws.send(JSON.stringify({id,method,params}));});}
 async function js(expression){const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
 async function wait(expression){return until(()=>js(expression),expression);}
 async function click(selector){const pt=await js(`(()=>{const n=document.querySelector(${JSON.stringify(selector)});if(!n)return null;n.scrollIntoView({block:'nearest'});const r=n.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);assert.ok(pt,selector);
 const [x,y]=pt;for(const type of ['mouseMoved','mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'?'none':'left',buttons:type==='mousePressed'?1:0,clickCount:1});}
 async function shot(name){await js('document.fonts.ready.then(()=>true)');const size=await js('({width:innerWidth,height:innerHeight,dpr:devicePixelRatio})');const pic=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await fs.writeFile(path.join(out,name+'.png'),Buffer.from(pic.data,'base64'));observations.screenshots[name]=size;}
 const viewport=(width,height)=>call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
 await call('Page.enable');await call('Runtime.enable');return {call,js,wait,click,shot,viewport};
}
async function pages(){return (await (await fetch(endpoint+'/json/list')).json()).filter(e=>e.type==='page');}
async function run(){
 if(!native){await fs.mkdir(profile,{recursive:true});proc=spawn(process.env.UI_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
 const port=await until(async()=>(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split(/\r?\n/)[0],'chrome endpoint');endpoint='http://127.0.0.1:'+port;}
 const target=await until(async()=>(await pages()).find(t=>native?!/view=settings|#settings/.test(t.url)&&/^https?:/.test(t.url):true),'main window',30000);const main=await connect(target);
 if(!native){await main.viewport(244,98);await main.call('Page.navigate',{url:base});}
 await main.wait('document.querySelector("#widget") && document.querySelector("#amount")?.textContent.trim()');
 const info=async()=>main.js(`(()=>{const w=document.querySelector('#widget'), a=document.querySelector('#amount'), c=document.querySelector('#countdown');let r=w.getBoundingClientRect();return {width:r.width,height:r.height,left:r.x,top:r.y,amount:a.innerText,countdown:c?.innerText,classes:w.className,viewport:[innerWidth,innerHeight],text:w.innerText};})()`);
 await (await import('./ui-flex.mjs')).checkPunch(main,observations);
 const card=await info();observations.card=card;await main.shot('card');assert.deepEqual([card.width,card.height].map(Math.round),[244,98]);observations.checks.push('expanded widget');
 await main.click('#privacy');await main.wait(`document.querySelector('#amount').innerText!==${JSON.stringify(card.amount)}`);const masked=await info();assert.ok(!/\d/.test(masked.amount),'masked earnings must not contain digits');await main.shot('privacy');observations.checks.push('privacy masks visible earnings');
 await main.click('#privacy');await main.wait(`/\\d/.test(document.querySelector('#amount').innerText)`);
 await main.click('#mode');await until(async()=>{const state=await info();return state.height<card.height*.8;},'collapsed widget');if(!native)await main.viewport(288,58); observations.compact=await info();assert.deepEqual([observations.compact.width,observations.compact.height].map(Math.round),[288,58]);await main.shot('compact');observations.checks.push('compact mode');
 await (await import('./ui-flex.mjs')).checkStrip(main,native,observations);
 const bounds=await main.js("(()=>{const r=document.querySelector('#widget').getBoundingClientRect();return [r.x+18,r.y+r.height/2]})()");
 for(const n of [1,2])for(const type of ['mousePressed','mouseReleased'])await main.call('Input.dispatchMouseEvent',{type,x:bounds[0],y:bounds[1],button:'left',buttons:type==='mousePressed'?1:0,clickCount:n});if(!native)await main.viewport(244,98);await until(async()=>(await info()).height>=card.height*.9,'restore widget');
 await (await import('./ui-appearance.mjs')).checkAppearance(main,native,observations);
 await main.click('#settings');const st=await until(async()=>(await pages()).find(t=>/view=settings|#settings/.test(t.url)),'settings window');const settings=await connect(st);
 await settings.wait('document.querySelector("#form")');await settings.shot('settings');
 const form=await settings.js(`Array.from(document.querySelectorAll('#form [name]')).map(n=>({name:n.name,value:n.value,type:n.type}))`);observations.fields=form.map(f=>f.name);assert.ok(form.some(f=>f.name==='privacy')&&form.some(f=>f.name==='theme'));
 await settings.js(`(()=>{const n=document.querySelector('[name=theme]');n.value='dark';n.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 await settings.click('[name=privacy]');await settings.click('#save');await main.wait(`!/\\d/.test(document.querySelector('#amount').innerText) && document.documentElement.dataset.theme==='dark'`);await main.shot('saved-dark-privacy');observations.checks.push('settings: dark theme and privacy applied to widget');
 const multiplier='[name=overtimeMultiplier]';
 const range=await settings.js(`(()=>{const n=document.querySelector('${multiplier}');return [n.type,n.min,n.max]})()`);assert.deepEqual(range,['number','1','3']);
 await settings.js(`(()=>{const n=document.querySelector('${multiplier}');n.focus();n.select()})()`);await settings.call('Input.insertText',{text:'1.75'});
 await settings.click('#save');await settings.wait("document.querySelector('#feedback').textContent.includes('保存')");
 await settings.call('Page.close');await until(async()=>!(await pages()).some(t=>t.id===st.id),'settings closed');
 await main.click('#settings');const reopened=await connect(await until(async()=>(await pages()).find(t=>/view=settings|#settings/.test(t.url)),'settings reopened'));await reopened.wait("document.querySelector('[name=overtimeMultiplier]')?.value==='1.75'");
 await reopened.shot('settings-multiplier-175');observations.checks.push('custom 1.75× multiplier persisted after closing and reopening settings');
 assert.deepEqual(observations.errors,[]);if(native)assert.ok(observations.anchorPass,JSON.stringify(observations.anchors));observations.pass=true;
}
try{await run();}catch(e){observations.pass=false;observations.failure=String(e.stack||e);process.exitCode=1;}finally{for(const s of sockets)s.close();if(proc){proc.kill();await delay(250);await fs.rm(profile,{recursive:true,force:true,maxRetries:6,retryDelay:250}).catch(()=>{});}await fs.writeFile(path.join(out,'report.json'),JSON.stringify(observations,null,2));console.log(JSON.stringify(observations,null,2));}
