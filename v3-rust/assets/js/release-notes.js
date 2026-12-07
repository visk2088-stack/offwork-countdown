// Newest entries first. All strings are inserted as text, never markup.
(function () {
  const entries = window.OFFWORK_RELEASE_NOTES.filter(entry => entry.confirmed);
  const list = document.getElementById('releaseEntries');
  if (!entries.length) return;
  document.getElementById('releaseSummary').textContent = '更新日志 · ' + entries[0].version;
  function append(parent, tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.appendChild(node);
    return node;
  }
  for (const entry of entries) {
    const section = document.createElement('section');
    append(section, 'h3', entry.version + '（构建 ' + entry.code + '）');
    const changes = document.createElement('ul');
    for (const change of entry.changes) append(changes, 'li', change);
    section.appendChild(changes);
    append(section, 'p', '技术栈：' + entry.stack.join('、')).className = 'hint';
    list.appendChild(section);
  }
})();
