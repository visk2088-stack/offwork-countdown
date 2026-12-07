/*!
 * 下班倒计时 · 手机版逻辑
 * 数据全部保存在手机本地 localStorage，不需要电脑/网络。
 */
(function () {
  'use strict';

  var C = window.WCalc;
  var $ = function (id) { return document.getElementById(id); };
  var el = {
    app: $('app'),
    statsBtn: $('statsBtn'),
    settingsBtn: $('settingsBtn'),
    dayPill: $('dayPill'),
    greetText: $('greetText'),
    stageLabel: $('stageLabel'),
    clock: $('clock'),
    doneBadge: $('doneBadge'),
    stageSub: $('stageSub'),
    earnCard: $('earnCard'),
    earnLabel: $('earnLabel'),
    earned: $('earned'),
    rateText: $('rateText'),
    earnGoal: $('earnGoal'),
    creditLayer: $('creditLayer'),
    progressFill: $('progressFill'),
    progressLeft: $('progressLeft'),
    progressRight: $('progressRight'),
    clockInBtn: $('clockInBtn'),
    clockOutBtn: $('clockOutBtn'),
    actionNote: $('actionNote'),
    earlyBtn: $('earlyBtn'),
    speech: $('speech'),
    pet: $('pet'),
    foot: $('foot'),
    settingsPanel: $('settingsPanel'),
    settingsClose: $('settingsClose'),
    saveSettings: $('saveSettings'),
    settingsError: $('settingsError'),
    statsPanel: $('statsPanel'),
    statsClose: $('statsClose'),
    addMakeupBtn: $('addMakeupBtn'),
    prevMonth: $('prevMonth'),
    nextMonth: $('nextMonth'),
    monthLabel: $('monthLabel'),
    statMoney: $('statMoney'),
    statDays: $('statDays'),
    statHours: $('statHours'),
    recordList: $('recordList'),
    earlyModal: $('earlyModal'),
    earlyTitle: $('earlyTitle'),
    earlyTime: $('earlyTime'),
    earlyError: $('earlyError'),
    earlyCancel: $('earlyCancel'),
    earlyOk: $('earlyOk'),
    openEarlyBtn: $('openEarlyBtn'),
    openStatsBtn: $('openStatsBtn'),
    makeupModal: $('makeupModal'),
    makeupDate: $('makeupDate'),
    makeupError: $('makeupError'),
    makeupCancel: $('makeupCancel'),
    makeupOk: $('makeupOk'),
    confirmBox: $('confirmBox'),
    confirmText: $('confirmText'),
    confirmYes: $('confirmYes'),
    confirmNo: $('confirmNo'),
    toast: $('toast'),
    momentBanner: $('momentBanner'),
    confettiLayer: $('confettiLayer'),
    resetTodayBtn: $('resetTodayBtn'),
    dayRateHint: $('dayRateHint'),
    flexHint: $('flexHint'),
    lunchHint: $('lunchHint')
  };

  var THEME_GRADIENTS = {
    blueberry: 'linear-gradient(135deg, #d6e0ff, #8fa9ff)',
    strawberry: 'linear-gradient(135deg, #ffe0ea, #ff9fba)',
    matcha: 'linear-gradient(135deg, #ddf2e2, #9ad4a8)',
    peach: 'linear-gradient(135deg, #ffe8d5, #ffbd8e)',
    grape: 'linear-gradient(135deg, #ebe2ff, #bea6ff)'
  };
  var DAY_NAMES = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  var WORKING_LINES = [
    '一起加油，我在旁边陪着你 🐋',
    '不许摸鱼太久哦…才怪 😏',
    '要不要喝口水呀？',
    '再坚持一下下，下班就自由啦',
    '今天也辛苦啦，摸摸头 🫧',
    '我帮你盯着时间，放心～',
    '鲸鲸觉得你超棒的 💙'
  ];
  var PET_LINES = [
    '嘿嘿，被摸到啦～',
    '鲸鲸最喜欢你了 🐋',
    '再摸一次也可以哦',
    '我才没有偷看你的屏幕呢',
    '加油加油，我在陪着你 💙',
    '休息一下眼睛吧，看看我 🌊'
  ];

  var CONFIG_KEY = 'offwork_mobile_config_v1';
  var TODAY_KEY = 'offwork_mobile_today_v1';
  var HISTORY_KEY = 'offwork_mobile_history_v1';

  var config = loadConfig();
  var today = loadToday();
  var history = loadHistory();
  var currentState = null;
  var lastMode = null;
  var settingsOpen = false;
  var statsOpen = false;
  var previewTheme = null;
  var statsCursor = startOfMonth(new Date());
  var statsRecords = [];
  var speechTimer = null;
  var toastTimer = null;
  var bannerTimer = null;
  var confirmAction = null;
  var audioCtx = null;
  var workingLineIndex = 0;
  var petLineIndex = 0;
  var lastCreditSecond = 0;
  var historySignature = '';

  boot();

  /* ---------------- 本地存储 ---------------- */

  function loadJSON(key, fallback) {
    try {
      var text = localStorage.getItem(key);
      return text ? JSON.parse(text) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      showToast('本地存储空间不足，设置可能没保存');
    }
  }

  function loadConfig() {
    return C.normalize(loadJSON(CONFIG_KEY, C.DEFAULTS));
  }

  function loadToday() {
    var raw = loadJSON(TODAY_KEY, null);
    var key = C.dateKey(new Date());
    if (!raw || raw.date !== key) return blankToday();
    return {
      date: key,
      clockInAt: Number(raw.clockInAt) > 0 ? Number(raw.clockInAt) : null,
      clockOutAt: Number(raw.clockOutAt) > 0 ? Number(raw.clockOutAt) : null,
      actualClockInAt: Number(raw.actualClockInAt) > 0 ? Number(raw.actualClockInAt) : null
    };
  }

  function loadHistory() {
    var raw = loadJSON(HISTORY_KEY, {});
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  }

  function saveConfig() {
    saveJSON(CONFIG_KEY, config);
  }

  function saveToday() {
    saveJSON(TODAY_KEY, today);
  }

  function saveHistory() {
    saveJSON(HISTORY_KEY, history);
  }

  function blankToday() {
    return { date: C.dateKey(new Date()), clockInAt: null, clockOutAt: null, actualClockInAt: null };
  }

  function startOfMonth(date) {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  function dayTime(minutes, date) {
    return new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      Math.floor(minutes / 60),
      minutes % 60,
      0,
      0
    ).getTime();
  }

  /* ---------------- 启动 ---------------- */

  function boot() {
    buildThemes();
    bindUi();
    applyTheme();

    var now = new Date();
    if (today.date !== C.dateKey(now)) {
      today = blankToday();
      saveToday();
    }
    update(true);
    setDefaultSpeech(currentState ? currentState.mode : 'ready');
    syncTodayHistory();
    setInterval(update, 200);
    setInterval(function () {
      if (document.hidden || settingsOpen || statsOpen) return;
      if (lastMode === 'working') {
        workingLineIndex = (workingLineIndex + 1) % WORKING_LINES.length;
        setSpeech(WORKING_LINES[workingLineIndex], 7000);
      }
    }, 42000);
  }

  /* ---------------- 主循环 ---------------- */

  function update(force) {
    var now = new Date();
    if (today.date !== C.dateKey(now)) {
      today = blankToday();
      lastMode = null;
      saveToday();
    }
    var state = C.state(config, today, now);
    currentState = state;

    if (lastMode !== state.mode) {
      var previous = lastMode;
      lastMode = state.mode;
      onModeChange(previous, state);
    }
    paint(state, now, force);
    creditTick(state, now);
  }

  function onModeChange(previous, state) {
    el.app.dataset.mode = state.mode;
    if (previous === null) {
      setDefaultSpeech(state.mode);
      if (state.mode === 'done') syncTodayHistory();
      return;
    }
    if (state.mode === 'working' && (previous === 'ready' || previous === 'late' || previous === 'before')) {
      setDefaultSpeech('working');
      return;
    }
    if (state.mode === 'lunch' && previous !== 'lunch') {
      setDefaultSpeech('lunch');
      showBanner('🍱 午休时间到！好好吃饭呀');
      playChime('lunch');
      return;
    }
    if (state.mode === 'working' && previous === 'lunch') {
      setSpeech('吃饱饱啦，下午继续加油 ☕', 6000);
      showBanner('☕ 下午继续加油！');
      playChime('afternoon');
      return;
    }
    if (state.mode === 'done' && previous !== 'done') {
      setDefaultSpeech('done');
      celebrate();
      playChime('done');
      syncTodayHistory();
      return;
    }
    setDefaultSpeech(state.mode);
  }

  function paint(state, now) {
    var mode = state.mode;
    var p = state.plan;

    el.app.dataset.mode = mode;
    setText(el.greetText, C.greeting(now) + '，' + config.nickname);
    setText(el.dayPill, DAY_NAMES[now.getDay()] + ' · ' + (now.getMonth() + 1) + '/' + now.getDate());

    var clockText = '--:--:--';
    var doneVisible = mode === 'done';
    var canEditStart = mode === 'before' || mode === 'ready' || mode === 'late' || mode === 'working' || mode === 'lunch';

    if (mode === 'before') {
      setText(el.stageLabel, '距离弹性上班还有');
      clockText = C.fmtClock(dayTime(p.flexStart, now) - now.getTime());
      setText(el.stageSub, C.fmtHM(p.flexStart) + ' – ' + C.fmtHM(p.flexEnd) + ' 之间打卡都可以');
    } else if (mode === 'ready') {
      setText(el.stageLabel, '现在打卡，预计 ' + fmtTimeOfDay(state.offAt) + ' 下班');
      clockText = fmtClockOfDay(now);
      setText(el.stageSub, '弹性打卡还剩 ' + C.fmtHuman(dayTime(p.flexEnd, now) - now.getTime()));
    } else if (mode === 'late') {
      setText(el.stageLabel, '弹性打卡已经结束啦');
      clockText = fmtClockOfDay(now);
      setText(el.stageSub, '补打卡按 ' + C.fmtHM(p.flexEnd) + ' 起算 · ' + fmtTimeOfDay(state.offAt) + ' 下班');
    } else if (mode === 'working') {
      setText(el.stageLabel, '距离下班还有');
      clockText = C.fmtClock(state.remainMs);
      setText(el.stageSub, fmtTimeOfDay(state.clockInAt) + ' 上班 · 已上班 ' +
        C.fmtHuman(state.workedMs) + ' · ' + fmtTimeOfDay(state.offAt) + ' 下班');
    } else if (mode === 'lunch') {
      setText(el.stageLabel, '午休时间 · 距离下午上班');
      clockText = C.fmtClock(state.lunchRemainMs);
      setText(el.stageSub, '距离下班还有 ' + C.fmtHuman(state.remainMs) + ' · 吃饱饱再战 🍱');
    } else {
      setText(el.stageLabel, '今天已经下班啦');
      setText(el.stageSub, state.early
        ? '提前收工 · 今天计薪 ' + C.fmtHuman(state.paidMs)
        : '今天计薪 ' + C.fmtHuman(state.paidMs) + ' · 明天见 🐋');
    }

    el.clock.hidden = doneVisible;
    el.doneBadge.hidden = !doneVisible;
    if (!doneVisible) setText(el.clock, clockText);
    document.title = mode === 'working' ? '⏳ ' + C.fmtClock(state.remainMs) + ' · 下班倒计时' : '下班倒计时';

    var earnLabel;
    if (mode === 'working' || mode === 'lunch') earnLabel = '今天已经赚到';
    else if (mode === 'done') earnLabel = '今天一共赚到';
    else earnLabel = '今天还没开始赚';
    setText(el.earnLabel, earnLabel);
    setText(el.earned, C.fmtMoney(state.earned));
    setText(el.rateText, mode === 'lunch' ? '午休暂停 ⏸' : mode === 'done' ? '今天收官啦' : '每秒 +¥' + C.fmtRate(p.perSecond));
    setText(el.earnGoal, '按天 ¥' + C.fmtMoney(p.dailyPay) + ' / 天');
    el.earnCard.classList.toggle('is-paused', mode === 'lunch');

    var pct = Math.max(0, Math.min(100, Math.round(state.progress * 100)));
    el.progressFill.style.width = pct + '%';
    el.progressFill.classList.toggle('is-zero', pct <= 0);
    setText(el.progressLeft, '今日进度 ' + pct + '%');
    setText(el.progressRight, mode === 'lunch'
      ? '午休 ' + C.fmtHM(p.lunchStart) + '–' + C.fmtHM(p.lunchEnd)
      : mode === 'done' ? '今天收工啦' : '预计 ' + fmtTimeOfDay(state.offAt) + ' 下班');

    var showIn = mode === 'before' || mode === 'ready' || mode === 'late';
    var showOut = mode === 'working';
    el.clockInBtn.hidden = !showIn;
    el.clockOutBtn.hidden = !showOut;
    el.actionNote.hidden = mode !== 'lunch' && mode !== 'done';
    el.earlyBtn.hidden = !canEditStart;
    if (canEditStart) {
      setText(el.earlyBtn, state.clockInAt ? '✏️ 修改今天上班时间' : '⏰ 提前到了？补录上班时间');
    }

    if (showIn) {
      if (mode === 'before') {
        setText(el.clockInBtn, C.fmtHM(p.flexStart) + ' 开始打卡');
        el.clockInBtn.disabled = true;
      } else if (mode === 'late') {
        setText(el.clockInBtn, '补打卡（' + C.fmtHM(p.flexEnd) + ' 起算）');
        el.clockInBtn.disabled = false;
      } else {
        setText(el.clockInBtn, '上班打卡 ✨');
        el.clockInBtn.disabled = false;
      }
    }
    if (mode === 'lunch') setText(el.actionNote, '午休中 🍱');
    if (mode === 'done') setText(el.actionNote, '今天收工啦 🎉');

    var paidHours = Math.round((p.paidMinutes / 60) * 100) / 100;
    setText(el.foot, '按天 ¥' + C.fmtMoney(p.dailyPay) + ' · 午休 ' +
      C.fmtHM(p.lunchStart) + '–' + C.fmtHM(p.lunchEnd) + ' · 计薪 ' + paidHours + ' 小时');
  }

  function updateModeSpeech() {
    if (lastMode) setDefaultSpeech(lastMode);
  }

  /* ---------------- 每秒入账 ---------------- */

  function creditTick(state, now) {
    if (state.mode !== 'working' || !state.clockInAt || document.hidden) return;
    var second = Math.floor(now.getTime() / 1000);
    if (second === lastCreditSecond) return;
    lastCreditSecond = second;
    var layer = el.creditLayer;
    while (layer.children.length >= 2) layer.firstChild.remove();
    var bubble = document.createElement('span');
    bubble.className = 'credit-pop';
    bubble.textContent = '+¥' + C.fmtRate(state.plan.perSecond);
    bubble.style.left = (22 + Math.random() * 30).toFixed(0) + '%';
    bubble.style.setProperty('--dx', (Math.random() * 20 - 10).toFixed(0) + 'px');
    layer.appendChild(bubble);
    setTimeout(function () { bubble.remove(); }, 1500);
    el.earnCard.classList.remove('is-bumping');
    void el.earnCard.offsetWidth;
    el.earnCard.classList.add('is-bumping');
    setTimeout(function () { el.earnCard.classList.remove('is-bumping'); }, 460);
  }

  /* ---------------- 桌宠 / 提示 ---------------- */

  function defaultSpeech(mode) {
    var name = config.petName;
    if (mode === 'before') return name + '也觉得还早，再眯一会儿吧 ☁️';
    if (mode === 'ready') return '该打卡啦！点下面按钮，' + name + '陪你倒计时～';
    if (mode === 'late') return '呜…今天有点晚，不过补卡还来得及！';
    if (mode === 'working') return '一起加油，我在旁边陪着你 🐋';
    if (mode === 'lunch') return '午饭时间到！先吃饱饱，下午才有力气 🍱';
    if (mode === 'done') return '下班啦！今天真的辛苦啦，快去玩吧 🎉';
    return name + '在这里陪着你 🐋';
  }

  function setSpeech(text, holdMs) {
    setText(el.speech, text);
    el.speech.style.animation = 'none';
    void el.speech.offsetWidth;
    el.speech.style.animation = '';
    clearTimeout(speechTimer);
    if (holdMs) {
      speechTimer = setTimeout(function () {
        if (lastMode) setDefaultSpeech(lastMode);
      }, holdMs);
    }
  }

  function setDefaultSpeech(mode) { setSpeech(defaultSpeech(mode), 0); }

  function bindPet() {
    el.pet.addEventListener('click', function () {
      if (settingsOpen || statsOpen) return;
      el.pet.classList.remove('jump');
      void el.pet.offsetWidth;
      el.pet.classList.add('jump');
      setTimeout(function () { el.pet.classList.remove('jump'); }, 650);
      petLineIndex = (petLineIndex + 1) % PET_LINES.length;
      setSpeech(PET_LINES[petLineIndex], 5000);
      spawnHearts();
    });
  }

  function spawnHearts() {
    var emoji = ['💗', '💙', '✨', '🫧'];
    var rect = el.pet.getBoundingClientRect();
    for (var i = 0; i < 4; i++) {
      (function (index) {
        setTimeout(function () {
          var node = document.createElement('span');
          node.className = 'pet-heart';
          node.textContent = emoji[Math.floor(Math.random() * emoji.length)];
          node.style.left = (rect.left + rect.width * 0.25 + Math.random() * rect.width * 0.5) + 'px';
          node.style.top = (rect.top + rect.height * 0.15 + Math.random() * rect.height * 0.3) + 'px';
          node.style.setProperty('--dx', (Math.random() * 30 - 15).toFixed(0) + 'px');
          document.body.appendChild(node);
          setTimeout(function () { node.remove(); }, 1200);
        }, index * 80);
      })(i);
    }
  }

  function celebrate() {
    var emoji = ['✨', '🎉', '💗', '💰', '🐋', '🌟', '🍓', '🫧'];
    for (var i = 0; i < 24; i++) {
      var node = document.createElement('span');
      node.className = 'confetti';
      node.textContent = emoji[Math.floor(Math.random() * emoji.length)];
      node.style.left = Math.random() * 100 + '%';
      node.style.fontSize = 13 + Math.random() * 10 + 'px';
      node.style.animationDelay = (Math.random() * 0.6).toFixed(2) + 's';
      node.style.animationDuration = (2.2 + Math.random() * 1.6).toFixed(2) + 's';
      node.style.setProperty('--drift', (Math.random() * 100 - 50).toFixed(0) + 'px');
      el.confettiLayer.appendChild(node);
      (function (n) { setTimeout(function () { n.remove(); }, 4500); })(node);
    }
  }

  /* ---------------- 打卡 ---------------- */

  function handleClockIn() {
    var now = new Date();
    var effective = C.effectiveClockIn(now, config);
    var p = C.plan(config);
    var late = now.getTime() > dayTime(p.flexEnd, now);
    today = {
      date: C.dateKey(now),
      clockInAt: effective,
      clockOutAt: null,
      actualClockInAt: now.getTime()
    };
    saveToday();
    update(true);
    syncTodayHistory();
    setSpeech('打卡成功～预计 ' + fmtTimeOfDay(effective + p.durationMinutes * 60000) +
      ' 下班，' + config.petName + '陪你倒计时！', 6000);
    showToast(late ? '补打卡成功，按 ' + C.fmtHM(p.flexEnd) + ' 起算' : '打卡成功，开始倒计时啦');
    playChime('clockin');
  }

  function handleClockOut() {
    var state = currentState;
    if (!state || !state.clockInAt) return;
    var now = new Date();
    if (now.getTime() < state.offAt) {
      askConfirm('还没到下班的点，确定提前收工吗？', doClockOut, '确定收工');
    } else {
      doClockOut();
    }
  }

  function doClockOut() {
    var now = new Date();
    today = {
      date: today.date,
      clockInAt: today.clockInAt,
      clockOutAt: now.getTime(),
      actualClockInAt: today.actualClockInAt
    };
    saveToday();
    update(true);
    setDefaultSpeech('done');
    syncTodayHistory();
    showToast('下班打卡成功，今天辛苦啦 🎉');
  }

  /* ---------------- 补录上班 ---------------- */

  function openEarlyModal() {
    if (settingsOpen) closeSettings();
    if (statsOpen) closeStats();
    var now = new Date();
    var startMin = C.parseTime(config.flexStart);
    var defaultMin = startMin !== null ? Math.max(0, startMin - 30) : 510;
    var editing = Boolean(today.clockInAt);
    setText(el.earlyTitle, editing ? '修改今天上班时间' : '补录上班时间');
    if (editing) {
      var d = new Date(today.clockInAt);
      defaultMin = d.getHours() * 60 + d.getMinutes();
    }
    if (now.getTime() < dayTime(defaultMin, now)) defaultMin = now.getHours() * 60 + now.getMinutes();
    el.earlyTime.value = pad2(Math.floor(defaultMin / 60)) + ':' + pad2(defaultMin % 60);
    el.earlyError.hidden = true;
    el.earlyModal.hidden = false;
  }

  function closeEarlyModal() { el.earlyModal.hidden = true; }

  function confirmEarly() {
    var now = new Date();
    var minutes = C.parseTime(el.earlyTime.value);
    if (minutes === null) return showEarlyError('时间格式不对哦');
    var target = dayTime(minutes, now);
    if (target > now.getTime()) return showEarlyError('还没到这个时间呢，再检查一下～');
    var p = C.plan(config);
    today = {
      date: C.dateKey(now),
      clockInAt: target,
      clockOutAt: null,
      actualClockInAt: now.getTime()
    };
    saveToday();
    closeEarlyModal();
    update(true);
    syncTodayHistory();
    var offMs = target + p.durationMinutes * 60000;
    setSpeech('已经补录 ' + C.fmtHM(minutes) + ' 上班，' + fmtTimeOfDay(offMs) + ' 就能下班啦！', 7000);
    showToast('补录成功，预计 ' + fmtTimeOfDay(offMs) + ' 下班');
  }

  function showEarlyError(message) {
    el.earlyError.hidden = false;
    setText(el.earlyError, message);
  }

  /* ---------------- 今日记录 ---------------- */

  function syncTodayHistory() {
    if (!today.clockInAt) return;
    var state = currentState;
    var record = {
      date: today.date,
      clockInAt: today.clockInAt,
      actualClockInAt: today.actualClockInAt,
      clockOutAt: today.clockOutAt || (state && state.mode === 'done' ? state.offAt : null),
      manual: false
    };
    var sig = record.date + '|' + record.clockInAt + '|' + record.clockOutAt;
    if (sig === historySignature) return;
    historySignature = sig;
    var existing = history[record.date];
    if (existing && existing.manual) return;
    history[record.date] = Object.assign({}, existing, record, { manual: false });
    saveHistory();
    if (statsOpen) refreshStats();
  }

  /* ---------------- 设置 ---------------- */

  function buildThemes() {
    var wrap = $('themeGroup');
    C.THEMES.forEach(function (theme) {
      var label = document.createElement('label');
      label.className = 'theme-option';
      var input = document.createElement('input');
      input.type = 'radio';
      input.name = 'theme';
      input.value = theme.id;
      var swatch = document.createElement('span');
      swatch.className = 'swatch';
      swatch.style.background = THEME_GRADIENTS[theme.id] || theme.id;
      var name = document.createElement('span');
      name.textContent = theme.emoji + ' ' + theme.name;
      label.appendChild(input);
      label.appendChild(swatch);
      label.appendChild(name);
      wrap.appendChild(label);
    });
    wrap.addEventListener('change', function () {
      var checked = wrap.querySelector('input[name="theme"]:checked');
      if (checked) {
        previewTheme = checked.value;
        document.documentElement.dataset.theme = previewTheme;
        markActiveTheme();
      }
    });
  }

  function markActiveTheme() {
    var options = document.querySelectorAll('.theme-option');
    for (var i = 0; i < options.length; i++) {
      var input = options[i].querySelector('input');
      options[i].classList.toggle('is-active', Boolean(input && input.checked));
    }
  }

  function applyTheme() {
    var theme = settingsOpen && previewTheme ? previewTheme : config.theme;
    document.documentElement.dataset.theme = theme;
    markActiveTheme();
  }

  function setRadio(name, value) {
    var inputs = document.querySelectorAll('input[name="' + name + '"]');
    for (var i = 0; i < inputs.length; i++) inputs[i].checked = inputs[i].value === value;
  }

  function getRadio(name, fallback) {
    var input = document.querySelector('input[name="' + name + '"]:checked');
    return input ? input.value : fallback;
  }

  function fillSettingsForm(cfg) {
    $('setNickname').value = cfg.nickname;
    $('setPetName').value = cfg.petName;
    $('setDayRate').value = cfg.dayRate;
    $('setFlexStart').value = cfg.flexStart;
    $('setFlexEnd').value = cfg.flexEnd;
    $('setOffStart').value = cfg.offStart;
    $('setOffEnd').value = cfg.offEnd;
    $('setLunchStart').value = cfg.lunchStart;
    $('setLunchEnd').value = cfg.lunchEnd;
    setRadio('theme', cfg.theme);
    $('setSound').checked = cfg.sound;
    markActiveTheme();
    updateSettingsHints();
  }

  function readRawSettings() {
    return {
      nickname: $('setNickname').value,
      petName: $('setPetName').value,
      dayRate: $('setDayRate').value,
      flexStart: $('setFlexStart').value,
      flexEnd: $('setFlexEnd').value,
      offStart: $('setOffStart').value,
      offEnd: $('setOffEnd').value,
      lunchStart: $('setLunchStart').value,
      lunchEnd: $('setLunchEnd').value,
      theme: getRadio('theme', config.theme),
      sound: $('setSound').checked
    };
  }

  function updateSettingsHints() {
    var raw = readRawSettings();
    var cfg = C.normalize(Object.assign({}, config, raw, { dayRate: raw.dayRate === '' ? 0 : Number(raw.dayRate) }));
    var p = C.plan(cfg);
    var paidHours = Math.round((p.paidMinutes / 60) * 100) / 100;
    setText(el.dayRateHint, '每天计薪 ' + paidHours + ' 小时 · 每小时 ¥' +
      C.fmtMoney(p.perHour) + ' · 每秒 ¥' + C.fmtRate(p.perSecond));

    var fs = C.parseTime(cfg.flexStart);
    var fe = C.parseTime(cfg.flexEnd);
    var os = C.parseTime(cfg.offStart);
    var oe = C.parseTime(cfg.offEnd);
    if (fs !== null && fe !== null && os !== null && oe !== null) {
      var flexSpan = fe - fs;
      var offSpan = oe - os;
      if (flexSpan === offSpan && flexSpan > 0) {
        el.flexHint.classList.remove('is-bad');
        setText(el.flexHint, '弹性窗口 ' + C.fmtHuman(flexSpan * 60000) +
          ' · 每天在岗 ' + C.fmtHuman((os - fs) * 60000) +
          '（含午休）· 实际计薪 ' + paidHours + ' 小时');
      } else {
        el.flexHint.classList.add('is-bad');
        setText(el.flexHint, '两个窗口的弹性时长要一样哦（现在上班 ' +
          C.fmtHuman(flexSpan * 60000) + ' / 下班 ' + C.fmtHuman(offSpan * 60000) + '）');
      }
    }

    var ls = C.parseTime(cfg.lunchStart);
    var le = C.parseTime(cfg.lunchEnd);
    if (ls !== null && le !== null && le > ls) {
      setText(el.lunchHint, '午休 ' + C.fmtHuman((le - ls) * 60000) +
        ' · 午休不计薪，' + C.fmtHM(ls) + '–' + C.fmtHM(le));
    }
  }

  function openSettings() {
    if (statsOpen) closeStats();
    settingsOpen = true;
    previewTheme = config.theme;
    fillSettingsForm(config);
    applyTheme();
    el.settingsError.hidden = true;
    el.settingsPanel.hidden = false;
    var body = el.settingsPanel.querySelector('.overlay-body');
    if (body) body.scrollTop = 0;
  }

  function closeSettings() {
    settingsOpen = false;
    previewTheme = null;
    el.settingsPanel.hidden = true;
    applyTheme();
  }

  function saveSettings() {
    var raw = readRawSettings();
    if (!(Number(raw.dayRate) > 0)) {
      showSettingsError({ field: 'setDayRate', message: '日薪要填一个大于 0 的数字哦' });
      return;
    }
    var cfg = C.normalize(Object.assign({}, config, raw, { dayRate: Number(raw.dayRate) }));
    var errors = C.validate(cfg);
    if (errors.length) {
      showSettingsError({ field: mapErrorField(errors[0].field), message: errors[0].message });
      return;
    }
    config = cfg;
    saveConfig();
    closeSettings();
    fillSettingsForm(config);
    applyTheme();
    update(true);
    updateModeSpeech();
    showToast('设置保存好啦 ✨');
  }

  function mapErrorField(field) {
    return {
      dayRate: 'setDayRate',
      flexEnd: 'setFlexEnd',
      offEnd: 'setOffEnd',
      offStart: 'setOffStart',
      lunchStart: 'setLunchStart',
      lunchEnd: 'setLunchEnd'
    }[field] || 'setDayRate';
  }

  function showSettingsError(error) {
    el.settingsError.hidden = false;
    setText(el.settingsError, error.message);
    var input = $(error.field);
    if (input) {
      input.classList.add('is-error');
      setTimeout(function () { input.classList.remove('is-error'); }, 1800);
      input.focus();
    }
  }

  /* ---------------- 月统计 ---------------- */

  function openStats() {
    if (settingsOpen) closeSettings();
    statsOpen = true;
    statsCursor = startOfMonth(new Date());
    el.statsPanel.hidden = false;
    refreshStats();
  }

  function closeStats() {
    statsOpen = false;
    el.statsPanel.hidden = true;
  }

  function refreshStats() {
    history = loadHistory();
    var key = C.monthKey(statsCursor);
    statsRecords = Object.keys(history)
      .filter(function (date) { return date.indexOf(key + '-') === 0; })
      .sort()
      .reverse()
      .map(function (date) { return history[date]; });
    renderStats();
  }

  function renderStats() {
    var days = statsRecords.length;
    var p = C.plan(config);
    var paidHours = Math.round((days * p.paidMinutes / 60) * 10) / 10;
    setText(el.monthLabel, statsCursor.getFullYear() + '年' + (statsCursor.getMonth() + 1) + '月');
    setText(el.statDays, days);
    setText(el.statHours, paidHours);
    setText(el.statMoney, '¥' + C.fmtMoney(days * p.dailyPay));
    var currentMonth = C.monthKey(new Date());
    el.nextMonth.disabled = C.monthKey(statsCursor) >= currentMonth;
    el.nextMonth.style.opacity = el.nextMonth.disabled ? '.35' : '';

    el.recordList.innerHTML = '';
    if (!days) {
      var empty = document.createElement('div');
      empty.className = 'record-empty';
      empty.textContent = '这个月还没有记录～\n打卡或补卡后，就会出现在这里 🐋';
      el.recordList.appendChild(empty);
      return;
    }

    statsRecords.forEach(function (record) {
      var date = C.parseDateKey(record.date);
      var row = document.createElement('div');
      row.className = 'record-item';

      var dateBox = document.createElement('div');
      dateBox.className = 'record-date';
      var strong = document.createElement('strong');
      strong.textContent = date ? (date.getMonth() + 1) + '/' + date.getDate() : record.date;
      var small = document.createElement('small');
      small.textContent = date ? DAY_NAMES[date.getDay()] : '';
      dateBox.appendChild(strong);
      dateBox.appendChild(small);

      var info = document.createElement('div');
      info.className = 'record-info';
      var infoStrong = document.createElement('strong');
      var infoSmall = document.createElement('small');
      if (record.manual) {
        infoStrong.textContent = '补卡 · 全天出勤';
        infoSmall.textContent = '按天计薪 · 计薪 ' + (p.paidMinutes / 60) + ' 小时';
      } else {
        infoStrong.textContent = (record.clockInAt ? fmtTimeOfDay(record.clockInAt) : '--:--') +
          ' → ' + (record.clockOutAt ? fmtTimeOfDay(record.clockOutAt) : '进行中');
        infoSmall.textContent = record.clockOutAt
          ? '在岗 ' + C.fmtHuman(record.clockOutAt - record.clockInAt)
          : '今天正在上班中';
      }
      if (record.manual) {
        var tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = '补卡';
        infoStrong.appendChild(tag);
      }
      info.appendChild(infoStrong);
      info.appendChild(infoSmall);

      var amount = document.createElement('div');
      amount.className = 'record-amount';
      amount.textContent = '¥' + C.fmtMoney(p.dailyPay);
      row.appendChild(dateBox);
      row.appendChild(info);
      row.appendChild(amount);

      if (record.manual) {
        var del = document.createElement('button');
        del.className = 'record-del';
        del.textContent = '✕';
        del.addEventListener('click', function () {
          askConfirm('删除 ' + record.date + ' 的补卡记录吗？', function () {
            delete history[record.date];
            saveHistory();
            refreshStats();
            showToast('补卡记录已删除');
          }, '删除');
        });
        row.appendChild(del);
      }
      el.recordList.appendChild(row);
    });
  }

  function openMakeup() {
    var todayKey = C.dateKey(new Date());
    el.makeupDate.max = todayKey;
    if (!el.makeupDate.value || el.makeupDate.value > todayKey) el.makeupDate.value = todayKey;
    el.makeupError.hidden = true;
    el.makeupModal.hidden = false;
  }

  function closeMakeup() { el.makeupModal.hidden = true; }

  function confirmMakeup() {
    var dateKey = el.makeupDate.value;
    var parsed = C.parseDateKey(dateKey);
    if (!parsed) {
      el.makeupError.hidden = false;
      setText(el.makeupError, '选一个日期吧～');
      return;
    }
    var todayKey = C.dateKey(new Date());
    if (dateKey > todayKey) {
      el.makeupError.hidden = false;
      setText(el.makeupError, '不能补未来日期的卡哦');
      return;
    }
    history = loadHistory();
    if (history[dateKey]) {
      el.makeupError.hidden = false;
      setText(el.makeupError, '这天已经有记录啦');
      return;
    }
    history[dateKey] = {
      date: dateKey,
      clockInAt: null,
      clockOutAt: null,
      actualClockInAt: null,
      manual: true,
      createdAt: Date.now()
    };
    saveHistory();
    closeMakeup();
    statsCursor = startOfMonth(parsed);
    refreshStats();
    showToast('补卡成功：' + dateKey + ' 全天出勤 ✨');
  }

  function shiftMonth(delta) {
    var next = new Date(statsCursor.getFullYear(), statsCursor.getMonth() + delta, 1);
    if (C.monthKey(next) > C.monthKey(new Date())) return;
    statsCursor = next;
    refreshStats();
  }

  /* ---------------- 确认 / 提示 / 音效 ---------------- */

  function askConfirm(text, onYes, label) {
    setText(el.confirmText, text);
    setText(el.confirmYes, label || '确定');
    confirmAction = onYes;
    el.confirmBox.hidden = false;
  }

  function closeConfirm() {
    el.confirmBox.hidden = true;
    confirmAction = null;
  }

  function showToast(text) {
    setText(el.toast, text);
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.classList.remove('show'); }, 2600);
  }

  function showBanner(text) {
    setText(el.momentBanner, text);
    el.momentBanner.hidden = false;
    requestAnimationFrame(function () { el.momentBanner.classList.add('show'); });
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () {
      el.momentBanner.classList.remove('show');
      setTimeout(function () {
        if (!el.momentBanner.classList.contains('show')) el.momentBanner.hidden = true;
      }, 260);
    }, 3400);
  }

  function playChime(kind) {
    if (!config.sound) return;
    try {
      var AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      audioCtx = audioCtx || new AudioCtor();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var notes = kind === 'lunch' ? [784, 988, 1175]
        : kind === 'done' ? [523, 659, 784, 1046]
          : kind === 'afternoon' ? [659, 880] : [587, 784];
      var start = audioCtx.currentTime + 0.02;
      notes.forEach(function (freq, index) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        var at = start + index * 0.09;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.08, at + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.32);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(at);
        osc.stop(at + 0.36);
      });
    } catch (err) { /* 静音也没关系 */ }
  }

  /* ---------------- 事件 ---------------- */

  function bindUi() {
    bindPet();
    el.clockInBtn.addEventListener('click', handleClockIn);
    el.clockOutBtn.addEventListener('click', handleClockOut);
    el.settingsBtn.addEventListener('click', openSettings);
    el.statsBtn.addEventListener('click', openStats);
    el.settingsClose.addEventListener('click', closeSettings);
    el.statsClose.addEventListener('click', closeStats);
    el.saveSettings.addEventListener('click', saveSettings);
    el.addMakeupBtn.addEventListener('click', openMakeup);
    el.prevMonth.addEventListener('click', function () { shiftMonth(-1); });
    el.nextMonth.addEventListener('click', function () { shiftMonth(1); });
    el.earlyBtn.addEventListener('click', openEarlyModal);
    el.openEarlyBtn.addEventListener('click', openEarlyModal);
    el.openStatsBtn.addEventListener('click', openStats);
    el.earlyCancel.addEventListener('click', closeEarlyModal);
    el.earlyOk.addEventListener('click', confirmEarly);
    el.makeupCancel.addEventListener('click', closeMakeup);
    el.makeupOk.addEventListener('click', confirmMakeup);
    el.confirmYes.addEventListener('click', function () {
      var action = confirmAction;
      closeConfirm();
      if (action) action();
    });
    el.confirmNo.addEventListener('click', closeConfirm);

    el.resetTodayBtn.addEventListener('click', function () {
      askConfirm('重置今天的打卡记录吗？重置后可以重新打卡。', function () {
        var key = today.date || C.dateKey(new Date());
        today = blankToday();
        lastMode = null;
        historySignature = '';
        delete history[key];
        saveHistory();
        saveToday();
        closeSettings();
        update(true);
        setDefaultSpeech(currentState ? currentState.mode : 'ready');
        showToast('今日打卡已重置，可以重新打卡啦');
      }, '重置');
    });

    el.settingsPanel.addEventListener('input', updateSettingsHints);
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        if (!el.confirmBox.hidden) closeConfirm();
        else if (!el.makeupModal.hidden) closeMakeup();
        else if (!el.earlyModal.hidden) closeEarlyModal();
        else if (statsOpen) closeStats();
        else if (settingsOpen) closeSettings();
      }
    });
  }

  /** Android 返回键：先关面板/弹窗 */
  window.androidBack = function () {
    if (!el.confirmBox.hidden) { closeConfirm(); return true; }
    if (!el.makeupModal.hidden) { closeMakeup(); return true; }
    if (!el.earlyModal.hidden) { closeEarlyModal(); return true; }
    if (statsOpen) { closeStats(); return true; }
    if (settingsOpen) { closeSettings(); return true; }
    return false;
  };

  /* ---------------- 格式化 ---------------- */

  function fmtTimeOfDay(ms) {
    var d = new Date(ms);
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function fmtClockOfDay(date) {
    return pad2(date.getHours()) + ':' + pad2(date.getMinutes()) + ':' + pad2(date.getSeconds());
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function setText(node, value) {
    if (!node) return;
    var text = String(value);
    if (node.textContent !== text) node.textContent = text;
  }
})();
