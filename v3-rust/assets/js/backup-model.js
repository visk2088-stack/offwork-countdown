/* Import planning only: the caller owns preview, persistence and rollback. Load after calc.js. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./calc.js'));
  else root.OffworkBackupModel = factory(root.WCalc);
})(typeof window !== 'undefined' ? window : this, function (calc) {
  'use strict';
  const keys = Object.freeze(['config', 'today', 'history', 'reminders', 'extra_incomes'].map(n => 'offwork_mobile_' + n + '_v1'));
  const [CONFIG, TODAY, HISTORY, REMINDERS, EXTRA] = keys;
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const text = (v, max) => typeof v === 'string' && Array.from(v).length <= max && !/[<>\x00-\x1f\x7f]/.test(v);
  const number = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
  const stamp = v => Number.isSafeInteger(v) && v > 0 && v <= 253402300799999;
  const id = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(v);
  const hasWork = r => !!(r.clockInAt || r.clockOutAt || r.actualClockInAt || r.pieces);
  const equal = (a,b) => a === b || (object(a) && object(b) && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => own(b,k) && a[k] === b[k]));
  function shape(v, fields) { return object(v) && Object.keys(v).every(k => fields.includes(k)); }
  function validDate(v) { return typeof v === 'string' && !!calc.parseDateKey(v); }
  function record(r, historical) {
    const fields = ['date','clockInAt','clockOutAt','actualClockInAt','pieces'];
    if (historical) fields.push('manual','hours','pay','createdAt');
    if (!shape(r, fields) || !validDate(r.date)) return false;
    for (const k of ['clockInAt','clockOutAt','actualClockInAt']) if (r[k] != null && !stamp(r[k])) return false;
    if ((r.clockOutAt && (!r.clockInAt || r.clockOutAt < r.clockInAt)) || (r.actualClockInAt && !r.clockInAt)) return false;
    if (own(r,'pieces') && (!Number.isSafeInteger(r.pieces) || r.pieces < 0)) return false;
    if (own(r,'manual') && typeof r.manual !== 'boolean') return false;
    if (own(r,'hours') && !number(r.hours,0,24)) return false;
    if (own(r,'pay') && !number(r.pay,0,Number.MAX_SAFE_INTEGER)) return false;
    if (own(r,'createdAt') && !stamp(r.createdAt)) return false;
    return !historical || hasWork(r) || (r.manual === true && own(r,'hours') && own(r,'pay'));
  }
  function validItem(key,r) {
    if (key === REMINDERS) return shape(r,['id','text','at']) && id(r.id) && text(r.text,60) && r.text.trim() && stamp(r.at);
    return shape(r,['id','month','source','amount','createdAt']) && id(r.id) && typeof r.month === 'string' && validDate(r.month+'-01') && text(r.source,20) && r.source.trim() && number(r.amount,0.01,Number.MAX_SAFE_INTEGER) && (!own(r,'createdAt') || stamp(r.createdAt) || r.createdAt === 0);
  }
  // Use the original config normalizer as the field schema, rejecting coercion/clamping.
  function validSetting(k,v) {
    if (!own(calc.DEFAULTS,k) || typeof v !== typeof calc.DEFAULTS[k]) return false;
    if (k === 'soundClip') return v === '' || (/^UklGR[A-Za-z0-9+/]*={0,2}$/.test(v) && v.length <= 213392);
    if (k === 'wallpaper') return v === '' || (v.length <= 3.5*1024*1024 && /^data:image\/(?:png|jpe?g|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(v));
    if (typeof v === 'string' && !text(v,90)) return false;
    return calc.normalize({[k]:v})[k] === v;
  }
  function current(r, cfg, now) {
    if (r.date === calc.dateKey(now)) return true;
    if (!r.clockInAt || cfg.payMode === 'piece' || r.date !== calc.dateKey(new Date(r.clockInAt))) return false;
    const midnight = calc.startOfDay(now), next = new Date(midnight), startMinute = calc.parseTime(cfg.flexStart);
    next.setHours(0,startMinute,0,0);
    const end = r.clockInAt + ((calc.parseTime(cfg.offStart)-startMinute+1440)%1440)*60000;
    return r.clockInAt < +now && (!r.clockOutAt || r.clockOutAt >= midnight) && end >= midnight && +now < Math.max(end,+next);
  }
  function plan(raw, storage, now) {
    now = new Date(now);
    if (!Number.isFinite(+now)) throw Error('缺少有效的导入时间');
    if (!object(raw)) throw Error('备份格式有误');
    let dump = raw;
    if (own(raw,'format') || own(raw,'version') || own(raw,'storage')) {
      if (raw.format !== 'offwork-local-storage' || raw.version !== 1 || !object(raw.storage)) throw Error('备份格式或版本不支持');
      dump = raw.storage;
    }
    if (!keys.some(k => own(dump,k))) throw Error('文件没有已知的下班倒计时数据键');
    const before = {}, writes = {}, local = {}, imported = {};
    let added = 0, conflicts = 0, duplicates = 0, ignored = Object.keys(dump).filter(k => !keys.includes(k)).length;
    for (const k of keys) {
      const s = typeof storage.getItem === 'function' ? storage.getItem(k) : (own(storage,k) ? storage[k] : null);
      before[k] = s == null ? null : s;
      if (s != null) {
        try { local[k] = JSON.parse(s); } catch (_) { throw Error('本机数据格式异常，已保留原数据：'+k); }
        if (!(k === REMINDERS || k === EXTRA ? Array.isArray(local[k]) : object(local[k]))) throw Error('本机数据结构异常，已保留原数据：'+k);
      }
      if (!own(dump,k)) continue;
      if (typeof dump[k] !== 'string' || dump[k].length > 8*1024*1024) { ignored++; continue; }
      try { imported[k] = JSON.parse(dump[k]); } catch (_) { ignored++; }
    }
    const config = Object.assign(Object.create(null),local[CONFIG]);
    if (own(imported,CONFIG)) {
      let changed = false;
      if (!object(imported[CONFIG])) ignored++;
      else for (const [k,v] of Object.entries(imported[CONFIG])) {
        if (!validSetting(k,v)) { ignored++; continue; }
        if (config[k] === v) { duplicates++; continue; }
        if (own(config,k) && config[k] !== calc.DEFAULTS[k]) { conflicts++; continue; }
        config[k] = v; changed = true; added++;
      }
      if (changed) writes[CONFIG] = JSON.stringify(config);
    }
    if (own(imported,TODAY)) {
      const next = imported[TODAY], old = local[TODAY];
      if (!record(next,false) || !hasWork(next) || !current(next,calc.normalize(config),now)) ignored++;
      else if (old && equal(old,next)) duplicates++;
      else if (old && (hasWork(old) || !record(old,false))) conflicts++;
      else { writes[TODAY] = JSON.stringify(next); added++; }
    }
    if (own(imported,HISTORY)) {
      const merged = Object.assign(Object.create(null),local[HISTORY]);
      let changed = false;
      if (!object(imported[HISTORY])) ignored++;
      else for (const [date,r] of Object.entries(imported[HISTORY])) {
        if (!validDate(date) || !record(r,true) || r.date !== date) { ignored++; continue; }
        if (own(merged,date)) { if (equal(merged[date],r)) duplicates++; else conflicts++; continue; }
        merged[date] = r; changed = true; added++;
      }
      if (changed) writes[HISTORY] = JSON.stringify(merged);
    }
    for (const k of [REMINDERS,EXTRA]) {
      if (!own(imported,k)) continue;
      if (!Array.isArray(imported[k])) { ignored++; continue; }
      const merged = (local[k] || []).slice(), byId = new Map(merged.filter(object).map(r => [r.id,r]));
      let changed = false;
      for (const r of imported[k]) {
        if (!validItem(k,r) || (k === REMINDERS && r.at <= +now)) { ignored++; continue; }
        if (byId.has(r.id)) { if (equal(byId.get(r.id),r)) duplicates++; else conflicts++; continue; }
        byId.set(r.id,r); merged.push(r); changed = true; added++;
      }
      if (changed) writes[k] = JSON.stringify(merged);
    }
    return {writes, before, summary:`合并 ${added} 项，重复 ${duplicates} 项，冲突 ${conflicts} 项（保留本机），忽略 ${ignored} 项。`};
  }
  return Object.freeze({plan, keys});
});
