import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
// Run without a DOM or Tauri. Preserve real IANA transitions even on Windows CI.
process.env.TZ = 'America/New_York';
const bundle = await build({entryPoints:[fileURLToPath(new URL('../src/core/index.ts',import.meta.url))],bundle:true,write:false,format:'esm',platform:'node'});
const core = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const cfg = core.normalizeConfig({dayRate:750,flexibleEnabled:false});
const at = (h,m=0,d=4) => new Date(2026,4,d,h,m);
const H = 3600000;
test('scheduled daily pay pauses over lunch and freezes at full pay',()=>{
  assert.equal(core.snapshot(cfg,at(8)).phase,'before');
  for(const [hour,min,earned,phase] of [[9,0,0,'working'],[12,0,300,'lunch'],[13,15,300,'lunch'],[14,30,400,'working'],[17,59,750-100/60,'soon'],[18,0,750,'done'],[23,0,750,'done']]){
    const s=core.snapshot(cfg,at(hour,min)); assert.equal(s.phase,phase); assert.ok(Math.abs(s.earned-earned)<1e-7);
  }
});
test('monthly salary divided by paid days, mobile defaults and privacy formatting',()=>{
  const c=core.normalizeConfig({payMode:'month',monthlySalary:21750});assert.equal(core.snapshot(c,at(18)).dailyPay,1000);
  assert.match(core.formatMoney(248.6324),/248\.632$/);assert.match(core.formatMoney(248.6324,true),/\*\*\*\.\*\*\*$/);assert.match(core.formatMoney(248.6324,true,true),/\*\*\*\.\*\*$/);
  assert.equal(core.formatClock(3599500),'01:00:00');
});
test('overnight shift and midnight-spanning lunch preserve pay and start date',()=>{
  const c={...cfg,flexStart:'21:00',offStart:'06:00',lunchStart:'23:30',lunchEnd:'01:00'};
  const s=core.snapshot(c,at(0,30,5));assert.equal(s.shiftKey,'2026-05-04');assert.equal(s.phase,'lunch');assert.equal(s.earned,250);
  assert.equal(core.snapshot(c,at(6,0,5)).earned,750);
});
test('use actual spring-forward/fall-back instants for overnight shift',()=>{
  const c={...cfg,flexStart:'22:00',offStart:'06:00',lunchStart:'00:00',lunchEnd:'00:00'};
  for(const [month,day,hours] of [[2,8,7],[10,1,9]]){
    const s=core.snapshot(c,new Date(2026,month,day,6));assert.equal(s.paidTotalMs,hours*H);assert.equal(s.earned,750);
  }
});
test('overtime starts on request and keeps each historical multiplier',()=>{
  let s=core.startOvertime(cfg,at(19));assert.equal(core.snapshot(cfg,at(20),s).earned,900);
  s=core.stopOvertime(cfg,at(20),s);const twice={...cfg,overtimeMultiplier:2};s=core.startOvertime(twice,at(21),s);
  assert.equal(core.snapshot(twice,at(22),s).earned,1100);assert.equal(core.snapshot(twice,at(0,30,5),s).phase,'overtime');
  assert.equal(core.snapshot(twice,at(9,0,5),s).earned,0);
});
test('actual punches adjust planned finish and early checkout freezes income',()=>{
  const s=core.clockIn(cfg,at(10));assert.equal(core.snapshot(cfg,at(18),s).endMs,+at(19));
  const out=core.clockOut(cfg,at(11),s);assert.equal(core.snapshot(cfg,at(18),out).earned,100);
});
test('old mobile configuration and punched record can be used without storage or a platform SDK',()=>{
  const s=core.mobileSnapshot({salaryMode:'monthly',salary:21750,workDaysPerMonth:21.75},{date:'2026-05-04',clockInAt:+at(9),clockOutAt:+at(18)},at(20));
  assert.equal(s.earned,1000);assert.equal(s.phase,'done');
});
test('shared presentation enumerates five states and maps pre-shift explicitly',()=>{
  const view=(h,m=0)=>core.presentationSnapshot(cfg,at(h,m));
  assert.equal(view(8).phase,'offwork');assert.equal(view(8).beforeShift,true);assert.equal(view(8).countdown,'01:00:00');assert.equal(view(8).canStartOvertime,false);
  assert.equal(view(10).phase,'working');assert.equal(view(12).phase,'lunch');
  assert.equal(core.presentationSnapshot(cfg,+at(17,30)-1).phase,'working');assert.equal(view(17,30).phase,'sprint');
  const done=view(18);assert.equal(done.phase,'offwork');assert.equal(done.progress,100);assert.equal(done.earnedAmount,'750.000');assert.equal(done.canStartOvertime,true);
  const ot=core.presentationSnapshot(cfg,at(19),core.startOvertime(cfg,at(18)));assert.equal(ot.phase,'overtime');assert.equal(ot.overtimeClock,'01:00:00');
  assert.equal(core.presentationSnapshot({...cfg,lunchStart:'17:25',lunchEnd:'17:45'},at(17,30)).phase,'lunch');
});
test('privacy applies to all rendered amounts before the snapshot reaches a view',()=>{
  const v=core.presentationSnapshot({...cfg,privacy:true},at(18));assert.equal(v.earnedAmount,'***.***');assert.equal(v.miniEarnedAmount,'***.**');assert.ok(!JSON.stringify(v).includes('750'));
});
test('flexible defaults wait until an actual punch, including inside lunch and after hours',()=>{
  const c=core.normalizeConfig({dayRate:750});assert.equal(c.flexibleEnabled,true);assert.equal(c.flexEnd,'10:00');assert.equal(c.offEnd,'19:00');
  for(const h of [8,9,12,15,20]){ const v=core.presentationSnapshot(c,at(h));assert.equal(v.canClockIn,true);assert.equal(v.awaitingClockIn,true);assert.equal(v.earnedAmount,'0.000');assert.equal(v.canStartOvertime,false); }
  assert.equal(core.snapshot(c,at(8)).clockInWindow,'before');assert.equal(core.snapshot(c,at(10)).clockInWindow,'inside');assert.equal(core.snapshot(c,at(11)).clockInWindow,'after');
  assert.equal(core.startOvertime(c,at(20)).overtime.length,0);
});
test('real start shifts finish, repeated punch retains the first time; lunch freezes then resumes',()=>{
  const c=core.normalizeConfig({dayRate:750}),s=core.clockIn(c,at(9,30));assert.deepEqual(core.clockIn(c,at(10),s),s);
  const lunch=core.presentationSnapshot(c,at(12,15),s);assert.equal(lunch.lunchClock,'01:15:00');assert.equal(lunch.earnedAmount,'250.000');assert.equal(lunch.expectedOffAt,+at(18,30));
  assert.equal(core.snapshot(c,at(13,30),s).phase,'working');assert.equal(core.snapshot(c,at(14,30),s).earned,350);assert.equal(core.snapshot(c,at(18,30),s).earned,750);
  assert.equal(core.snapshot({...c,lunchEnabled:false},at(12,15),s).phase,'working');
  assert.equal(core.snapshot({...c,lunchEnabled:false},at(12,15),s).paidTotalMs,9*H);
});
test('outside-window punch can continue across midnight past the next opening',()=>{
  const c=core.normalizeConfig({flexStart:'08:00',flexEnd:'09:00',offStart:'20:00',offEnd:'21:00'});
  const s=core.clockIn(c,at(23));assert.equal(core.snapshot(c,at(9,0,5),s).phase,'working');assert.equal(core.snapshot(c,at(9,0,5),s).endMs,+at(11,0,5));
  const c2=core.normalizeConfig({flexStart:'23:30',flexEnd:'00:30',offStart:'07:30',offEnd:'08:30',lunchStart:'02:00',lunchEnd:'02:30'});
  assert.equal(core.snapshot(c2,at(0,10,5)).clockInWindow,'inside');const s2=core.clockIn(c2,at(0,10,5));assert.equal(s2.shiftKey,'2026-05-04');assert.equal(core.snapshot(c2,at(2,10,5),s2).lunchRemainingMs,20*60000);
});
test('explicit checkout remains available after scheduled finish, then retires once',()=>{
 const c=core.normalizeConfig({}), s=core.clockIn(c,at(9,30));assert.equal(core.presentationSnapshot(c,at(19),s).canClockOut,true);
 const closed=core.clockOut(c,at(19),s);assert.equal(core.presentationSnapshot(c,at(19),closed).canClockOut,false);assert.deepEqual(core.clockOut(c,at(20),closed),closed);
});
test('overtime rate supports endpoints and decimals and rejects invalid entries',()=>{
 for(const n of [1,1.00001,1.5,1.875,2,2.9999,3]){
   const c={...cfg,overtimeMultiplier:n};assert.deepEqual(core.validateConfig(c),[]);assert.equal(core.normalizeConfig({...c,overtimeMultiplier:String(n)}).overtimeMultiplier,n);
 }
 for(const bad of [0.999,3.001,'',null,true,NaN,Infinity,'1x','0x2']){
   const c={...cfg,overtimeMultiplier:bad};assert.ok(core.validateConfig(c).length);assert.throws(()=>core.startOvertime(c,at(19)),RangeError);
 }
});
test('each overtime segment retains its rate across settings edits and storage round trips',()=>{
 const c={...cfg,overtimeMultiplier:1.875},next={...cfg,overtimeMultiplier:2.345};
 let s=core.startOvertime(c,at(19));assert.equal(core.snapshot(next,at(20),s).earned,937.5);
 s=core.stopOvertime(next,at(20),s);s=core.startOvertime(next,at(21),s);s=core.normalizeSession(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(s.overtime.map(x=>x.multiplier),[1.875,2.345]);assert.equal(core.snapshot(next,at(22),s).earned,1172);
 const legacy=core.normalizeSession({...s,overtime:s.overtime.map((x,i)=>({...x,multiplier:i?'2':'1.5'}))});assert.deepEqual(legacy.overtime.map(x=>x.multiplier),[1.5,2]);
});
