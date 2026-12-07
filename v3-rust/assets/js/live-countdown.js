/* A single user-started countdown. Android renders each tick from absolute timestamps. */
(function (w) {
  'use strict';
  w.bindLiveCountdown = function (ui) {
    var host = w.OffworkLive;
    if (!host || typeof host.start !== 'function') return null;
    var key = 'offwork.live.session.v1', session = null, offer = null, state = 'disabled';
    try { session = JSON.parse(localStorage.getItem(key)); } catch (_) {}
    var button = document.createElement('button'), hint = document.createElement('p');
    button.id = 'liveCountdownBtn'; button.className = 'btn ghost small block'; button.type = 'button';
    hint.className = 'hint'; hint.id = 'liveCountdownHint'; button.setAttribute('aria-describedby', hint.id);
    ui.after.after(button, hint);
    function remember(value) {
      session = value;
      try { if (value) localStorage.setItem(key, JSON.stringify(value)); else localStorage.removeItem(key); } catch (_) {}
    }
    function render() {
      var name = offer && offer.kind === 'out' ? '下班' : '上班';
      var permission = state === 'permission' || state === 'channel';
      var label = session ? '暂停系统倒计时' : permission ? '设置倒计时通知权限' : offer ? '开启' + name + '系统倒计时' : '暂无系统倒计时';
      var message = permission ? '请允许应用通知并开启倒计时通知类别，然后返回手动开启。' : state === 'error' ? '系统倒计时操作失败，请重试。' : session ? '系统倒计时已开启，可在通知栏查看。' : offer ? '仅开启本次倒计时。小米超级岛由系统决定是否展示。' : '上班前、弹性打卡窗口或打卡后，可开启本次倒计时。';
      if (button.textContent !== label) button.textContent = label;
      if (hint.textContent !== message) hint.textContent = message;
      button.disabled = !session && !offer && !permission;
    }
    function status() {
      try { state = String(host.status());
        if (state !== 'running') remember(null);
        else if (!session || session.kind !== String(host.kind())) { host.stop(); remember(null); state = 'disabled'; }
      } catch (_) { state = 'error'; }
      render();
    }
    function stop() {
      try { host.stop(); state = 'disabled'; remember(null); } catch (_) { state = 'error'; }
      render();
    }
    function sync(next) {
      if ((offer && next && offer.id === next.id && offer.end === next.end) || (!offer && !next && !session)) return;
      offer = next;
      if (session && (!next || session.id !== next.id || session.start >= next.end)) { stop(); return; }
      if (session && session.end !== next.end) {
        try { state = String(host.update(session.kind, session.start, next.end)); } catch (_) { state = 'error'; }
        if (state === 'running') { session.end = next.end; remember(session); }
        else { host.stop(); remember(null); }
      }
      render();
    }
    button.addEventListener('click', function () {
      if (session) { stop(); return; }
      if (state === 'permission' || state === 'channel') { ui.permissions(); return; }
      if (!offer || offer.end <= Date.now()) return;
      var start = offer.start || Date.now();
      try { state = String(host.start(offer.kind, start, offer.end)); } catch (_) { state = 'error'; }
      if (state === 'running') remember({kind:offer.kind, id:offer.id, start:start, end:offer.end});
      render();
    });
    status();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) status(); });
    w.addEventListener('focus',status);
    return {sync:sync};
  };
})(window);
