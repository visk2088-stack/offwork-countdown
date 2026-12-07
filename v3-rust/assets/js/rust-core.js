/* Synchronous, local WebView → JNI bridge. A plain browser keeps preview mode. */
(() => {
  'use strict';
  const native = window.OffworkNative;
  const available = !!native && typeof native.call === 'function';
  function call(op, args = {}) {
    if (!available) throw new Error('Rust core requires the Android host');
    const reply = JSON.parse(native.call(op, JSON.stringify(args)));
    if (!reply || !reply.ok) throw new Error(`${op}: ${reply?.error || 'invalid bridge response'}`);
    return reply.value;
  }
  if (available) {
    if (call('core.version') !== 1) throw new Error('Incompatible Rust core');
    call('core.reset');
  }
  window.RustCore = Object.freeze({available, call});
})();
