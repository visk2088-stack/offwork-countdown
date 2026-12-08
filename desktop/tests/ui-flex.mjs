import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
export function windowRect(){
  return JSON.parse(execFileSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.resolve('tests/ui-window-rect.ps1'),'-WidgetProcess',process.env.UI_WIDGET_PID],{encoding:'utf8'}).trim());
}
export async function clock(main,h,m,s=0){
  await main.js(`Date.now = () => new Date(2026, 11, 7, ${h}, ${m}, ${s}).getTime()`);
}
export async function checkPunch(main,r){
  await clock(main,9,30);
  await main.wait(`document.querySelector('#punch')?.innerText.includes('上班') && /^¥\\s*0\\.0+$/.test(document.querySelector('#amount').innerText)`);
  await main.shot('before-punch-0930');
  await main.click('#punch');
  await main.wait("document.querySelector('#shiftMeta').innerText.includes('18:30')");
  r.punch=await main.js("({expected:document.querySelector('#shiftMeta').innerText,clock:document.querySelector('#countdown').innerText})");
  assert.equal(r.punch.clock,'09:00:00');
  await main.shot('punched-0930');
  await clock(main,10,5);await main.wait("document.querySelector('#countdown').textContent==='08:25:00'");
  r.checks.push('09:30 clock-in forecasts 18:30; zero income until punch');
}
export async function checkStrip(main,native,r){
  const money=await main.js("parseFloat(getComputedStyle(document.querySelector('#amount')).fontSize)");
  const time=await main.js("parseFloat(getComputedStyle(document.querySelector('#countdown')).fontSize)");
  const dpr=await main.js('devicePixelRatio');r.strip={money,time,dpr};assert.ok(money>=22 && time>=20);
  if(native){const w=windowRect();r.strip.physical=[w.right-w.left,w.bottom-w.top];assert.ok(Math.abs(r.strip.physical[0]-288*dpr)<=1 && Math.abs(r.strip.physical[1]-58*dpr)<=1);}
  await clock(main,12,15);await main.wait("document.querySelector('#countdown').innerText==='01:15:00'");
  const amount=()=>main.js("document.querySelector('#amount').innerText");const frozen=await amount();
  await clock(main,12,30);await main.wait("document.querySelector('#countdown').innerText==='01:00:00'");
  assert.equal(await amount(),frozen);
  const lunchLabel=await main.js("document.querySelector('#clockLabel').textContent");assert.match(lunchLabel,/午休/);
  await main.call('Input.dispatchMouseEvent',{type:'mouseMoved',x:-5,y:-5});await main.shot('strip-lunch-1230');
  await clock(main,13,30);await main.wait("document.querySelector('#widget').dataset.phase==='working' && document.querySelector('#countdown').innerText==='05:00:00'");
  await clock(main,13,31);await main.wait("document.querySelector('#countdown').innerText==='04:59:00'");assert.notEqual(await amount(),frozen);
  r.lunch={at1215:'01:15:00',at1230:'01:00:00',label:lunchLabel,incomeDuringLunch:frozen,at1330:'05:00:00',incomeAfterLunch:await amount()};
  r.checks.push('288×58 strip with enlarged earnings and clock','lunch countdown and frozen pay, resumes at 13:30');
}
