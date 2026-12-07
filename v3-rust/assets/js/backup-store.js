/* The journal is written before any data keys. Recover before mobile.js reads them. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OffworkBackupStore = factory();
})(this, function () {
  'use strict';
  var journal = 'offwork_mobile_import_journal_v1';
  function recover(store, keys) {
    var text = store.getItem(journal);
    if (text === null) return false;
    var saved = JSON.parse(text);
    if (!saved || typeof saved !== 'object' || Array.isArray(saved) || Object.keys(saved).some(function (k) {
      return keys.indexOf(k) < 0 || (saved[k] !== null && typeof saved[k] !== 'string');
    })) throw Error('导入恢复记录损坏，请先保留本地数据。');
    // Undo growing writes before restoring any larger old values (quota can be tight).
    Object.keys(saved).forEach(function (k) { if (store.getItem(k) !== saved[k]) store.removeItem(k); });
    Object.keys(saved).forEach(function (k) { if (saved[k] !== null) store.setItem(k,saved[k]); });
    store.removeItem(journal);
    return true;
  }
  function commit(store, keys, plan) {
    if (store.getItem(journal) !== null) throw Error('请刷新页面，先恢复上一次导入。');
    if (keys.some(function (k) { return store.getItem(k) !== plan.before[k]; })) throw Error('本地记录在预览后有变化，请重新选择文件。');
    var rollback = {}, changed = Object.keys(plan.writes);
    if (!changed.length) return;
    changed.forEach(function (k) { if (keys.indexOf(k)<0) throw Error('未知的数据项'); rollback[k] = plan.before[k]; });
    store.setItem(journal,JSON.stringify(rollback));
    try {
      changed.forEach(function (k) { store.setItem(k,plan.writes[k]); });
      store.removeItem(journal);
    } catch (err) { recover(store,keys); throw err; }
  }
  function pack(store, keys) {
    var values = {};
    keys.forEach(function (k) { var value=store.getItem(k); if (value!==null) values[k]=value; });
    if (!Object.keys(values).length) throw Error('暂无已保存的数据。');
    return JSON.stringify({format:'offwork-local-storage', version:1, storage:values});
  }
  return {recover:recover, commit:commit, pack:pack};
});
