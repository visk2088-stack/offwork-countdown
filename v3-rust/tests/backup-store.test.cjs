const test = require('node:test');
const assert = require('node:assert/strict');
const tx = require('../assets/js/backup-store.js');
const journal = 'offwork_mobile_import_journal_v1';
function store(init = {}) {
  const map = new Map(Object.entries(init));
  return { getItem(k) { return map.get(k) ?? null; }, setItem(k,v) { map.set(k,String(v)); }, removeItem(k) { map.delete(k); } };
}
const keys = ['one','two'];
const plan = {before:{one:'old',two:null},writes:{one:'new',two:'add'}};
test('commit checks original snapshot including untouched keys', () => {
  const s=store({one:'old',two:'changed elsewhere'});
  assert.throws(()=>tx.commit(s,keys,plan)); assert.equal(s.getItem('one'),'old');
});
test('quota error rolls back all writes', () => {
  const s=store({one:'old'}), set=s.setItem;
  s.setItem = (k,v) => { if(k==='two') throw Error('quota');set(k,v); };
  assert.throws(()=>tx.commit(s,keys,plan)); assert.equal(s.getItem('one'),'old'); assert.equal(s.getItem('two'),null); assert.equal(s.getItem(journal),null);
});
test('first open after interrupted transaction restores old values', () => {
  const s=store({[journal]:JSON.stringify(plan.before),one:'new',two:'add'});
  assert.equal(tx.recover(s,keys),true); assert.equal(s.getItem('one'),'old'); assert.equal(s.getItem('two'),null); assert.equal(tx.recover(s,keys),false);
});
test('export whitelists data, produces string values, excludes unrelated keys', () => {
  const s=store({one:'{"a":1}',unrelated:'secret'});
  assert.deepEqual(JSON.parse(tx.pack(s,keys)), {format:'offwork-local-storage',version:1,storage:{one:'{"a":1}'}});
});
