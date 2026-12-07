/* Loaded after rust-core.js, before mobile.js. Rust owns movement and landing. */
(function (w) {
  'use strict';
  function bindAndroid(ui, host) {
    var bar = ui.bar, pill = ui.pill, tabs = Array.from(bar.querySelectorAll('.dock-btn'));
    var revision = 0, previous = '', active = false;
    function setActive(value) {
      if (active === value) return;
      active = value;
      // Android owns only the moving indicator. Keep the accessible DOM labels in place.
      pill.style.visibility = value ? 'hidden' : '';
      if (!value && !document.hidden) ui.resume();
    }
    function refresh() {
      var index = ui.index(), bounds = bar.getBoundingClientRect();
      var rects = tabs.map(function (tab) { return tab.getBoundingClientRect(); });
      var lefts = rects.map(function (r) { return r.left - bounds.left; });
      ui.position(index);
      var p = pill.getBoundingClientRect();
      // The absolute pill is relative to the padding edge, unlike the tab coordinates.
      var origin = bar.clientLeft;
      var config = {left:bounds.left, top:bounds.top, width:bounds.width, height:bounds.height,
        anchors:lefts.map(function (x,i) { return x + origin + rects[i].width/2; }),
        widths:rects.map(function (r) { return r.width; }), pillTop:p.top, pillHeight:p.height,
        index:index, blocked:document.hidden || ui.blocked() || !bounds.width || !bounds.height,
        viewportWidth:window.innerWidth, dpr:window.devicePixelRatio,
        material:document.documentElement.dataset.material || 'clear', theme:document.documentElement.dataset.theme || ''};
      var key = JSON.stringify(config);
      if (key === previous) return;
      previous = key; config.revision = ++revision;
      host.configure(JSON.stringify(config));
      setActive(false);
    }
    w.offworkDockRefresh = function () { previous = ''; refresh(); };
    w.offworkDockActive = function (value, rev) {
      if (rev === revision) setActive(!!value && !document.hidden && !ui.blocked());
    };
    w.offworkDockCommit = function (index, rev) {
      if (rev !== revision || !Number.isInteger(index) || index < 0 || index > 3) return;
      if (!document.hidden && !ui.blocked() && index !== ui.index()) ui.commit(index);
      setActive(false);
    };
    var observe = new MutationObserver(refresh);
    document.querySelectorAll('.modal,dialog').forEach(function (node) {
      observe.observe(node,{attributes:true,attributeFilter:['hidden','open']});
    });
    observe.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-material','style']});
    if (w.ResizeObserver) { var size = new ResizeObserver(refresh); [bar].concat(tabs).forEach(function (n) { size.observe(n); }); }
    w.addEventListener('resize',refresh);
    if (w.visualViewport) w.visualViewport.addEventListener('resize',refresh);
    document.addEventListener('visibilitychange',refresh);
    refresh();
    return {layout:refresh, isActive:function () { return active; }};
  }
  w.DockBridge = { bind: function (ui) {
    if (w.OffworkDock && typeof w.OffworkDock.configure === 'function') return bindAndroid(ui,w.OffworkDock);
    var core = w.RustCore;
    if (!core || !core.available || !w.PointerEvent) return null;
    var bar = ui.bar, pill = ui.pill, tabs = Array.from(bar.querySelectorAll('.dock-btn'));
    var centers, widths, state, pointer = null, pending = null, raf = 0;
    var startX, startY, dragging = false, blockClick = false, ready = false;
    var commitOnSettle = false;
    var contacts = new Set();
    function call(op, args) {
      if (op === 'up') commitOnSettle = true;
      else if (op === 'layout' || op === 'cancel' || op === 'down') commitOnSettle = false;
      return core.call('dock.' + op, args);
    }
    function paint() {
      var x = state.position, i = 0;
      while (i < centers.length - 2 && x > centers[i + 1]) i++;
      var mix = Math.max(0, Math.min(1, (x - centers[i]) / (centers[i+1] - centers[i])));
      var width = widths[i] + (widths[i+1] - widths[i]) * mix;
      if (pill.style.width !== width + 'px') pill.style.width = width + 'px';
      pill.style.transform = 'translate3d(' + (x - width / 2) + 'px,0,0)';
      bar.style.setProperty('--dock-light-x', x + 'px');
    }
    function layout(index) {
      if (raf) cancelAnimationFrame(raf);
      pointer = pending = null; dragging = false; raf = 0;
      // Match the original dockTabMetrics reference (outer border edge).
      var left = bar.getBoundingClientRect().left;
      var rects = tabs.map(function (tab) { return tab.getBoundingClientRect(); });
      centers = rects.map(function (r) { return r.left + r.width/2 - left; });
      widths = rects.map(function (r) { return r.width; });
      ready = widths.every(function (v) { return v > 0; });
      if (!ready) return;
      state = call('layout', { anchors: centers, index: index });
      paint();
    }
    function schedule() { if (!raf) raf = requestAnimationFrame(frame); }
    function frame(t) {
      raf = 0;
      if (pending) { state = call('move', pending); pending = null; }
      else if (state.settling) state = call('frame', {t: t});
      paint();
      if (state.settling) schedule();
      else if (pointer === null && commitOnSettle) {
        commitOnSettle = false;
        if (ui.index() !== state.selected) ui.commit(state.selected);
      }
    }
    function cancel() {
      if (pointer === null) return;
      blockClick = true; pending = pointer = null; dragging = false;
      state = call('cancel', {t: performance.now()}); schedule();
    }
    document.addEventListener('pointerdown', function (e) {
      contacts.add(e.pointerId);
      if (contacts.size > 1) cancel();
      else blockClick = false;
    }, true);
    bar.addEventListener('pointerdown', function (e) {
      if (!ready || contacts.size !== 1 || !e.isPrimary || e.button !== 0 || ui.blocked()) return;
      startX = e.clientX; startY = e.clientY; pointer = e.pointerId;
      // A new press takes control at the last painted position, even mid-spring.
      dragging = state.settling;
      state = call('down', {x: startX, t: e.timeStamp});
      try { e.target.setPointerCapture(pointer); } catch (_) { /* system already released */ }
    });
    document.addEventListener('pointermove', function (e) {
      if (pointer !== e.pointerId) return;
      var dx = Math.abs(e.clientX - startX), dy = Math.abs(e.clientY - startY);
      if (!dragging && dy > 5 && dy > dx) { cancel(); return; }
      // Taps retain button semantics. Subpixel motion is submitted even before drag recognition.
      if (dx > 4) dragging = true;
      pending = {x: e.clientX, t: e.timeStamp}; schedule();
    }, true);
    document.addEventListener('pointerup', function (e) {
      contacts.delete(e.pointerId);
      if (pointer !== e.pointerId) return;
      pointer = null;
      if (pending) { state = call('move', pending); pending = null; }
      dragging = dragging || Math.abs(e.clientX-startX) > 4;
      blockClick = dragging;
      state = dragging ? call('up', {x:e.clientX,t:e.timeStamp}) : call('cancel', {t:e.timeStamp});
      dragging = false; schedule();
    }, true);
    document.addEventListener('pointercancel', function (e) {
      contacts.delete(e.pointerId); if (pointer === e.pointerId) cancel();
    }, true);
    bar.addEventListener('lostpointercapture', function (e) { if (pointer === e.pointerId) cancel(); });
    bar.addEventListener('click', function (e) {
      if (blockClick && e.detail !== 0) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    function interruptions() {
      if (pointer !== null) cancel();
      else if (ready && state.settling) {
        state = call('cancel', {t: performance.now()}); schedule();
      }
      contacts.clear();
    }
    w.addEventListener('blur', interruptions);
    document.addEventListener('visibilitychange', function () { if (document.hidden) interruptions(); });
    bar.classList.add('rust-dock');
    function resize() { layout(ui.index()); }
    w.addEventListener('resize', resize);
    if (w.ResizeObserver) new ResizeObserver(resize).observe(bar);
    resize();
    return { layout: layout };
  }};
})(window);
