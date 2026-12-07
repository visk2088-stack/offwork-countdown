const test = require('node:test');
const assert = require('node:assert/strict');
const {plan,keys} = require('../assets/js/backup-model.js');
const C = require('../assets/js/calc.js');
const [config,today,history,reminders,extra] = keys;
const now = new Date(2026,5,2,12), date = C.dateKey(now);
const blank = {date, clockInAt:null, actualClockInAt:null, clockOutAt:null, pieces:0};
const shift = {...blank, clockInAt:+now-1000, actualClockInAt:+now-1000};
const rec = {date,manual:true,hours:7.5,pay:500,createdAt:+now};
const memo = {id:'r123',at:+now+10000,text:'开会'};
const cash = {id:'e123',month:'2026-06',source:'项目奖',amount:10.20,createdAt:+now};
const dump = entries => Object.fromEntries(Object.entries(entries).map(([k,v])=>[k,JSON.stringify(v)]));
const envelope = storage => ({format:'offwork-local-storage',version:1,storage});

test('all actual shapes round-trip, getItem-only, all keys snapshotted, repeat is empty',()=>{
  const incoming=dump({[config]:C.normalize({nickname:'小羊'}),[today]:shift,[history]:{[date]:rec},[reminders]:[memo],[extra]:[cash]});
  const local=dump({[config]:C.DEFAULTS,[today]:blank});
  const storage={getItem:k=>local[k]??null, setItem:()=>assert.fail('planner performed a write')};
  const p=plan(envelope(incoming),storage,now);
  assert.deepEqual(Object.keys(p.writes).sort(),keys.slice().sort());
  assert.deepEqual(Object.keys(p.before),keys); assert.equal(p.before[today],local[today]); assert.equal(p.before[extra],null);
  assert.deepEqual(plan(incoming,{...local,...p.writes},+now).writes,{});
});
test('preserve customized fields and occupied records, report collisions and duplicates',()=>{
  const local=dump({[config]:{nickname:'本机',theme:'blueberry'},[today]:shift,[history]:{[date]:rec},[reminders]:[memo],[extra]:[cash]});
  const incoming=dump({[config]:{nickname:'别名',theme:'grape'},[today]:{...shift,pieces:2},[history]:{[date]:{...rec,pay:501}},[reminders]:[{...memo,text:'冲突'},memo],[extra]:[{...cash,amount:22}]});
  const p=plan(incoming,local,now); assert.deepEqual(Object.keys(p.writes),[config]);assert.deepEqual(JSON.parse(p.writes[config]),{nickname:'本机',theme:'grape'});
  assert.match(p.summary,/冲突 5 项/);assert.match(p.summary,/重复 1 项/);
});
test('malformed data, dangerous fields, fake dates, markup and CSS URLs excluded',()=>{
  const values=dump({[config]:{nickname:'<b>X</b>',theme:'javascript:123',wallpaper:'data:text/html;base64,YQ==',soundClip:'UklGR"/>',payMode:'hour'},[history]:{oops:rec,'2026-02-30':{...rec,date:'2026-02-30'},[date]:{...rec,pay:'<img>'}},[reminders]:[{...memo,id:'"onclick='},{...memo,text:'<img>'},{...memo,at:0}],[extra]:[{...cash,amount:'1'},{...cash,month:'2026-13'},{...cash,source:'<x>'}]});
  values[history]=values[history].replace('{','{"__proto__":{"polluted":true},');
  const p=plan(values,{},now); assert.deepEqual(Object.keys(p.writes),[config]);assert.deepEqual(JSON.parse(p.writes[config]),{payMode:'hour'});assert.equal({}.polluted,undefined);
});
test('past reminder skipped; overnight shift restored using resulting config',()=>{
  const midnight=new Date(2026,5,3,1), start=+new Date(2026,5,2,22);
  const input=dump({[config]:{flexStart:'22:00',offStart:'06:00'},[today]:{...blank,clockInAt:start},[reminders]:[memo]});
  assert.ok(plan(input,{},midnight).writes[today]);assert.equal(plan(input,{},midnight).writes[reminders],undefined);
  assert.equal(plan(input,{},new Date(2026,5,4,3)).writes[today],undefined);
});
test('unknown versions are rejected; broken local data preserved; dump values must be strings',()=>{
  assert.throws(()=>plan({...envelope({}),version:2},{},now),/版本/);
  assert.throws(()=>plan({unknown:'{}'},{},now),/已知/);
  assert.throws(()=>plan(dump({[today]:shift}),{[history]:'{'},now),/本机/);
  const p=plan({[extra]:[cash],[reminders]:'bad',unknown:'{}'},{},now);assert.deepEqual(p.writes,{});assert.match(p.summary,/忽略 3 项/);
});
