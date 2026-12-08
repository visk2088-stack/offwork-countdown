import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import path from 'node:path';

export async function checkAppearance(main,native,observations) {
  async function clock(hour, minute) {
    await main.js(`Date.now = () => new Date(2026, 11, 7, ${hour}, ${minute}, 0).getTime()`);
  }
  const phase = name => main.wait(`document.querySelector('#widget').dataset.phase === '${name}'`);
  const read = () => main.js(`(()=>{const q=s=>document.querySelector(s);return {phase:q('#widget').dataset.phase,amount:q('#amount').textContent,countdown:q('#countdown').textContent,progress:q('#progress').style.width}})()`);
  const rect = () => JSON.parse(execFileSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.resolve('tests/ui-window-rect.ps1'),'-WidgetProcess',process.env.UI_WIDGET_PID],{encoding:'utf8'}).trim());
  async function toggle(pet) {
    await main.click('#appearance');
    await main.wait(`document.querySelector('#widget').classList.contains('pet')===${pet}`);
    if(!native) await main.viewport(...(pet?[164,192]:[244,98]));
  }
  await clock(10,5);await phase('working');await main.wait("document.querySelector('#countdown').textContent==='08:25:00'");
  const anchors={};if(native) anchors.dashboard=rect();
  observations.phases={};
  for (const [name,h,m] of [['working',10,5],['lunch',12,20],['sprint',18,15],['offwork',18,35],['overtime',18,45]]) {
    if(name==='overtime') {await main.click('#overtime');await phase('overtime');}
    await clock(h,m);await phase(name);
    if(name==='overtime')await main.wait("document.querySelector('#countdown').textContent!=='00:00:00'");
    const dashboard=await read();await toggle(true);
    const pet=await read();assert.deepEqual(pet,dashboard,`shared snapshot at ${name}`);
    observations.phases[name]=pet;
    const stage=await main.js(`(()=>{const b=s=>document.querySelector(s).getBoundingClientRect();const a=b('#widget'),r=b('#petStage');return [a.width,a.height,r.width,r.height,r.x+r.width/2-a.x-a.width/2].map(Math.round)})()`);
    assert.deepEqual(stage,[164,192,140,140,0]);
    await main.wait("document.querySelector('#petImage').naturalWidth>0");
    await main.call('Input.dispatchMouseEvent',{type:'mouseMoved',x:-3,y:-3});await main.shot('pet-'+name);
    if(name==='working'){
      if(native)anchors.pet=rect();
      await main.click('#privacy');await main.wait("document.querySelector('#amount').textContent.includes('***.***')");await main.shot('pet-private');
      await toggle(false);await main.wait("document.querySelector('#amount').textContent.includes('***.***')");
      if(native){anchors.restored=rect();observations.anchors=anchors;observations.anchorPass=[anchors.pet,anchors.restored].every(r=>Math.abs(r.cx-anchors.dashboard.cx)<=1 && Math.abs(r.bottom-anchors.dashboard.bottom)<=1);}
      await main.click('#privacy');await main.wait("/\\d/.test(document.querySelector('#amount').textContent)");
    }else await toggle(false);
  }
  await main.click('#overtime');await phase('offwork');
  observations.checks.push('five phase snapshots match between dashboard and pet','pet 164×192, centered stage 140×140, loaded image','privacy persists across appearances');
  if(native && observations.anchorPass)observations.checks.push('native window bottom-center anchor within 1 physical pixel');
}
