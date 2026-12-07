// Run: node --test tests/business-bridge.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { plan } = require('../assets/js/calc.js');
function fixture(available) {
  const calls = [], handlers = {};
  const browser = { Date, document: { hidden: false, addEventListener(name, handler) { handlers[name] = handler; } },
    RustCore: { available, call(op, args) {
      calls.push([op, args]);
      if (op === 'business.configure') return plan(args);
      if (op === 'business.state') return { currentShift: true };
      return null;
    } }
  };
  browser.window = browser.self = browser;
  for (const script of ['calc.js', 'business-bridge.js']) {
    vm.runInNewContext(readFileSync(join(__dirname, '../assets/js',script), 'utf8'), browser);
  }
  return { browser, C:browser.WCalc, calls, handlers };
}
test('one request per ordinary snapshot; only send calculation config when it changes', () => {
  const { C, calls } = fixture(true);
  const cfg = C.normalize({ wallpaper: 'data:image/png;base64,AAAA' });
  const at = new Date(2026,0,5,9,0);
  C.state(cfg, null, at);
  C.state(cfg, null, at);
  cfg.flexStart = '08:30';
  C.state(cfg, null, at);
  assert.deepEqual(calls.map(([op])=>op), ['business.foreground','business.configure','business.state','business.state','business.configure','business.state']);
  assert(!('wallpaper' in calls[1][1]));
  assert(!('soundClip' in calls[1][1]));
  assert.equal(calls[5][1].calendar.flexStart, +new Date(2026,0,5,8,30));
});
test('forward both visibility transitions', () => {
  const { browser, calls, handlers } = fixture(true);
  for (const hidden of [true,false]) { browser.document.hidden = hidden; handlers.visibilitychange(); }
  assert.deepEqual(calls.map(([,v])=>v.visible),[true,false,true]);
});
test('browser preview retains original WCalc', () => {
  const { C, calls } = fixture(false);
  assert.equal(C.makeupPay(C.DEFAULTS,3.75),275.86);
  assert.equal(C.state(C.DEFAULTS,null,new Date(2026,0,5,9,15)).mode,'ready');
  assert.equal(calls.length,0);
});
