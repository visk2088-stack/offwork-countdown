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

  var DEFAULTS = Object.freeze({
    nickname: '小可爱',
    petName: '鲸鲸',
    dayRate: 551.72,
    flexStart: '09:00',
    flexEnd: '10:00',
    offStart: '18:00',
    offEnd: '19:00',
    lunchStart: '12:00',
    lunchEnd: '13:30',
    theme: 'blueberry',
    sound: true,
    topmost: true,
    autoStart: false,
    opacity: 0.85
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
      petName: cleanText(raw.petName, DEFAULTS.petName, 6),
      dayRate: cleanNumber(migrateDayRate(raw), DEFAULTS.dayRate, 0.01, 1000000),
      flexStart: timeOr(raw.flexStart, DEFAULTS.flexStart),
      flexEnd: timeOr(raw.flexEnd, DEFAULTS.flexEnd),
      offStart: timeOr(raw.offStart, DEFAULTS.offStart),
      offEnd: timeOr(raw.offEnd, DEFAULTS.offEnd),
      lunchStart: timeOr(raw.lunchStart, DEFAULTS.lunchStart),
      lunchEnd: timeOr(raw.lunchEnd, DEFAULTS.lunchEnd),
      theme: pickEnum(raw.theme, THEMES, DEFAULTS.theme),
      sound: toBool(raw.sound, DEFAULTS.sound),
      topmost: toBool(raw.topmost, DEFAULTS.topmost),
      autoStart: toBool(raw.autoStart, DEFAULTS.autoStart),
      opacity: cleanNumber(raw.opacity, DEFAULTS.opacity, 0.5, 1)
    };
  }

  function validate(cfg) {
    var errors = [];
    var flexStart = parseTime(cfg.flexStart);
    var flexEnd = parseTime(cfg.flexEnd);
    var offStart = parseTime(cfg.offStart);
    var offEnd = parseTime(cfg.offEnd);
    var lunchStart = parseTime(cfg.lunchStart);
    var lunchEnd = parseTime(cfg.lunchEnd);

    if (!(Number(cfg.dayRate) > 0)) {
      errors.push({ field: 'dayRate', message: '日薪要填一个大于 0 的数字哦' });
    }
    if (flexStart === null || flexEnd === null) {
      errors.push({ field: 'flexEnd', message: '上班时间格式不对' });
    } else if (flexEnd <= flexStart) {
      errors.push({ field: 'flexEnd', message: '最晚上班时间要晚于最早上班时间' });
    }
    if (offStart === null || offEnd === null) {
      errors.push({ field: 'offEnd', message: '下班时间格式不对' });
    } else if (offEnd <= offStart) {
      errors.push({ field: 'offEnd', message: '最晚下班时间要晚于最早下班时间' });
    }
    if (flexStart !== null && flexEnd !== null && offStart !== null && offEnd !== null) {
      var flexSpan = flexEnd - flexStart;
      var offSpan = offEnd - offStart;
      if (flexSpan <= 0 || offSpan <= 0) {
        errors.push({ field: 'flexEnd', message: '弹性时间窗口不能为空' });
      } else if (flexSpan !== offSpan) {
        errors.push({
          field: 'offEnd',
          message: '上班窗口和下班窗口的弹性时长要一样（比如都留 1 小时）'
        });
      } else if (offStart <= flexStart) {
        errors.push({ field: 'offStart', message: '下班时间要晚于上班时间' });
      }
    }
    if (lunchStart === null || lunchEnd === null || lunchEnd <= lunchStart) {
      errors.push({ field: 'lunchStart', message: '午休的开始时间要早于结束时间' });
    } else if (flexStart !== null && offStart !== null) {
      if (lunchStart < flexStart || lunchEnd > offStart) {
        errors.push({ field: 'lunchStart', message: '午休时间要落在上班时间内' });
      }
      var workSpan = offStart - flexStart;
      var lunchSpan = lunchEnd - lunchStart;
      if (lunchSpan >= workSpan) {
        errors.push({ field: 'lunchEnd', message: '午休不能比上班时间还长呀' });
      }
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

    var duration = Math.max(60, offStart - flexStart);
    var lunch = Math.max(0, lunchEnd - lunchStart);
    var paidMinutes = Math.max(30, duration - lunch);
    var dailyPay = Number(cfg.dayRate) || 0;
    var perSecond = dailyPay / (paidMinutes * 60);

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
      dailyPay: dailyPay,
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
    var start = dayStart + p.flexStart * 60000;
    var end = dayStart + p.flexEnd * 60000;
    return Math.min(Math.max(now.getTime(), start), end);
  }

  function lunchWindow(clockInMs, cfg) {
    var p = plan(cfg);
    var dayStart = startOfDay(new Date(clockInMs));
    return {
      start: dayStart + p.lunchStart * 60000,
      end: dayStart + p.lunchEnd * 60000
    };
  }

  function offAt(clockInMs, cfg) {
    return clockInMs + plan(cfg).durationMinutes * 60000;
  }

  function paidElapsedMs(clockInMs, endMs, cfg) {
    var p = plan(cfg);
    var off = offAt(clockInMs, cfg);
    var stop = Math.min(endMs, off);
    if (stop <= clockInMs) return 0;
    var span = stop - clockInMs;
    var lunch = lunchWindow(clockInMs, cfg);
    var overlap = Math.max(0, Math.min(stop, lunch.end) - Math.max(clockInMs, lunch.start));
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
      if (isFinite(parsed) && dateKey(new Date(parsed)) === dateKey(now)) clockInMs = parsed;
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
    normalize: normalize,
    validate: validate,
    plan: plan,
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
