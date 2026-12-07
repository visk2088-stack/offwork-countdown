/*!
 * 下班倒计时桌面小组件 · 计算核心
 * 浏览器（window.WCalc）和 Electron 主进程（require）共用。
 * 工资按「天」计算：每天工作 9 小时（含午休 1.5 小时），计薪 7.5 小时。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.WCalc = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var THEMES = [
    { id: 'blueberry', name: '鲸鱼蓝', emoji: '🐋' },
    { id: 'strawberry', name: '草莓奶昔', emoji: '🍓' },
    { id: 'matcha', name: '抹茶奶盖', emoji: '🍵' },
    { id: 'peach', name: '蜜桃乌龙', emoji: '🍑' },
    { id: 'grape', name: '葡萄汽水', emoji: '🍇' }
  ];

  var PAY_MODES = [
    { id: 'day', name: '日薪', unit: '元 / 天' },
    { id: 'month', name: '月薪', unit: '元 / 月' },
    { id: 'year', name: '年薪', unit: '元 / 年' },
    { id: 'hour', name: '时薪', unit: '元 / 小时' },
    { id: 'piece', name: '计件', unit: '元 / 件' }
  ];

  var WALLPAPERS = [
    { id: 'aurora', name: '极光', emoji: '🌌' },
    { id: 'peach', name: '蜜桃', emoji: '🍑' },
    { id: 'mint', name: '薄荷', emoji: '🌿' },
    { id: 'grape', name: '葡萄', emoji: '🍇' },
    { id: 'midnight', name: '午夜', emoji: '🌙' }
  ];

  var DEFAULTS = Object.freeze({
    nickname: '主人',
    petName: '吃干饭的蓝色大肥鱼',
    dayRate: 551.72,
    payMode: 'day',
    monthlySalary: 10000,
    annualSalary: 120000,
    hourlyRate: 60,
    pieceRate: 10,
    workDaysPerMonth: 21.75,
    flexStart: '09:00',
    flexEnd: '10:00',
    offStart: '18:00',
    offEnd: '19:00',
    lunchStart: '12:00',
    lunchEnd: '13:30',
    theme: 'blueberry',
    material: 'clear',
    sound: true,
    soundMode: 'default',
    soundNotes: '1353',
    soundClip: '',
    soundFileName: '',
    topmost: true,
    autoStart: false,
    opacity: 0.85,
    wallpaperPreset: 'aurora',
    wallpaper: ''
  });

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  /** "09:30" / "9:30" -> 570 分钟，非法返回 null */
  function parseTime(value) {
    if (typeof value !== 'string') return null;
    var m = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
    if (!m) return null;
    var h = Number(m[1]);
    var min = Number(m[2]);
    if (h > 23 || min > 59) return null;
    return h * 60 + min;
  }

  function fmtHM(minutes) {
    if (minutes === null || minutes === undefined || !isFinite(minutes)) return '--:--';
    var m = ((Math.round(minutes) % 1440) + 1440) % 1440;
    return pad2(Math.floor(m / 60)) + ':' + pad2(m % 60);
  }

  function fmtClock(ms) {
    var total = Math.max(0, Math.ceil((Number(ms) || 0) / 1000));
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = total % 60;
    return pad2(h) + ':' + pad2(m) + ':' + pad2(s);
  }

  function clockParts(ms) {
    var total = Math.max(0, Math.ceil((Number(ms) || 0) / 1000));
    return {
      h: pad2(Math.floor(total / 3600)),
      m: pad2(Math.floor((total % 3600) / 60)),
      s: pad2(total % 60)
    };
  }

  function fmtHuman(ms) {
    var total = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    if (h > 0) return h + '小时' + (m > 0 ? m + '分' : '');
    if (m > 0) return m + '分';
    return total + '秒';
  }

  function fmtMoney(value, digits) {
    var d = digits === undefined ? 2 : digits;
    var n = Number(value);
    if (!isFinite(n)) n = 0;
    var parts = n.toFixed(d).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  }

  function fmtRate(value) {
    var n = Number(value) || 0;
    var digits = n >= 10 ? 2 : n >= 1 ? 3 : 4;
    var text = n.toFixed(digits);
    if (text.indexOf('.') > -1) text = text.replace(/0+$/, '');
    if (text.indexOf('.') === -1) return text + '.00';
    if (text.split('.')[1].length === 1) return text + '0';
    return text;
  }

  function cleanText(value, fallback, max) {
    var text = typeof value === 'string' ? value.replace(/[\r\n\t]+/g, ' ').trim() : '';
    if (!text) return fallback;
    var chars = Array.from(text);
    if (chars.length > max) text = chars.slice(0, max).join('');
    return text;
  }

  function cleanNumber(value, fallback, min, max) {
    var n = Number(value);
    if (!isFinite(n)) return fallback;
    n = Math.min(max, Math.max(min, n));
    return Math.round(n * 100) / 100;
  }

  function pickEnum(value, list, fallback) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === value) return value;
    }
    return fallback;
  }

  function toBool(value, fallback) {
    if (value === undefined || value === null || value === '') return fallback;
    if (typeof value === 'string') return !(value === 'false' || value === '0' || value === 'off');
    return Boolean(value);
  }

  function timeOr(value, fallback) {
    var t = parseTime(value);
    return t === null ? fallback : fmtHM(t);
  }

  /** 从旧版「月薪/时薪」配置平滑迁移到日薪 */
  function migrateDayRate(raw) {
    if (raw && raw.dayRate !== undefined && raw.dayRate !== null && raw.dayRate !== '') {
      return raw.dayRate;
    }
    if (!raw) return DEFAULTS.dayRate;
    var salary = Number(raw.salary);
    if (!isFinite(salary) || salary <= 0) return DEFAULTS.dayRate;
    if (raw.salaryMode === 'monthly') {
      var days = Number(raw.workDaysPerMonth);
      if (isFinite(days) && days > 0) return salary / days;
    }
    if (raw.salaryMode === 'hourly') {
      return salary * 7.5;
    }
    return salary;
  }

  function normalize(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    return {
      nickname: cleanText(raw.nickname, DEFAULTS.nickname, 8),
      petName: cleanText(raw.petName, DEFAULTS.petName, 16),
      dayRate: cleanNumber(migrateDayRate(raw), DEFAULTS.dayRate, 0.01, 100000000),
      payMode: pickEnum(raw.payMode, PAY_MODES, DEFAULTS.payMode),
      monthlySalary: cleanNumber(raw.monthlySalary, DEFAULTS.monthlySalary, 0.01, 100000000),
      annualSalary: cleanNumber(raw.annualSalary, DEFAULTS.annualSalary, 0.01, 100000000),
      hourlyRate: cleanNumber(raw.hourlyRate, DEFAULTS.hourlyRate, 0.01, 1000000),
      pieceRate: cleanNumber(raw.pieceRate, DEFAULTS.pieceRate, 0.01, 1000000),
      workDaysPerMonth: cleanNumber(raw.workDaysPerMonth, DEFAULTS.workDaysPerMonth, 1, 31),
      flexStart: timeOr(raw.flexStart, DEFAULTS.flexStart),
      flexEnd: timeOr(raw.flexEnd, DEFAULTS.flexEnd),
      offStart: timeOr(raw.offStart, DEFAULTS.offStart),
      offEnd: timeOr(raw.offEnd, DEFAULTS.offEnd),
      lunchStart: timeOr(raw.lunchStart, DEFAULTS.lunchStart),
      lunchEnd: timeOr(raw.lunchEnd, DEFAULTS.lunchEnd),
      theme: pickEnum(raw.theme, THEMES, DEFAULTS.theme),
      material: ['opaque', 'clear', 'frosted'].indexOf(raw.material) >= 0 ? raw.material : DEFAULTS.material,
      sound: toBool(raw.sound, DEFAULTS.sound),
      soundMode: ['file', 'melody'].indexOf(raw.soundMode) >= 0 ? raw.soundMode : 'default',
      soundNotes: /^[1-7]{1,8}$/.test(raw.soundNotes) ? String(raw.soundNotes) : DEFAULTS.soundNotes,
      soundClip: typeof raw.soundClip === 'string' && raw.soundClip.startsWith('UklGR') &&
        raw.soundClip.length <= 213392 ? raw.soundClip : '',
      soundFileName: cleanText(raw.soundFileName, '', 90),
      topmost: toBool(raw.topmost, DEFAULTS.topmost),
      autoStart: toBool(raw.autoStart, DEFAULTS.autoStart),
      opacity: cleanNumber(raw.opacity, DEFAULTS.opacity, 0.5, 1),
      wallpaperPreset: pickEnum(raw.wallpaperPreset, WALLPAPERS, DEFAULTS.wallpaperPreset),
      wallpaper: cleanWallpaper(raw.wallpaper)
    };
  }

  function cleanWallpaper(value) {
    if (typeof value !== 'string' || !value) return '';
    if (!/^data:image\/(png|jpe?g|webp);base64,[a-z0-9+/=\s]+$/i.test(value)) return '';
    // 本地存储一般只有 5MB 左右，超大图片直接丢掉，避免把设置写坏
    if (value.length > 3.5 * 1024 * 1024) return '';
    return value;
  }

  function validate(cfg) {
    cfg = normalize(cfg);
    var errors = [];
    var flexStart = parseTime(cfg.flexStart);
    var flexEnd = parseTime(cfg.flexEnd);
    var offStart = parseTime(cfg.offStart);
    var offEnd = parseTime(cfg.offEnd);
    var lunchStart = parseTime(cfg.lunchStart);
    var lunchEnd = parseTime(cfg.lunchEnd);

    if (!(Number(cfg.dayRate) > 0) && cfg.payMode === 'day') {
      errors.push({ field: 'dayRate', message: '日薪要填一个大于 0 的数字哦' });
    }
    if (cfg.payMode === 'month' && !(Number(cfg.monthlySalary) > 0)) {
      errors.push({ field: 'monthlySalary', message: '月薪要填一个大于 0 的数字哦' });
    }
    if (cfg.payMode === 'year' && !(Number(cfg.annualSalary) > 0)) {
      errors.push({ field: 'annualSalary', message: '年薪要填一个大于 0 的数字哦' });
    }
    if (cfg.payMode === 'hour' && !(Number(cfg.hourlyRate) > 0)) {
      errors.push({ field: 'hourlyRate', message: '时薪要填一个大于 0 的数字哦' });
    }
    if (cfg.payMode === 'piece' && !(Number(cfg.pieceRate) > 0)) {
      errors.push({ field: 'pieceRate', message: '单件工资要填一个大于 0 的数字哦' });
    }
    if ((cfg.payMode === 'month' || cfg.payMode === 'year') &&
        !(Number(cfg.workDaysPerMonth) >= 1 && Number(cfg.workDaysPerMonth) <= 31)) {
      errors.push({ field: 'workDaysPerMonth', message: '每月计薪天数要在 1–31 天之间' });
    }
    return errors;
  }

  function plan(cfg) {
    var flexStart = parseTime(cfg.flexStart);
    var flexEnd = parseTime(cfg.flexEnd);
    var offStart = parseTime(cfg.offStart);
    var offEnd = parseTime(cfg.offEnd);
    var lunchStart = parseTime(cfg.lunchStart);
    var lunchEnd = parseTime(cfg.lunchEnd);
    if (flexStart === null) flexStart = parseTime(DEFAULTS.flexStart);
    if (flexEnd === null) flexEnd = parseTime(DEFAULTS.flexEnd);
    if (offStart === null) offStart = parseTime(DEFAULTS.offStart);
    if (offEnd === null) offEnd = parseTime(DEFAULTS.offEnd);
    if (lunchStart === null) lunchStart = parseTime(DEFAULTS.lunchStart);
    if (lunchEnd === null) lunchEnd = parseTime(DEFAULTS.lunchEnd);

    // 上下班和午休完全自定义：只按时间差计算，不再强制固定窗口或固定午休。
    var duration = offStart - flexStart;
    if (duration < 0) duration += 1440;
    var lunch = lunchEnd - lunchStart;
    if (lunch < 0) lunch += 1440;
    var lunchOverlap = 0;
    for (var offset = -1440; offset <= 1440; offset += 1440) {
      var start = lunchStart + offset;
      lunchOverlap += Math.max(0, Math.min(flexStart + duration, start + lunch) - Math.max(flexStart, start));
    }
    var paidMinutes = Math.max(0, duration - lunchOverlap);
    var paidHours = paidMinutes / 60;
    var payMode = pickEnum(cfg.payMode, PAY_MODES, DEFAULTS.payMode);
    var workDaysPerMonth = Number(cfg.workDaysPerMonth) || DEFAULTS.workDaysPerMonth;
    var dailyPay;
    if (payMode === 'month') {
      dailyPay = (Number(cfg.monthlySalary) || 0) / workDaysPerMonth;
    } else if (payMode === 'year') {
      dailyPay = (Number(cfg.annualSalary) || 0) / (workDaysPerMonth * 12);
    } else if (payMode === 'hour') {
      dailyPay = (Number(cfg.hourlyRate) || 0) * paidHours;
    } else if (payMode === 'piece') {
      dailyPay = Number(cfg.pieceRate) || 0;
    } else {
      dailyPay = Number(cfg.dayRate) || 0;
    }
    var perSecond = paidMinutes > 0 ? dailyPay / (paidMinutes * 60) : 0;
    if (payMode === 'piece') perSecond = 0;
    var monthlyPay = dailyPay * workDaysPerMonth;

    return {
      flexStart: flexStart,
      flexEnd: flexEnd,
      offStart: offStart,
      offEnd: offEnd,
      lunchStart: lunchStart,
      lunchEnd: lunchEnd,
      durationMinutes: duration,
      lunchMinutes: lunch,
      paidMinutes: paidMinutes,
      paidHours: paidHours,
      payMode: payMode,
      pieceRate: Number(cfg.pieceRate) || 0,
      workDaysPerMonth: workDaysPerMonth,
      dailyPay: dailyPay,
      monthlyPay: monthlyPay,
      annualPay: monthlyPay * 12,
      perSecond: perSecond,
      perMinute: perSecond * 60,
      perHour: perSecond * 3600,
      paidSeconds: paidMinutes * 60
    };
  }

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  }

  function dateKey(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function monthKey(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1);
  }

  function parseDateKey(key) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''));
    if (!m) return null;
    var date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (date.getFullYear() !== Number(m[1]) || date.getMonth() !== Number(m[2]) - 1 || date.getDate() !== Number(m[3])) {
      return null;
    }
    return date;
  }

  /** 正常打卡会被限制在弹性窗口内 */
  function effectiveClockIn(now, cfg) {
    var p = plan(cfg);
    var dayStart = startOfDay(now);
    // 不再把打卡时间夹到某个固定窗口，任何时间打卡都按实际时间计算。
    return now.getTime();
  }

  function lunchWindow(at, cfg) {
    var p = plan(cfg);
    var date = new Date(at);
    var localMinute = date.getHours() * 60 + date.getMinutes();
    if (p.lunchEnd < p.lunchStart && localMinute < p.lunchEnd) date.setDate(date.getDate() - 1);
    date.setHours(0, 0, 0, 0);
    var start = new Date(date);
    start.setMinutes(p.lunchStart);
    date.setMinutes(p.lunchStart + p.lunchMinutes);
    return {
      start: start.getTime(),
      end: date.getTime()
    };
  }

  /**
   * 补卡当天的收入默认值（半天按比例折算）。
   * 日薪 / 月薪 / 年薪 / 时薪都按 plan() 的日薪 × 上班时长 / 标准计薪工时；
   * 计件没有固定工时折算，返回 null，让用户手填。
   * hours 为 0 返回 0；标准计薪工时为 0 的极端配置下按全天日薪算。
   */
  function makeupPay(cfg, hours) {
    cfg = normalize(cfg);
    var p = plan(cfg);
    if (p.payMode === 'piece') return null;
    var h = Number(hours);
    if (!isFinite(h) || h <= 0) return 0;
    if (!(p.paidHours > 0)) return Math.round(p.dailyPay * 100) / 100;
    return Math.round((p.dailyPay * h / p.paidHours) * 100) / 100;
  }

  function offAt(clockInMs, cfg) {
    return clockInMs + plan(cfg).durationMinutes * 60000;
  }

  function isCurrentShift(cfg, record, now) {
    if (!record) return false;
    if (record.date === dateKey(now)) return true;
    if (cfg.payMode === 'piece' || !record.clockInAt) return false;
    if (record.clockOutAt && Number(record.clockOutAt) < startOfDay(now)) return false;
    var start = Number(record.clockInAt);
    if (!isFinite(start) || record.date !== dateKey(new Date(start)) || start >= now.getTime()) return false;
    var end = offAt(start, cfg);
    var nextStart = new Date(now);
    nextStart.setHours(0, parseTime(cfg.flexStart), 0, 0);
    return end >= startOfDay(now) && now.getTime() < Math.max(end, nextStart.getTime());
  }

  function paidElapsedMs(clockInMs, endMs, cfg) {
    var p = plan(cfg);
    var off = offAt(clockInMs, cfg);
    var stop = Math.min(endMs, off);
    if (stop <= clockInMs) return 0;
    var span = stop - clockInMs;
    var lunch = lunchWindow(clockInMs, cfg);
    var overlap = Math.max(0, Math.min(stop, lunch.end) - Math.max(clockInMs, lunch.start));
    var finalLunch = lunchWindow(stop, cfg);
    if (finalLunch.start !== lunch.start)
      overlap += Math.max(0, Math.min(stop, finalLunch.end) - Math.max(clockInMs, finalLunch.start));
    return Math.min(p.paidSeconds * 1000, Math.max(0, span - overlap));
  }

  /**
   * 当前完整状态。
   * today: { date, clockInAt, clockOutAt, actualClockInAt }
   */
  function state(cfg, today, now) {
    cfg = normalize(cfg);
    now = now instanceof Date ? now : new Date();
    var p = plan(cfg);
    var nowMs = now.getTime();
    var dayStart = startOfDay(now);
    var flexStartMs = dayStart + p.flexStart * 60000;
    var flexEndMs = dayStart + p.flexEnd * 60000;
    var lunch = lunchWindow(nowMs, cfg);

    var clockInMs = null;
    if (today && today.clockInAt) {
      var parsed = Number(today.clockInAt);
      if (isFinite(parsed) && (dateKey(new Date(parsed)) === dateKey(now) || isCurrentShift(cfg, today, now)))
        clockInMs = parsed;
    }
    var clockOutMs = null;
    if (today && today.clockOutAt) {
      var parsedOut = Number(today.clockOutAt);
      if (isFinite(parsedOut) && (!clockInMs || parsedOut >= clockInMs)) clockOutMs = parsedOut;
    }

    var result = {
      now: nowMs,
      plan: p,
      clockInAt: clockInMs,
      clockOutAt: clockOutMs,
      mode: 'ready',
      offAt: null,
      remainMs: 0,
      workedMs: 0,
      paidMs: 0,
      paidRemainMs: 0,
      earned: 0,
      progress: 0,
      lunchRemainMs: 0,
      untilLunchMs: 0,
      plannedClockIn: null,
      late: false,
      early: false
    };

    if (p.payMode === 'piece') {
      var pieces = today && isFinite(Number(today.pieces)) ? Math.max(0, Math.floor(Number(today.pieces))) : 0;
      var pieceRate = Number(cfg.pieceRate) || 0;
      var plannedInMs = dayStart + p.flexStart * 60000;
      var plannedOffMs = dayStart + p.offStart * 60000;
      if (plannedOffMs <= plannedInMs) plannedOffMs += 1440 * 60000;
      result.pieces = pieces;
      result.earned = pieces * pieceRate;
      result.plannedClockIn = plannedInMs;
      result.offAt = plannedOffMs;
      var payEndMs = Math.min(nowMs, plannedOffMs);
      result.paidMs = payEndMs > plannedInMs ? paidElapsedMs(plannedInMs, payEndMs, cfg) : 0;
      result.paidRemainMs = Math.max(0, p.paidSeconds * 1000 - result.paidMs);
      result.progress = p.paidSeconds > 0 ? result.paidMs / (p.paidSeconds * 1000) : 0;
      result.workedMs = Math.max(0, Math.min(nowMs, plannedOffMs) - plannedInMs);
      result.remainMs = Math.max(0, plannedOffMs - nowMs);
      result.lunchRemainMs = Math.max(0, lunch.end - nowMs);
      result.untilLunchMs = Math.max(0, lunch.start - nowMs);
      if (nowMs < plannedInMs) result.mode = 'before';
      else if (nowMs >= plannedOffMs) {
        result.mode = 'done';
        result.progress = 1;
        result.remainMs = 0;
      } else if (nowMs >= lunch.start && nowMs < lunch.end) result.mode = 'lunch';
      else result.mode = 'working';
      return result;
    }

    var plannedIn = effectiveClockIn(now, cfg);
    result.plannedClockIn = plannedIn;
    result.offAt = offAt(plannedIn, cfg);

    if (!clockInMs) {
      if (nowMs < flexStartMs) result.mode = 'before';
      else if (nowMs > flexEndMs) {
        result.mode = 'late';
        result.late = true;
      } else result.mode = 'ready';
      result.remainMs = Math.max(0, flexStartMs - nowMs);
      result.untilLunchMs = Math.max(0, lunch.start - nowMs);
      return result;
    }

    result.offAt = offAt(clockInMs, cfg);
    var isEarlyOut = clockOutMs && clockOutMs < result.offAt;
    var ended = (clockOutMs && nowMs >= clockOutMs) || nowMs >= result.offAt;

    if (ended) {
      result.mode = 'done';
      if (!clockOutMs || clockOutMs > result.offAt) clockOutMs = result.offAt;
      result.clockOutAt = clockOutMs;
      result.early = Boolean(isEarlyOut);
    } else if (nowMs >= lunch.start && nowMs < lunch.end) {
      result.mode = 'lunch';
    } else {
      result.mode = 'working';
    }

    var payEnd = clockOutMs && clockOutMs < result.offAt ? clockOutMs : Math.min(nowMs, result.offAt);
    result.paidMs = paidElapsedMs(clockInMs, payEnd, cfg);
    result.earned = (p.dailyPay * result.paidMs) / (p.paidSeconds * 1000);
    result.progress = p.paidSeconds > 0 ? result.paidMs / (p.paidSeconds * 1000) : 0;
    result.workedMs = Math.max(0, Math.min(nowMs, result.offAt) - clockInMs);
    result.remainMs = Math.max(0, result.offAt - nowMs);
    result.paidRemainMs = Math.max(0, p.paidSeconds * 1000 - result.paidMs);
    result.lunchRemainMs = Math.max(0, lunch.end - nowMs);
    result.untilLunchMs = Math.max(0, lunch.start - nowMs);
    if (result.mode === 'done') {
      result.remainMs = 0;
      if (result.progress > 1) result.progress = 1;
    }
    return result;
  }

  function greeting(date) {
    var h = (date instanceof Date ? date : new Date()).getHours();
    if (h < 5) return '夜深啦';
    if (h < 9) return '早上好呀';
    if (h < 12) return '上午好呀';
    if (h < 14) return '中午好呀';
    if (h < 18) return '下午好呀';
    if (h < 22) return '晚上好呀';
    return '夜深啦';
  }

  return {
    DEFAULTS: DEFAULTS,
    THEMES: THEMES,
    PAY_MODES: PAY_MODES,
    WALLPAPERS: WALLPAPERS,
    normalize: normalize,
    isCurrentShift: isCurrentShift,
    validate: validate,
    plan: plan,
    makeupPay: makeupPay,
    state: state,
    greeting: greeting,
    parseTime: parseTime,
    fmtHM: fmtHM,
    fmtClock: fmtClock,
    clockParts: clockParts,
    fmtHuman: fmtHuman,
    fmtMoney: fmtMoney,
    fmtRate: fmtRate,
    dateKey: dateKey,
    monthKey: monthKey,
    parseDateKey: parseDateKey,
    startOfDay: startOfDay,
    effectiveClockIn: effectiveClockIn,
    offAt: offAt
  };
});
