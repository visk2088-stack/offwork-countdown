const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const backup = require('../assets/js/backup-model.js');
function fixture() {
  const values = new Map(), controls = new Map();
  const node = id => { if (!controls.has(id)) controls.set(id,{}); return controls.get(id); };
  const store = { getItem:k=>values.has(k)?values.get(k):null, setItem:(k,v)=>values.set(k,v), removeItem:k=>values.delete(k) };
  let reloads=0, exported;
  const win={document:{getElementById:node}, OffworkBackupModel:backup, OffworkBackupStore:require('../assets/js/backup-store.js'), localStorage:store, addEventListener(){},location:{reload(){reloads++;}},OffworkBackup:{save(text){exported=text;}},Blob};
  win.window=win;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/js/backup-ui.js'),'utf8'),win);
  return {node,store,reloads:()=>reloads,exported:()=>exported};
}
test('pick -> preview -> cancel or merge -> repeat -> export', async()=>{
  const f=fixture(), config=backup.keys[0], content = JSON.stringify({[config]:JSON.stringify({nickname:'明月'})});
  async function pick(){const n=f.node('backupFile');n.files=[{name:'old.json',size:content.length,text:async()=>content}];await n.onchange();}
  await pick();assert.equal(f.node('backupActions').hidden,false);assert.equal(f.store.getItem(config),null);
  f.node('backupCancel').onclick();assert.equal(f.store.getItem(config),null);
  await pick();f.node('backupApply').onclick();assert.equal(JSON.parse(f.store.getItem(config)).nickname,'明月');assert.equal(f.reloads(),1);
  await pick();assert.equal(f.node('backupActions').hidden,true);
  f.node('backupExport').onclick();assert.equal(JSON.parse(f.exported()).storage[config],f.store.getItem(config));
});
