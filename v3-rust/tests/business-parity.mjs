// cargo build --manifest-path core/Cargo.toml --example bridge_probe
// node tests/business-parity.mjs [path-to-bridge_probe]
// Exercises the real browser adapter + stateful Rust core, using v3.0.5 as oracle.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { spawn } from 'node:child_process';
import readline from 'node:readline';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
if (!isMainThread) {
  const child = spawn(workerData.exe, [], { stdio: ['pipe', 'pipe', 'inherit'] });
  const bytes = new Uint8Array(workerData.buffer, 8);
  const meta = new Int32Array(workerData.buffer, 0, 2);
  function reply(line) {
    const data = Buffer.from(line);
    if (data.length > bytes.length) throw Error('test reply buffer exceeded');
    bytes.set(data);
    Atomics.store(meta, 1, data.length);
    Atomics.store(meta, 0, 1);
    Atomics.notify(meta, 0);
  }
  readline.createInterface({ input: child.stdout }).on('line', reply);
  child.on('error', e => reply(JSON.stringify({ ok:false, error:e.message })));
  parentPort.on('message', msg => {
    if (msg === null) { child.stdin.end(); parentPort.close(); }
    else child.stdin.write(msg + '\n');
  });
} else {
  const exe = path.resolve(process.argv[2] || path.join(root, 'core', 'target', 'debug', 'examples', process.platform === 'win32' ? 'bridge_probe.exe' : 'bridge_probe'));
  fs.accessSync(exe);
  const buffer = new SharedArrayBuffer(1024 * 1024);
  const meta = new Int32Array(buffer, 0, 2);
  const worker = new Worker(new URL(import.meta.url), {workerData: {exe, buffer}});
  let calls = 0, cases = 0;
  const context = vm.createContext({ Date, console, OffworkNative: {call(op,args) {
    calls++;
    Atomics.store(meta, 0, 0);
    worker.postMessage(JSON.stringify({op,args:JSON.parse(args)}));
    assert.notEqual(Atomics.wait(meta, 0, 0, 10000), 'timed-out', op);
    return Buffer.from(buffer, 8, meta[1]).toString();
  }}});
  context.window = context.self = context;
  const load = name => vm.runInContext(fs.readFileSync(path.join(root,'assets','js',name), 'utf8'), context, {filename:name});
  function equal(a,b,label) {
    if (typeof a === 'number' && typeof b === 'number' && Number.isFinite(a) && Number.isFinite(b)) {
      const tolerance = Number.isInteger(a) && Number.isInteger(b) ? 0 : 1e-10 * Math.max(1,Math.abs(a));
      assert.ok(Math.abs(a-b) <= tolerance, `${label}: ${a} vs ${b}`);
    } else if (a && b && typeof a === 'object' && typeof b === 'object') {
      assert.deepEqual(Object.keys(a).sort(),Object.keys(b).sort(),label);
      for (const k of Object.keys(a)) equal(a[k],b[k],`${label}.${k}`);
    } else assert.equal(a,b,label);
  }
  try {
    load('rust-core.js'); load('calc.js');
    const original = {...context.WCalc};
    load('business-bridge.js');
    const updated = context.WCalc;
    for (const zone of ['Asia/Shanghai','America/New_York']) {
      process.env.TZ = zone;
      for (const date of ['2026-03-08','2026-11-01']) {
        for (const schedule of [{}, {flexStart:'21:00',flexEnd:'22:00',offStart:'06:00',offEnd:'07:00',lunchStart:'23:45',lunchEnd:'00:30'}]) {
          for (const payMode of ['day','month','year','piece','hour']) {
            const cfg = original.normalize({...schedule,payMode});
            const start = new Date(`${date}T${cfg.flexStart}:00`);
            for (const minutes of [-90,0,179.5,200,450,540,630]) {
              const now = new Date(+start + minutes * 60000);
              const today = minutes < 0 ? null : {date:original.dateKey(start), clockInAt:+start, pieces:7};
              const label = `${zone} ${date} ${cfg.flexStart} ${payMode} ${minutes}`;
              const expected = original.state(cfg,today,now);
              const actual = {...updated.state(cfg,today,now)};
              delete actual.foreground; // Rust additionally reports lifecycle and record validity.
              delete actual.currentShift;
              if (zone === 'America/New_York' && minutes < 0 && payMode !== 'piece') {
                expected.remainMs = Math.max(0, start.getTime() - now.getTime());
              }
              if (zone === 'America/New_York' && payMode === 'piece') {
                // v3.0.5 used midnight + elapsed minutes on DST transition days.
                // For wall-clock schedules verify the corrected plan directly.
                assert.equal(actual.plannedClockIn, +new Date(`${original.dateKey(now)}T${cfg.flexStart}:00`), label);
                assert.ok(actual.progress >= 0 && actual.progress <= 1, label);
                assert.equal(actual.earned, expected.earned, label);
              } else equal(expected,actual,label);
              cases++;
            }
          }
        }
      }
    }
    assert.ok(calls >= cases, 'snapshot was not routed through native bridge');
    console.log(`PASS ${cases} snapshots (${calls} native calls)`);
  } finally { worker.postMessage(null); }
}
