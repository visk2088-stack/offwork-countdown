/* Bind the original WCalc API to the stateful Rust engine. Browser previews keep calc.js. */
(function (win) {
  'use strict';
  var C = win.WCalc, rust = win.RustCore;
  if (!C || !rust || !rust.available) return;

  // Never send wallpaper or custom audio data through a synchronous WebView bridge.
  var keys = ['flexStart','flexEnd','offStart','offEnd','lunchStart','lunchEnd','payMode',
    'dayRate','monthlySalary','annualSalary','hourlyRate','pieceRate','workDaysPerMonth',
    'salary','salaryMode'];
  var lastKey, plan;
  function call(name, args) { return rust.call('business.' + name, args); }
  function configure(cfg) {
    var small = {};
    cfg = cfg || {};
    keys.forEach(function (k) { if (cfg[k] !== undefined) small[k] = cfg[k]; });
    var key = JSON.stringify(small);
    if (key !== lastKey) {
      var normalized = C.normalize(small);
      keys.forEach(function (k) { small[k] = normalized[k]; });
      plan = call('configure', small);
      lastKey = key;
    }
    return plan;
  }
  // Resolve wall times via the device's calendar instead of assuming all days have 24 hours.
  function context(p, record, now) {
    now = now || new Date();
    var y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
    function at(delta, minute) { return +new Date(y, m, d + delta, 0, minute); }
    return { record: record || null, calendar: {
      now: +now, date: C.dateKey(now), midnight: at(0,0),
      clockDate: record && record.clockInAt ? C.dateKey(new Date(Number(record.clockInAt))) : null,
      flexStart: at(0,p.flexStart), flexEnd: at(0,p.flexEnd), offStart: at(0,p.offStart),
      nextOffStart: at(1,p.offStart), lunches: [-2,-1,0,1].map(function (day) {
        return [at(day,p.lunchStart), at(day,p.lunchStart + p.lunchMinutes)];
      })
    } };
  }
  C.plan = function (cfg) { return Object.assign({}, configure(cfg)); };
  C.state = function (cfg, record, now) { return call('state', context(configure(cfg), record, now)); };
  C.isCurrentShift = function (cfg, record, now) { return call('current', context(configure(cfg), record, now)); };
  C.offAt = function (start, cfg) { configure(cfg); return call('offAt', { start: Number(start) }); };
  C.makeupPay = function (cfg, hours) { configure(cfg); return call('makeupPay', { hours: Number(hours) || 0 }); };
  if (win.document && win.document.addEventListener) {
    function syncVisibility() { call('foreground', { visible: !win.document.hidden }); }
    win.document.addEventListener('visibilitychange', syncVisibility);
    syncVisibility();
  }
})(window);
