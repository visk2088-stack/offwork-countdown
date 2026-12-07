(function (win) {
  'use strict';
  var model = win.OffworkBackupModel, tx = win.OffworkBackupStore;
  var get = function (id) { return document.getElementById(id); };
  var status = get('backupStatus'), file = get('backupFile'), actions = get('backupActions');
  var pending, generation = 0, maxBytes = 12 * 1024 * 1024;
  function reset(message) { pending = null; generation++; actions.hidden = true; file.value = ''; status.textContent = message; }
  function error(err) { return err && err.name === 'QuotaExceededError' ? '本地空间不足，导入已撤销。' : (err.message || '读取失败，请重试。'); }
  try { if (tx.recover(win.localStorage,model.keys)) reset('已恢复上次导入前的数据。'); }
  catch (err) { reset(error(err)); get('backupPick').disabled = true; }
  get('backupPick').onclick = function () { reset('选择 JSON 文件后，可先核对合并结果。'); file.click(); };
  get('backupCancel').onclick = function () { reset('已取消，记录未变动。'); };
  file.onchange = async function () {
    var chosen = file.files && file.files[0], ticket = ++generation;
    if (!chosen) return;
    try {
      if (chosen.size > maxBytes) throw Error('文件超过 12 MiB。');
      var text = await chosen.text();
      if (ticket !== generation) return;
      var raw;
      try { raw = JSON.parse(text.replace(/^\uFEFF/,'')); } catch (_) { throw Error('文件不是有效的 JSON 备份。'); }
      pending = model.plan(raw,win.localStorage,new Date());
      status.textContent = chosen.name + ' · ' + pending.summary;
      actions.hidden = !Object.keys(pending.writes).length;
    } catch (err) { if (ticket === generation) reset(error(err)); }
  };
  get('backupApply').onclick = function () {
    if (!pending) return;
    try {
      tx.commit(win.localStorage,model.keys,pending);
      reset('已合并，正在加载记录。'); win.location.reload();
    } catch (err) { reset(error(err)); }
  };
  get('backupExport').onclick = function () {
    try {
      var text = tx.pack(win.localStorage,model.keys);
      var blob = new Blob([text],{type:'application/json'});
      if (blob.size > maxBytes) throw Error('备份超过 12 MiB。');
      if (win.OffworkBackup && typeof win.OffworkBackup.save === 'function') {
        status.textContent = '请选择备份的保存位置。'; win.OffworkBackup.save(text); return;
      }
      var url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url; link.download = 'offwork-backup-' + new Date().toISOString().slice(0,10) + '.json';
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); },30000);
      status.textContent = '已发起 JSON 备份下载。';
    } catch (err) { status.textContent = error(err); }
  };
  win.addEventListener('offwork-backup-saved',function (event) {
    status.textContent = event.detail === true ? '备份已保存。' : '未保存备份，可重新选择位置。';
  });
})(window);
