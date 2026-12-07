// node tests/ui-live-countdown.cjs
const {strict:a}=require('node:assert'),vm=require('node:vm'),fs=require('node:fs');
const calls=[], storage=new Map(), events={}, controls=[];let native='disabled',kind='',permission=0;
const host={status:()=>native,kind:()=>kind,start(k,s,e){calls.push(['start',k,s,e]);kind=k;return native='running'},update(k,s,e){calls.push(['update',k,s,e]);return native},stop(){calls.push(['stop']);native='disabled'}};
const window={OffworkLive:host,addEventListener(k,f){events[k]=f}},document={createElement(){return {setAttribute(){},addEventListener(k,f){this[k]=f}}},addEventListener(k,f){events[k]=f}};
vm.runInNewContext(fs.readFileSync(require.resolve('../assets/js/live-countdown.js'),'utf8'),{window,document,Date,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
const ui={after:{after(...nodes){controls.push(...nodes)}},permissions(){permission++}};
let binding=window.bindLiveCountdown(ui);const button=controls[0],end=Date.now()+3600000;
const incoming={kind:'in',id:'today:before',end},out={kind:'out',id:'out:1',start:end-7200000,end:end+3600000};
binding.sync(incoming);a.equal(calls.length,0);button.click();a.equal(calls[0][1],'in');
for(let i=0;i<500;i++)binding.sync({...incoming});a.equal(calls.length,1);
binding.sync({...incoming,end:end+1});a.equal(calls[1][0],'update');a.equal(calls[0][2],calls[1][2]);
binding.sync(out);a.deepEqual(calls[2],['stop']);button.click();a.deepEqual(calls[3],['start','out',out.start,out.end]);
button.click();a.deepEqual(calls[4],['stop']);binding.sync(out);a.equal(calls.length,5);
native='permission';events.focus();button.click();a.equal(permission,1);a.equal(calls.length,5);
native='disabled';events.focus();button.click();a.deepEqual(calls[5],['start','out',out.start,out.end]);
binding=window.bindLiveCountdown(ui);binding.sync(null);a.deepEqual(calls[6],['stop']);
console.log('PASS: explicit clock-in/out, 500 unchanged ticks without update, settings deadline change, punch, pause, permission flow and stale restore.');
