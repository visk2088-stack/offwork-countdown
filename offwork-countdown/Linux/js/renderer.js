/*!
 * 下班倒计时桌面小组件 · 渲染逻辑
 * 打卡、提前到补录、午休、月统计、可缩放窗口、小桌宠都在这里。
 */
(function () {
  'use strict';

  var C = window.WCalc;
  var api = window.widgetAPI;

  var $ = function (id) { return document.getElementById(id); };
  var el = {
    widget: $('widget'),
    card: $('card'),
    statsBtn: $('statsBtn'),
    pinBtn: $('pinBtn'),
    settingsBtn: $('settingsBtn'),
    hideBtn: $('hideBtn'),
    greetText: $('greetText'),
    dayPill: $('dayPill'),
    stageLabel: $('stageLabel'),
    clock: $('clock'),
    doneBadge: $('doneBadge'),
    stageSub: $('stageSub'),
    earnCard: $('earnCard'),
    creditLayer: $('creditLayer'),
    earnLabel: $('earnLabel'),
    earned: $('earned'),
    rateText: $('rateText'),
    earnGoal: $('earnGoal'),
    progressFill: $('progressFill'),
    progressLeft: $('progressLeft'),
    progressRight: $('progressRight'),
    clockInBtn: $('clockInBtn'),
    clockOutBtn: $('clockOutBtn'),
    actionNote: $('actionNote'),
    earlyBtn: $('earlyBtn'),
    speech: $('speech'),
    pet: $('pet'),
    petZone: $('petZone'),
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
    momentBanner: $('momentBanner'),
    toast: $('toast'),
    confettiLayer: $('confettiLayer'),
    resetTodayBtn: $('resetTodayBtn'),
    quitBtn: $('quitBtn'),
    dayRateHint: $('dayRateHint'),
    flexHint: $('flexHint'),
    lunchHint: $('lunchHint'),
    opacityValue: $('opacityValue')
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

  var config = C.normalize(C.DEFAULTS);
  var today = blankToday();
  var currentState = null;
  var lastMode = null;
  var settingsOpen = false;
  var statsOpen = false;
  var previewMode = null;
  var previewTheme = null;
  var previewOpacity = null;
  var nowOverride = null;
  var todayOverride = null;
  var statsCursor = startOfMonth(new Date());
  var statsRecords = [];
  var statsUseMock = false;
  var speechTimer = null;
  var toastTimer = null;
  var bannerTimer = null;
  var confirmAction = null;
  var audioCtx = null;
  var workingLineIndex = 0;
  var petLineIndex = 0;
  var historySignature = '';
  var lastCreditSecond = 0;

  boot();

  /* ---------------- 启动 ---------------- */

  function boot() {
    buildThemes();
    bindUi();
    bindResizers();
    applyTheme();
    applyOpacity();

    if (!api) {
      fillSettingsForm(config);
      update();
      setInterval(update, 250);
      return;
    }

    api.init().then(function (data) {
      config = C.normalize(data.config);
      today = normalizeToday(data.today);
      fillSettingsForm(config);
      applyTheme();
      applyOpacity();
      update(true);
      setDefaultSpeech(currentState ? currentState.mode : 'ready');
      syncTodayHistory();
      setInterval(update, 200);
      scheduleIdleChat();

      api.onOpenSettings(openSettings);
      api.onOpenStats(openStats);
      api.onConfigChanged(function (next) {
        config = C.normalize(next);
        applyTheme();
        applyOpacity();
        fillSettingsForm(config);
        update(true);
      });
    }).catch(function (err) {
      console.error(err);
    });
  }

  function blankToday() {
    return {
      date: C.dateKey(new Date()),
      clockInAt: null,
      clockOutAt: null,
      actualClockInAt: null
    };
  }

  function normalizeToday(raw) {
    var key = C.dateKey(new Date());
    if (!raw || raw.date !== key) return blankToday();
    return {
      date: key,
      clockInAt: isFinite(Number(raw.clockInAt)) && Number(raw.clockInAt) > 0 ? Number(raw.clockInAt) : null,
      clockOutAt: isFinite(Number(raw.clockOutAt)) && Number(raw.clockOutAt) > 0 ? Number(raw.clockOutAt) : null,
      actualClockInAt: isFinite(Number(raw.actualClockInAt)) && Number(raw.actualClockInAt) > 0 ? Number(raw.actualClockInAt) : null
    };
  }

  function startOfMonth(date) {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  function currentDate() {
    return nowOverride ? new Date(nowOverride) : new Date();
  }

  function currentToday() {
    return todayOverride || today;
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

  /* ---------------- 主循环 ---------------- */

  function update(force) {
    var now = currentDate();
    var t = currentToday();

    if (!previewMode && todayOverride === null) {
      var key = C.dateKey(now);
      if (today.date !== key) {
        today = blankToday();
        lastMode = null;
        if (api) api.saveToday(today);
      }
    }

    var state = C.state(config, t, now);
    currentState = state;

    if (lastMode !== state.mode) {
      var previous = lastMode;
      lastMode = state.mode;
      onModeChange(previous, state);
    }

    paint(state, now, force);
    creditTick(state, now);
  }

  /* ---------------- 每秒入账小动效 ---------------- */

  function creditTick(state, now) {
    if (state.mode !== 'working' || !state.clockInAt) return;
    if (document.hidden) return;
    var second = Math.floor(now.getTime() / 1000);
    if (second === lastCreditSecond) return;
    lastCreditSecond = second;
    spawnCredit(state);
  }

  function spawnCredit(state) {
    var layer = el.creditLayer;
    if (!layer) return;
    while (layer.children.length >= 2) layer.firstChild.remove();

    var bubble = document.createElement('span');
    bubble.className = 'credit-pop';
    bubble.textContent = '+¥' + C.fmtRate(state.plan.perSecond);
    bubble.style.left = (24 + Math.random() * 26).toFixed(0) + '%';
    bubble.style.bottom = (14 + Math.random() * 8).toFixed(0) + 'px';
    bubble.style.setProperty('--dx', (Math.random() * 20 - 10).toFixed(0) + 'px');
    layer.appendChild(bubble);
    setTimeout(function () { bubble.remove(); }, 1500);

    el.earnCard.classList.remove('is-bumping');
    void el.earnCard.offsetWidth;
    el.earnCard.classList.add('is-bumping');
    setTimeout(function () { el.earnCard.classList.remove('is-bumping'); }, 460);
  }

  function onModeChange(previous, state) {
    el.widget.dataset.mode = state.mode;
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
    if (state.mode === 'ready' && previous === 'before') {
      setDefaultSpeech('ready');
      return;
    }
    setDefaultSpeech(state.mode);
  }

  /* ---------------- 渲染 ---------------- */

  function paint(state, now) {
    var mode = state.mode;
    var p = state.plan;

    el.widget.dataset.mode = mode;
    setText(el.greetText, C.greeting(now) + '，' + config.nickname);
    setText(el.dayPill, DAY_NAMES[now.getDay()] + ' · ' + (now.getMonth() + 1) + '/' + now.getDate());

    var clockText = '--:--:--';
    var doneVisible = mode === 'done';
    var earlyLinkVisible = mode === 'before' || mode === 'ready' || mode === 'late';

    if (mode === 'before') {
      setText(el.stageLabel, '距离弹性上班还有');
      clockText = C.fmtClock(dayTime(p.flexStart, now) - now.getTime());
      setText(el.stageSub, C.fmtHM(p.flexStart) + ' – ' + C.fmtHM(p.flexEnd) + ' 之间打卡都可以哦');
    } else if (mode === 'ready') {
      setText(el.stageLabel, '现在打卡，预计 ' + fmtTimeOfDay(state.offAt) + ' 下班');
      clockText = fmtClockOfDay(now);
      setText(el.stageSub, '弹性打卡还剩 ' + C.fmtHuman(dayTime(p.flexEnd, now) - now.getTime()) +
        ' · 点按钮开始倒计时');
    } else if (mode === 'late') {
      setText(el.stageLabel, '弹性打卡已经结束啦');
      clockText = fmtClockOfDay(now);
      setText(el.stageSub, '补打卡按 ' + C.fmtHM(p.flexEnd) + ' 起算 · 预计 ' + fmtTimeOfDay(state.offAt) + ' 下班');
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

    var title = '下班倒计时';
    if (mode === 'working') title = '⏳ ' + C.fmtClock(state.remainMs) + ' · 下班倒计时';
    else if (mode === 'lunch') title = '🍱 午休 ' + C.fmtClock(state.lunchRemainMs) + ' · 下班倒计时';
    else if (mode === 'done') title = '🎉 下班啦 · 今天赚了 ¥' + C.fmtMoney(state.earned);
    if (document.title !== title) document.title = title;

    var earnLabel;
    if (mode === 'working' || mode === 'lunch') earnLabel = '今天已经赚到';
    else if (mode === 'done') earnLabel = '今天一共赚到';
    else earnLabel = '今天还没开始赚';
    setText(el.earnLabel, earnLabel);
    setText(el.earned, C.fmtMoney(state.earned));
    setText(el.rateText, mode === 'lunch'
      ? '午休暂停 ⏸'
      : mode === 'done'
        ? '今天收官啦'
        : '每秒 +¥' + C.fmtRate(p.perSecond));
    setText(el.earnGoal, '按天 ¥' + C.fmtMoney(p.dailyPay) + ' / 天');
    el.earnCard.classList.toggle('is-paused', mode === 'lunch');

    var pct = Math.max(0, Math.min(100, Math.round(state.progress * 100)));
    setStyle(el.progressFill, 'width', pct + '%');
    el.progressFill.classList.toggle('is-zero', pct <= 0);
    setText(el.progressLeft, '今日进度 ' + pct + '%');
    var progressRight;
    if (mode === 'working') progressRight = '预计 ' + fmtTimeOfDay(state.offAt) + ' 下班';
    else if (mode === 'lunch') progressRight = '午休 ' + C.fmtHM(p.lunchStart) + '–' + C.fmtHM(p.lunchEnd);
    else if (mode === 'done') progressRight = '今天收工啦';
    else progressRight = '预计 ' + fmtTimeOfDay(state.offAt) + ' 下班';
    setText(el.progressRight, progressRight);

    var showIn = earlyLinkVisible;
    var showOut = mode === 'working';
    el.clockInBtn.hidden = !showIn;
    el.clockOutBtn.hidden = !showOut;
    el.actionNote.hidden = mode !== 'lunch' && mode !== 'done';
    var canEditStart = earlyLinkVisible || mode === 'working' || mode === 'lunch';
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
      C.fmtHM(p.lunchStart) + '–' + C.fmtHM(p.lunchEnd) + ' · 计薪 ' + paidHours + 'h');
  }

  function fmtTimeOfDay(ms) {
    var d = new Date(ms);
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function fmtClockOfDay(date) {
    return pad2(date.getHours()) + ':' + pad2(date.getMinutes()) + ':' + pad2(date.getSeconds());
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function setText(node, value) {
    if (!node) return;
    var text = String(value);
    if (node.textContent !== text) node.textContent = text;
  }

  function setStyle(node, prop, value) {
    if (!node) return;
    if (node.style[prop] !== value) node.style[prop] = value;
  }

  /* ---------------- 桌宠 & 台词 ---------------- */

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
    el.speech.classList.remove('is-switching');
    void el.speech.offsetWidth;
    el.speech.classList.add('is-switching');
    clearTimeout(speechTimer);
    if (holdMs) {
      speechTimer = setTimeout(function () {
        if (lastMode) setDefaultSpeech(lastMode);
      }, holdMs);
    }
  }

  function setDefaultSpeech(mode) {
    setSpeech(defaultSpeech(mode), 0);
  }

  function scheduleIdleChat() {
    setInterval(function () {
      if (settingsOpen || statsOpen || el.earlyModal.hidden === false || document.hidden) return;
      if (lastMode !== 'working') return;
      workingLineIndex = (workingLineIndex + 1) % WORKING_LINES.length;
      setSpeech(WORKING_LINES[workingLineIndex], 7000);
    }, 42000);
  }

  function bindPet() {
    el.pet.addEventListener('click', function (event) {
      event.stopPropagation();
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
    for (var i = 0; i < 4; i++) {
      (function (index) {
        setTimeout(function () {
          var node = document.createElement('span');
          node.className = 'pet-heart';
          node.textContent = emoji[Math.floor(Math.random() * emoji.length)];
          node.style.left = 44 + Math.random() * 46 + '%';
          node.style.bottom = 14 + Math.random() * 34 + '%';
          node.style.setProperty('--dx', (Math.random() * 34 - 17).toFixed(0) + 'px');
          el.petZone.appendChild(node);
          setTimeout(function () { node.remove(); }, 1200);
        }, index * 80);
      })(i);
    }
  }

  function celebrate() {
    var emoji = ['✨', '🎉', '💗', '💰', '🐋', '🌟', '🍓', '🫧'];
    for (var i = 0; i < 22; i++) {
      var node = document.createElement('span');
      node.className = 'confetti';
      node.textContent = emoji[Math.floor(Math.random() * emoji.length)];
      node.style.left = Math.random() * 100 + '%';
      node.style.fontSize = 11 + Math.random() * 9 + 'px';
      node.style.animationDelay = (Math.random() * 0.6).toFixed(2) + 's';
      node.style.animationDuration = (2.2 + Math.random() * 1.6).toFixed(2) + 's';
      node.style.setProperty('--drift', (Math.random() * 100 - 50).toFixed(0) + 'px');
      el.confettiLayer.appendChild(node);
      (function (n) {
        setTimeout(function () { n.remove(); }, 4500);
      })(node);
    }
  }

  /* ---------------- 打卡 ---------------- */

  function handleClockIn() {
    if (previewMode) return;
    var now = currentDate();
    var effective = C.effectiveClockIn(now, config);
    var p = C.plan(config);
    var late = now.getTime() > dayTime(p.flexEnd, now);
    today = {
      date: C.dateKey(now),
      clockInAt: effective,
      clockOutAt: null,
      actualClockInAt: now.getTime()
    };
    if (api) api.saveToday(today);
    update(true);
    syncTodayHistory();
    setSpeech('打卡成功～预计 ' + fmtTimeOfDay(effective + p.durationMinutes * 60000) +
      ' 下班，鲸鲸陪你倒计时！', 6000);
    showToast(late ? '补打卡成功，按 ' + C.fmtHM(p.flexEnd) + ' 起算' : '打卡成功，开始倒计时啦');
    playChime('clockin');
  }

  function handleClockOut() {
    if (previewMode) {
      celebrate();
      return;
    }
    var state = currentState;
    if (!state || !state.clockInAt) return;
    var now = currentDate();
    if (now.getTime() < state.offAt) {
      askConfirm('还没到下班的点，确定提前收工吗？', doClockOut, '确定收工');
    } else {
      doClockOut();
    }
  }

  function doClockOut() {
    var now = currentDate();
    today = {
      date: today.date,
      clockInAt: today.clockInAt,
      clockOutAt: now.getTime(),
      actualClockInAt: today.actualClockInAt
    };
    if (api) api.saveToday(today);
    update(true);
    setDefaultSpeech('done');
    syncTodayHistory();
    showToast('下班打卡成功，今天辛苦啦 🎉');
  }

  /* ---------------- 提前到补录 ---------------- */

  function openEarlyModal() {
    if (settingsOpen) closeSettings();
    if (statsOpen) closeStats();
    var now = currentDate();
    var startMin = C.parseTime(config.flexStart);
    var defaultMin = startMin !== null ? Math.max(0, startMin - 30) : 8 * 60 + 30;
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
    setTimeout(function () { el.earlyTime.focus(); }, 50);
  }

  function closeEarlyModal() {
    el.earlyModal.hidden = true;
  }

  function confirmEarly() {
    var now = currentDate();
    var minutes = C.parseTime(el.earlyTime.value);
    if (minutes === null) return showEarlyError('时间格式不对哦');
    var target = dayTime(minutes, now);
    if (target > now.getTime()) return showEarlyError('还没到这个时间呢，再检查一下～');
    var yesterday = now.getTime() - 24 * 3600 * 1000;
    if (target < yesterday) return showEarlyError('只能补录今天的上班时间哦');

    var p = C.plan(config);
    today = {
      date: C.dateKey(now),
      clockInAt: target,
      clockOutAt: null,
      actualClockInAt: now.getTime()
    };
    if (api) api.saveToday(today);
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

  /* ---------------- 今日记录同步 ---------------- */

  function syncTodayHistory() {
    if (previewMode || !api || !today.clockInAt) return;
    var state = currentState;
    var record = {
      date: today.date,
      clockInAt: today.clockInAt,
      actualClockInAt: today.actualClockInAt,
      clockOutAt: today.clockOutAt || (state && state.mode === 'done' ? state.offAt : null)
    };
    var signature = record.date + '|' + record.clockInAt + '|' + record.clockOutAt;
    if (signature === historySignature) return;
    historySignature = signature;
    api.upsertHistory(record).then(function (res) {
      if (res && res.ok) {
        if (statsOpen) refreshStats();
      }
    }).catch(function () {});
  }

  /* ---------------- 设置 ---------------- */

  function buildThemes() {
    var wrap = $('themeGroup');
    if (!wrap) return;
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
        applyTheme();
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

  function setRadio(name, value) {
    var inputs = document.querySelectorAll('input[name="' + name + '"]');
    for (var i = 0; i < inputs.length; i++) {
      inputs[i].checked = inputs[i].value === value;
    }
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
    $('setOpacity').value = String(Math.round(cfg.opacity * 100));
    setText(el.opacityValue, Math.round(cfg.opacity * 100) + '%');
    $('setSound').checked = cfg.sound;
    $('setTopmost').checked = cfg.topmost;
    $('setAutoStart').checked = cfg.autoStart;
    el.pinBtn.classList.toggle('active', cfg.topmost);
    el.pinBtn.title = cfg.topmost ? '已置顶，点击取消' : '点击置顶';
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
      sound: $('setSound').checked,
      topmost: $('setTopmost').checked,
      autoStart: $('setAutoStart').checked,
      opacity: Number($('setOpacity').value) / 100
    };
  }

  function updateSettingsHints() {
    var raw = readRawSettings();
    var cfg = C.normalize({
      ...raw,
      dayRate: raw.dayRate === '' ? 0 : Number(raw.dayRate)
    });
    var p = C.plan(cfg);
    var paidHours = Math.round((p.paidMinutes / 60) * 100) / 100;

    setText(el.dayRateHint, '每天计薪 ' + paidHours + ' 小时 · 每小时 ¥' +
      C.fmtMoney(p.perHour) + ' · 每秒 ¥' + C.fmtRate(p.perSecond));

    var flexStart = C.parseTime(cfg.flexStart);
    var flexEnd = C.parseTime(cfg.flexEnd);
    var offStart = C.parseTime(cfg.offStart);
    var offEnd = C.parseTime(cfg.offEnd);
    if (flexStart !== null && flexEnd !== null && offStart !== null && offEnd !== null) {
      var flexSpan = flexEnd - flexStart;
      var offSpan = offEnd - offStart;
      if (flexSpan === offSpan && flexSpan > 0) {
        el.flexHint.classList.remove('is-bad');
        setText(el.flexHint, '弹性窗口 ' + C.fmtHuman(flexSpan * 60000) +
          ' · 每天在岗 ' + C.fmtHuman((offStart - flexStart) * 60000) +
          '（含午休）· 实际计薪 ' + paidHours + ' 小时');
      } else {
        el.flexHint.classList.add('is-bad');
        setText(el.flexHint, '两个窗口的弹性时长要一样哦（现在上班 ' +
          C.fmtHuman(flexSpan * 60000) + ' / 下班 ' + C.fmtHuman(offSpan * 60000) + '）');
      }
    }

    var lunchStart = C.parseTime(cfg.lunchStart);
    var lunchEnd = C.parseTime(cfg.lunchEnd);
    if (lunchStart !== null && lunchEnd !== null && lunchEnd > lunchStart) {
      setText(el.lunchHint, '午休 ' + C.fmtHuman((lunchEnd - lunchStart) * 60000) +
        ' · 午休不计薪，' + C.fmtHM(lunchStart) + '–' + C.fmtHM(lunchEnd));
    }

    var opacity = Number($('setOpacity').value);
    setText(el.opacityValue, opacity + '%');
    markActiveTheme();
  }

  function openSettings() {
    if (statsOpen) closeStats();
    if (settingsOpen) return;
    settingsOpen = true;
    previewTheme = config.theme;
    previewOpacity = config.opacity;
    fillSettingsForm(config);
    applyOpacity();
    el.settingsError.hidden = true;
    el.settingsPanel.hidden = false;
    var body = el.settingsPanel.querySelector('.panel-body');
    if (body) body.scrollTop = 0;
  }

  function closeSettings() {
    settingsOpen = false;
    previewTheme = null;
    previewOpacity = null;
    el.settingsPanel.hidden = true;
    applyTheme();
    applyOpacity();
  }

  function showSettingsError(error) {
    el.settingsError.hidden = false;
    setText(el.settingsError, error.message || '设置还不能保存哦');
    var map = {
      dayRate: 'setDayRate',
      flexEnd: 'setFlexEnd',
      offEnd: 'setOffEnd',
      offStart: 'setOffStart',
      lunchStart: 'setLunchStart',
      lunchEnd: 'setLunchEnd'
    };
    var input = map[error.field] ? $(map[error.field]) : null;
    if (input) {
      input.classList.add('is-error');
      setTimeout(function () { input.classList.remove('is-error'); }, 1800);
      input.focus();
    }
  }

  function saveSettings() {
    var raw = readRawSettings();
    var errors = [];
    if (!(Number(raw.dayRate) > 0)) {
      errors.push({ field: 'dayRate', message: '日薪要填一个大于 0 的数字哦' });
    }
    var cfg = C.normalize({ ...raw, dayRate: Number(raw.dayRate) > 0 ? Number(raw.dayRate) : 0.01 });
    errors = errors.concat(C.validate(cfg));
    if (errors.length) return showSettingsError(errors[0]);

    el.settingsError.hidden = true;
    if (!api) {
      config = cfg;
      closeSettings();
      fillSettingsForm(config);
      update(true);
      return;
    }

    api.saveConfig(cfg).then(function (res) {
      config = C.normalize(res.config);
      closeSettings();
      fillSettingsForm(config);
      applyTheme();
      applyOpacity();
      update(true);
      setDefaultSpeech(currentState ? currentState.mode : 'ready');
      showToast('设置保存好啦 ✨');
    }).catch(function (err) {
      showSettingsError({ message: '保存失败：' + err.message });
    });
  }

  function applyTheme() {
    var theme = settingsOpen && previewTheme ? previewTheme : config.theme;
    if (document.documentElement.dataset.theme !== theme) {
      document.documentElement.dataset.theme = theme;
    }
    markActiveTheme();
  }

  function applyOpacity() {
    var value = settingsOpen && previewOpacity !== null ? previewOpacity : config.opacity;
    document.documentElement.style.setProperty('--window-opacity', String(value));
  }

  /* ---------------- 月统计 ---------------- */

  function openStats() {
    if (settingsOpen) closeSettings();
    if (statsOpen) return;
    statsOpen = true;
    statsCursor = startOfMonth(currentDate());
    el.statsPanel.hidden = false;
    refreshStats();
  }

  function closeStats() {
    statsOpen = false;
    el.statsPanel.hidden = true;
  }

  function refreshStats() {
    if (!api) return;
    var key = C.monthKey(statsCursor);
    api.getMonth(key).then(function (res) {
      if (!res) return;
      statsRecords = Array.isArray(res.records) ? res.records : [];
      renderStats();
    }).catch(function () {
      statsRecords = [];
      renderStats();
    });
  }

  function renderStats() {
    var records = statsRecords.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var days = records.length;
    var p = C.plan(config);
    var paidHours = Math.round((days * p.paidMinutes / 60) * 10) / 10;

    setText(el.monthLabel, statsCursor.getFullYear() + '年' + (statsCursor.getMonth() + 1) + '月');
    setText(el.statDays, days);
    setText(el.statHours, paidHours);
    setText(el.statMoney, '¥' + C.fmtMoney(days * p.dailyPay));
    el.nextMonth.disabled = C.monthKey(statsCursor) >= C.monthKey(currentDate());
    el.nextMonth.style.opacity = el.nextMonth.disabled ? '0.35' : '';

    el.recordList.innerHTML = '';
    if (!records.length) {
      var empty = document.createElement('div');
      empty.className = 'record-empty';
      empty.textContent = '这个月还没有记录～\n打卡或补卡后，就会出现在这里 🐋';
      empty.style.whiteSpace = 'pre-line';
      el.recordList.appendChild(empty);
      return;
    }

    records.forEach(function (record) {
      var date = C.parseDateKey(record.date);
      var row = document.createElement('div');
      row.className = 'record-item';

      var dateBox = document.createElement('div');
      dateBox.className = 'record-date';
      var strong = document.createElement('strong');
      strong.textContent = date ? ((date.getMonth() + 1) + '/' + date.getDate()) : record.date;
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
        var inText = record.clockInAt ? fmtTimeOfDay(record.clockInAt) : '--:--';
        var outText = record.clockOutAt ? fmtTimeOfDay(record.clockOutAt) : '进行中';
        infoStrong.textContent = inText + ' → ' + outText;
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
        del.title = '删除这条补卡';
        del.textContent = '✕';
        del.addEventListener('click', function () {
          askConfirm('删除 ' + record.date + ' 的补卡记录吗？', function () {
            api.removeHistory(record.date).then(function (res) {
              if (res && res.ok) {
                showToast('补卡记录已删除');
                refreshStats();
              } else {
                showToast((res && res.error) || '删除失败');
              }
            });
          }, '删除');
        });
        row.appendChild(del);
      }

      el.recordList.appendChild(row);
    });
  }

  function openMakeup() {
    var todayKey = C.dateKey(currentDate());
    el.makeupDate.max = todayKey;
    if (!el.makeupDate.value || el.makeupDate.value > todayKey) el.makeupDate.value = todayKey;
    el.makeupError.hidden = true;
    el.makeupModal.hidden = false;
  }

  function closeMakeup() {
    el.makeupModal.hidden = true;
  }

  function confirmMakeup() {
    var date = el.makeupDate.value;
    if (!C.parseDateKey(date)) {
      el.makeupError.hidden = false;
      setText(el.makeupError, '选一个日期吧～');
      return;
    }
    api.addManualDay(date).then(function (res) {
      if (!res || !res.ok) {
        el.makeupError.hidden = false;
        setText(el.makeupError, (res && res.error) || '补卡失败');
        return;
      }
      closeMakeup();
      var parsed = C.parseDateKey(date);
      statsCursor = startOfMonth(parsed);
      refreshStats();
      showToast('补卡成功：' + date + ' 全天出勤 ✨');
    });
  }

  function shiftMonth(delta) {
    var next = new Date(statsCursor.getFullYear(), statsCursor.getMonth() + delta, 1);
    if (C.monthKey(next) > C.monthKey(currentDate())) return;
    statsCursor = next;
    refreshStats();
  }

  /* ---------------- 确认框 / 提示 ---------------- */

  function askConfirm(text, onYes, yesLabel) {
    setText(el.confirmText, text);
    setText(el.confirmYes, yesLabel || '确定');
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
    toastTimer = setTimeout(function () {
      el.toast.classList.remove('show');
    }, 2600);
  }

  function showBanner(text) {
    setText(el.momentBanner, text);
    el.momentBanner.hidden = false;
    requestAnimationFrame(function () {
      el.momentBanner.classList.add('show');
    });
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
      var notes;
      if (kind === 'lunch') notes = [784, 988, 1175];
      else if (kind === 'done') notes = [523, 659, 784, 1046];
      else if (kind === 'afternoon') notes = [659, 880];
      else notes = [587, 784];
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
    } catch (err) {
      /* 没声音也不影响 */
    }
  }

  /* ---------------- 窗口缩放 ---------------- */

  function bindResizers() {
    if (!api) return;
    var handles = document.querySelectorAll('.resizer');
    var MIN_W = 260;
    var MIN_H = 400;
    var MAX_W = 1200;
    var MAX_H = 1200;

    Array.prototype.forEach.call(handles, function (handle) {
      handle.addEventListener('pointerdown', function (event) {
        if (event.button !== 0) return;
        event.preventDefault();
        var dir = handle.dataset.dir || '';
        var startX = event.screenX;
        var startY = event.screenY;
        var start = null;
        var frame = null;
        var pending = null;

        api.getBounds().then(function (bounds) {
          start = bounds;
        });

        function onMove(moveEvent) {
          pending = { x: moveEvent.screenX, y: moveEvent.screenY };
          if (frame) return;
          frame = requestAnimationFrame(function () {
            frame = null;
            if (!start || !pending) return;
            var dx = pending.x - startX;
            var dy = pending.y - startY;
            var width = start.width;
            var height = start.height;
            var x = start.x;
            var y = start.y;
            if (dir.indexOf('e') > -1) width = start.width + dx;
            if (dir.indexOf('s') > -1) height = start.height + dy;
            if (dir.indexOf('w') > -1) {
              width = start.width - dx;
              x = start.x + dx;
            }
            if (dir.indexOf('n') > -1) {
              height = start.height - dy;
              y = start.y + dy;
            }
            if (width < MIN_W) {
              if (dir.indexOf('w') > -1) x += width - MIN_W;
              width = MIN_W;
            }
            if (height < MIN_H) {
              if (dir.indexOf('n') > -1) y += height - MIN_H;
              height = MIN_H;
            }
            if (width > MAX_W) {
              if (dir.indexOf('w') > -1) x += width - MAX_W;
              width = MAX_W;
            }
            if (height > MAX_H) height = MAX_H;
            api.setBounds({ x: x, y: y, width: Math.round(width), height: Math.round(height) });
          });
        }

        function onUp() {
          document.removeEventListener('pointermove', onMove);
          document.removeEventListener('pointerup', onUp);
          if (frame) cancelAnimationFrame(frame);
          try { handle.releasePointerCapture(event.pointerId); } catch (err) { /* ignore */ }
        }

        try { handle.setPointerCapture(event.pointerId); } catch (err) { /* ignore */ }
        document.addEventListener('pointermove', onMove);
        document.addEventListener('pointerup', onUp);
      });
    });
  }

  /* ---------------- 事件绑定 ---------------- */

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

    el.hideBtn.addEventListener('click', function () {
      showToast('我先躲到托盘里啦，点小鲸鱼图标找我 🐋');
      setTimeout(function () { if (api) api.hide(); }, 420);
    });

    el.pinBtn.addEventListener('click', function () {
      if (!api) return;
      var next = !config.topmost;
      api.setPin(next).then(function (res) {
        config = C.normalize(res.config);
        el.pinBtn.classList.toggle('active', config.topmost);
        el.pinBtn.title = config.topmost ? '已置顶，点击取消' : '点击置顶';
        $('setTopmost').checked = config.topmost;
        showToast(config.topmost ? '已置顶，会一直待在最上面' : '取消置顶啦');
      });
    });

    $('setTopmost').addEventListener('change', function () {
      if (!api) return;
      api.setPin($('setTopmost').checked).then(function (res) {
        config = C.normalize(res.config);
        el.pinBtn.classList.toggle('active', config.topmost);
      });
    });

    $('setOpacity').addEventListener('input', function () {
      var percent = Number($('setOpacity').value);
      setText(el.opacityValue, percent + '%');
      previewOpacity = percent / 100;
      applyOpacity();
    });

    $('setOpacity').addEventListener('change', function () {
      if (!api) return;
      var percent = Number($('setOpacity').value);
      api.setOpacity(percent).then(function (res) {
        if (!res || !res.config) return;
        config = C.normalize(res.config);
        previewOpacity = config.opacity;
        applyOpacity();
      });
    });

    el.settingsPanel.addEventListener('input', updateSettingsHints);
    el.settingsPanel.addEventListener('change', updateSettingsHints);

    el.resetTodayBtn.addEventListener('click', function () {
      askConfirm('重置今天的打卡记录吗？重置后可以重新打卡，不影响工资设置。', function () {
        var key = today.date || C.dateKey(currentDate());
        today = blankToday();
        lastMode = null;
        historySignature = '';
        if (api) {
          api.resetToday();
          api.removeHistory(key);
        }
        closeSettings();
        update(true);
        setDefaultSpeech(currentState ? currentState.mode : 'ready');
        showToast('今日打卡已重置，可以重新打卡啦');
      }, '重置');
    });

    el.quitBtn.addEventListener('click', function () {
      if (api) api.quit();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        if (!el.confirmBox.hidden) closeConfirm();
        else if (!el.makeupModal.hidden) closeMakeup();
        else if (!el.earlyModal.hidden) closeEarlyModal();
        else if (statsOpen) closeStats();
        else if (settingsOpen) closeSettings();
      }
      if ((event.ctrlKey || event.metaKey) && String(event.key).toLowerCase() === 's') {
        if (settingsOpen) {
          event.preventDefault();
          saveSettings();
        }
      }
    });
  }

  /* ---------------- 截图预览钩子 ---------------- */

  function mockOpenings() {
    return [
      { date: mockDate(-12), clockInAt: null, clockOutAt: null, manual: true },
      { date: mockDate(-11), clockInAt: null, clockOutAt: null, manual: true },
      { date: mockDate(-8), clockInAt: mockTime(-8, 9, 12), clockOutAt: mockTime(-8, 18, 12), manual: false },
      { date: mockDate(-7), clockInAt: mockTime(-7, 9, 30), clockOutAt: mockTime(-7, 18, 30), manual: false },
      { date: mockDate(-6), clockInAt: null, clockOutAt: null, manual: true },
      { date: mockDate(-1), clockInAt: mockTime(-1, 9, 5), clockOutAt: mockTime(-1, 18, 5), manual: false }
    ];
  }

  function mockDate(delta) {
    var d = new Date();
    d.setDate(d.getDate() + delta);
    return C.dateKey(d);
  }

  function mockTime(delta, h, m) {
    var d = new Date();
    d.setDate(d.getDate() + delta);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0, 0).getTime();
  }

  window.__preview = function (mode) {
    previewMode = mode;
    var d = new Date();
    var at = function (h, m) {
      return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0, 0).getTime();
    };
    var empty = { date: C.dateKey(d), clockInAt: null, clockOutAt: null, actualClockInAt: null };
    settingsOpen = false;
    statsOpen = false;
    el.settingsPanel.hidden = true;
    el.statsPanel.hidden = true;
    el.earlyModal.hidden = true;
    el.makeupModal.hidden = true;
    nowOverride = null;
    todayOverride = null;
    statsUseMock = false;

    if (mode === 'settings') {
      openSettings();
      return;
    }
    if (mode === 'early') {
      nowOverride = at(10, 20);
      todayOverride = empty;
      update(true);
      openEarlyModal();
      return;
    }
    if (mode === 'stats') {
      nowOverride = at(10, 20);
      todayOverride = empty;
      statsOpen = true;
      statsUseMock = true;
      statsCursor = startOfMonth(d);
      statsRecords = mockOpenings();
      el.statsPanel.hidden = false;
      renderStats();
      return;
    }
    if (mode === 'before') {
      nowOverride = at(8, 30);
      todayOverride = empty;
    } else if (mode === 'ready') {
      nowOverride = at(9, 30);
      todayOverride = empty;
    } else if (mode === 'late') {
      nowOverride = at(10, 30);
      todayOverride = empty;
    } else if (mode === 'working') {
      nowOverride = at(10, 47);
      todayOverride = { ...empty, clockInAt: at(9, 24), actualClockInAt: at(9, 24) };
    } else if (mode === 'lunch') {
      nowOverride = at(12, 31);
      todayOverride = { ...empty, clockInAt: at(9, 24), actualClockInAt: at(9, 24) };
    } else if (mode === 'done') {
      nowOverride = at(18, 40);
      todayOverride = { ...empty, clockInAt: at(9, 24), clockOutAt: at(18, 24), actualClockInAt: at(9, 24) };
    } else if (mode === 'earlyStart') {
      nowOverride = at(8, 30);
      todayOverride = { ...empty, clockInAt: at(8, 0), actualClockInAt: at(8, 0) };
    }
    lastMode = null;
    update(true);
    if (currentState) setDefaultSpeech(currentState.mode);
  };
})();
