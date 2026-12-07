'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync(require.resolve('../assets/js/dock-bridge.js'), 'utf8');
function emitter() {
  const listeners = {};
  return { addEventListener(type, cb) { (listeners[type] ||= []).push(cb); },
    emit(type, args) { (listeners[type] || []).forEach(cb => cb(args)); } };
}
function fixture() {
  const document = emitter(), window = emitter(), bar = emitter(), calls = [], frames = new Map();
  const state = {position:50,selected:0,settling:false}; let seq=0, commits=0;
  window.PointerEvent = function () {};
  window.RustCore = { available:true, call(op, args) {
    calls.push([op,args]);
    if (op === 'dock.move') state.position=args.x;
    state.settling = ['dock.cancel','dock.up'].includes(op);
    if (op === 'dock.frame') state.selected = 2;
    return {...state};
  }};
  Object.assign(bar, { clientLeft:1, style:{setProperty(){}}, classList:{add(){}},
    getBoundingClientRect:()=>({left:0}), querySelectorAll:()=>[0,100,200,300].map(left=>({getBoundingClientRect:()=>({left,width:100})})) });
  const pill = {style:{}};
  vm.runInNewContext(source, {window,document,performance:{now:()=>100},
    requestAnimationFrame(cb){frames.set(++seq, cb); return seq;},cancelAnimationFrame(id){frames.delete(id);} });
  window.DockBridge.bind({bar,pill,index:()=>0,blocked:()=>false,commit(){commits++;}});
  const pointer = (id,x,t) => ({pointerId:id,isPrimary:id===1,button:0,clientX:x,clientY:10,timeStamp:t,target:{setPointerCapture(){}}});
  return {calls,pill,document,bar,frames,commits:()=>commits, down(id=1) {const e=pointer(id,50,1);document.emit('pointerdown',e);bar.emit('pointerdown',e);},
    move(x,t){document.emit('pointermove',pointer(1,x,t));}, up(x,t){document.emit('pointerup',pointer(1,x,t));},
    frame(t){const work=[...frames.values()];frames.clear();work.forEach(cb=>cb(t));} };
}
test('coalesces fractional samples, commits once after release, suppresses delayed click',()=>{
  const f=fixture(); assert.deepEqual(Array.from(f.calls[0][1].anchors),[50,150,250,350]);
  f.down();f.move(70,5);f.move(84.125,7);
  assert.equal(f.frames.size,1);f.frame(8);
  assert.deepEqual(f.calls.map(([op])=>op),['dock.layout','dock.down','dock.move']);
  assert.equal(f.pill.style.transform,'translate3d(34.125px,0,0)');assert.equal(f.commits(),0);
  f.up(87,12);f.frame(16);assert.equal(f.commits(),1);
  let suppressed=false;f.bar.emit('click',{detail:1,preventDefault(){suppressed=true;},stopImmediatePropagation(){}});assert.ok(suppressed);
});
test('second pointer cancels queued movement; system cancel and tap retain original page contract',()=>{
  const f=fixture();f.down();f.move(70,5);f.down(2);f.up(70,7);
  assert.deepEqual(f.calls.map(([op])=>op),['dock.layout','dock.down','dock.cancel']);
  const g=fixture();g.down();g.document.emit('pointercancel',{pointerId:1});assert.equal(g.calls.at(-1)[0],'dock.cancel');
  const h=fixture();h.down();h.up(50,3);let prevented=false;h.bar.emit('click',{detail:1,preventDefault(){prevented=true;}});assert.equal(prevented,false);
  h.frame(16);assert.equal(h.commits(),0,'a tap/cancel frame must never navigate');
});
