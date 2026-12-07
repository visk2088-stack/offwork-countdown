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
    wallpaper: $('wallpaper'),
    homeView: $('homeView'),
    dayPill: $('dayPill'),
    statusChipText: $('statusChipText'),
    memoBtn: $('memoBtn'),
    memoLabel: $('memoLabel'),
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
    settingsFoot: $('settingsFoot'),
    settingsPanel: $('settingsPanel'),
    settingsClose: $('settingsClose'),
    saveSettings: $('saveSettings'),
    settingsError: $('settingsError'),
    statsPanel: $('statsPanel'),
    statsClose: $('statsClose'),
    statsPayLabel: $('statsPayLabel'),
    addMakeupBtn: $('addMakeupBtn'),
    prevMonth: $('prevMonth'),
    nextMonth: $('nextMonth'),
    monthLabel: $('monthLabel'),
    statMoney: $('statMoney'),
    statDays: $('statDays'),
    statHours: $('statHours'),
    statsExtraLine: $('statsExtraLine'),
    extraSummary: $('extraSummary'),
    extraList: $('extraList'),
    addExtraBtn: $('addExtraBtn'),
    extraModal: $('extraModal'),
    extraMonthHint: $('extraMonthHint'),
    extraSource: $('extraSource'),
    extraAmount: $('extraAmount'),
    extraError: $('extraError'),
    extraCancel: $('extraCancel'),
    extraOk: $('extraOk'),
    recordList: $('recordList'),
    earlyModal: $('earlyModal'),
    earlyTitle: $('earlyTitle'),
    earlyHourDisplay: $('earlyHourDisplay'),
    earlyMinuteDisplay: $('earlyMinuteDisplay'),
    earlyHourWheel: $('earlyHourWheel'),
    earlyMinuteWheel: $('earlyMinuteWheel'),
    earlyQuickTimes: $('earlyQuickTimes'),
    earlyError: $('earlyError'),
    earlyTip: $('earlyTip'),
    timePickerModal: $('timePickerModal'),
    timePickerTitle: $('timePickerTitle'),
    timePickerTip: $('timePickerTip'),
    timePickerHourDisplay: $('timePickerHourDisplay'),
    timePickerMinuteDisplay: $('timePickerMinuteDisplay'),
    timePickerHourWheel: $('timePickerHourWheel'),
    timePickerMinuteWheel: $('timePickerMinuteWheel'),
    timePickerQuick: $('timePickerQuick'),
    timePickerCancel: $('timePickerCancel'),
    timePickerOk: $('timePickerOk'),
    earlyCancel: $('earlyCancel'),
    earlyOk: $('earlyOk'),
    openEarlyBtn: $('openEarlyBtn'),
    openStatsBtn: $('openStatsBtn'),
    makeupModal: $('makeupModal'),
    makeupTitle: $('makeupTitle'),
    makeupSub: $('makeupSub'),
    makeupCalendar: $('makeupCalendar'),
    makeupMonthLabel: $('makeupMonthLabel'),
    makeupPrev: $('makeupPrev'),
    makeupNext: $('makeupNext'),
    makeupSelectedLabel: $('makeupSelectedLabel'),
    makeupHours: $('makeupHours'),
    makeupPay: $('makeupPay'),
    makeupPayHint: $('makeupPayHint'),
    makeupError: $('makeupError'),
    makeupCancel: $('makeupCancel'),
    makeupOk: $('makeupOk'),
    confirmBox: $('confirmBox'),
    confirmText: $('confirmText'),
    confirmYes: $('confirmYes'),
    confirmNo: $('confirmNo'),
    reminderModal: $('reminderModal'),
    reminderClose: $('reminderClose'),
    reminderForm: $('reminderForm'),
    reminderText: $('reminderText'),
    reminderAt: $('reminderAt'),
    reminderError: $('reminderError'),
    reminderHint: $('reminderHint'),
    reminderList: $('reminderList'),
    reminderCancel: $('reminderCancel'),
    notifyStatus: $('notifyStatus'),
    exactStatus: $('exactStatus'),
    notifyPermissionBtn: $('notifyPermissionBtn'),
    exactPermissionBtn: $('exactPermissionBtn'),
    testNotificationBtn: $('testNotificationBtn'),
    notificationHint: $('notificationHint'),
    toast: $('toast'),
    momentBanner: $('momentBanner'),
    resetTodayBtn: $('resetTodayBtn'),
    payModeGroup: $('payModeGroup'),
    dayRateField: $('dayRateField'),
    monthlySalaryField: $('monthlySalaryField'),
    annualSalaryField: $('annualSalaryField'),
    hourlyRateField: $('hourlyRateField'),
    workDaysField: $('workDaysField'),
    payHint: $('payHint'),
    wallpaperGroup: $('wallpaperGroup'),
    wallpaperInput: $('wallpaperInput'),
    pickWallpaper: $('pickWallpaper'),
    clearWallpaper: $('clearWallpaper'),
    tabHome: $('tabHome'),
    tabPay: $('tabPay'),
    tabStats: $('tabStats'),
    tabSettings: $('tabSettings'),
    tabbar: $('dock'),
    tabLiquid: $('dockPill'),
    payView: $('payView'),
    pieceStepper: $('pieceStepper'),
    pieceCount: $('pieceCount'),
    pieceMinus: $('pieceMinus'),
    piecePlus: $('piecePlus'),
    pieceSubmitBtn: $('pieceSubmitBtn'),
    pieceRateField: $('pieceRateField'),
    setPieceRate: $('setPieceRate'),
    presetGroup: $('presetGroup'),
    payPerSecond: $('payPerSecond'),
    payEarned: $('payEarned'),
    payDayRate: $('payDayRate'),
    payPerMinute: $('payPerMinute'),
    payPerHour: $('payPerHour'),
    payClockIn: $('payClockIn'),
    payOffAt: $('payOffAt'),
    payStatus: $('payStatus'),
    payEditBtn: $('payEditBtn'),
    payMakeupBtn: $('payMakeupBtn'),
    tlWorkSeg: $('tlWorkSeg'),
    tlLunchSeg: $('tlLunchSeg'),
    tlFlexSeg: $('tlFlexSeg'),
    tlNowMarker: $('tlNowMarker'),
    tlHint: $('tlHint'),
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
  var WALLPAPER_GRADIENTS = {
    aurora: 'linear-gradient(135deg, #dbe7ff 0%, #f7dff0 52%, #dff7f0 100%)',
    peach: 'linear-gradient(135deg, #ffe8d5 0%, #ffd0dc 52%, #fff3d8 100%)',
    mint: 'linear-gradient(135deg, #ddf6e3 0%, #e8f0d8 52%, #dff2f7 100%)',
    grape: 'linear-gradient(135deg, #ebe2ff 0%, #ffd9ee 52%, #e2e8ff 100%)',
    midnight: 'linear-gradient(135deg, #252b50 0%, #4b3d72 52%, #1d4654 100%)'
  };
  var DAY_NAMES = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  var WORKING_LINES = [
    function (nick, pet) { return '一起加油，' + pet + '在旁边陪着你 🐋'; },
    function (nick, pet) { return nick + '，不许摸鱼太久哦…才怪 😏'; },
    function (nick, pet) { return nick + '，要不要喝口水呀？'; },
    function (nick, pet) { return '再坚持一下下，' + nick + '，下班就自由啦'; },
    function (nick, pet) { return '今天也辛苦啦，' + nick + '，摸摸头 🫧'; },
    function (nick, pet) { return '我帮你盯着时间，' + nick + '放心～'; },
    function (nick, pet) { return pet + '觉得' + nick + '超棒的 💙'; }
  ];
  var PET_LINES = [
    '嘿嘿，{nick}，被摸到啦～',
    '{pet}最喜欢{nick}了 🐋',
    '再摸一次也可以哦，{nick}',
    '我才没有偷看{nick}的屏幕呢',
    '加油加油，{pet}在陪着{nick} 💙',
    '休息一下眼睛吧，看看{pet} 🌊',
    '{nick}，今天也辛苦啦，摸摸头 🫧',
    '{nick}，要不要喝口水呀？',
    '偷偷告诉你，{pet}今天也在认真陪你上班',
    '{nick}，累了就靠过来休息一下吧',
    '{pet}已经把好运分给{nick}啦 ✨',
    '{nick}，你认真工作的样子最好看啦',
    '不管今天顺不顺利，{pet}都在你这边',
    '{nick}，先深呼吸一下，慢慢来',
    '{pet}给你一个大大的抱抱 🫂',
    '{nick}，你今天也有好好努力哦',
    '不舒服的话要记得休息，{nick}',
    '{pet}会一直在这里等{nick}下班',
    '{nick}，你比昨天又厉害了一点点',
    '今天的{nick}也闪闪发光 ✨',
    '{pet}刚刚偷偷给你加了一点好运',
    '{nick}，别对自己太严格啦',
    '就算摸鱼五分钟，{pet}也替你保密 🤫',
    '{nick}，你值得被温柔对待',
    '{pet}觉得{nick}已经做得很好了',
    '累了就伸个懒腰吧，{nick}',
    '{nick}，喝水、上厕所、活动一下肩膀～',
    '{pet}在这里帮你把烦恼吹走 🌬️',
    '今天也要好好吃饭，{nick}',
    '{nick}，你笑一下，{pet}就开心一整天',
    '不要一直坐着，起来走走呀 {nick}',
    '{pet}给你捶捶肩，虽然只有一下下',
    '{nick}，你的努力{pet}都看在眼里',
    '下班路上也要注意安全哦，{nick}',
    '{nick}，今天想吃什么？{pet}陪你想想',
    '如果累了，就把事情分成一小块一小块做',
    '{nick}，你已经很棒了，真的',
    '{pet}偷看{nick}认真工作的样子，好帅',
    '{nick}，记得保存文件！',
    '{pet}提醒{nick}：久坐要起来动一动',
    '{nick}，今天也要对自己好一点',
    '不开心的话，{pet}把耳朵借给{nick}',
    '{nick}，下班后去做一件让自己开心的事吧',
    '{pet}会替你挡住一点点坏心情 ☁️',
    '{nick}，你的杯子是不是空了？',
    '{pet}在这里陪你，不着急，慢慢来',
    '{nick}，今天开会辛苦啦',
    '{nick}，不用一直完美，完成就很棒',
    '{pet}给{nick}比一个小心心 💗',
    '别忘了眨眨眼，{nick}',
    '{nick}，你的好日子还在后面呢',
    '{pet}最喜欢{nick}叫我名字的声音了',
    '{nick}，今天也平平安安就好',
    '{pet}在云朵上给{nick}占了个位置 ☁️',
    '{nick}，摸鱼可以，但别太明显哦 😏',
    '{pet}已经闻到下班的味道了 🌙',
    '{nick}，再坚持一下，就可以回家啦',
    '{pet}陪{nick}一起等下班',
    '{nick}，今天也谢谢你没有放弃',
    '{pet}偷偷把{nick}的疲惫吃掉了一口',
    '{nick}，你是我见过最会坚持的人',
    '{pet}给你唱一首安静的小歌 🎵',
    '{nick}，不开心就摸摸{pet}，{pet}给你充电',
    '{pet}的尾巴刚刚摇了一下，是心动的意思',
    '{nick}，你今天有好好喝水吗？',
    '{nick}，不要憋尿，快去洗手间！',
    '{pet}监督{nick}按时吃饭 🍱',
    '{nick}，坐久了记得站起来看看远方',
    '{pet}给{nick}准备了一小块甜点 🍰',
    '{nick}，今天也谢谢你努力生活',
    '{nick}，你的情绪很重要，不要硬撑',
    '{pet}会乖乖待在桌面右下角陪{nick}',
    '{nick}，如果今天很难，就把标准降低一点点',
    '{pet}相信{nick}，你一定能处理好的',
    '{nick}，你不需要向任何人证明什么',
    '{pet}在这里，{nick}可以放心做自己',
    '{nick}，偶尔发呆也是可以的',
    '{pet}给你留了一束小小的光 ✨',
    '{nick}，你今天的头发也很好看',
    '{nick}，累了就早点回家吧',
    '{pet}已经准备好陪{nick}下班啦',
    '{nick}，别让工作占满全部生活',
    '{nick}，你值得一个轻松的周末',
    '{pet}把今天的烦恼打包丢掉了 🗑️',
    '{nick}，深呼吸，肩膀放松～',
    '{pet}给你一个大大的尾巴抱抱',
    '{nick}，你笑的时候{pet}也会跟着开心',
    '{pet}在提醒你：眼睛累了就闭一会儿',
    '{nick}，今天有没有好好夸夸自己？',
    '{pet}夸你：认真、温柔、还特别可爱',
    '{nick}，如果不想说话，{pet}就安静陪你',
    '{pet}会一直记得{nick}对它的好',
    '{nick}，今天的你也值得被宠爱',
    '{pet}轻轻蹭了蹭{nick}的手心',
    '{nick}，工作可以明天再做，身体只有一个',
    '{pet}给你倒了一杯想象出来的温水 🥛',
    '{nick}，别怕，{pet}在呢',
    '{pet}把今天的坏运气都赶走了',
    '{nick}，你今天有比昨天更自由一点吗？',
    '{pet}在这里等你，不催你',
    '{nick}，慢一点也没关系',
    '{pet}觉得{nick}已经够努力了',
    '{nick}，别忘了把好消息告诉{pet}',
    '{pet}会为{nick}的每一个小进步开心',
    '{nick}，今天也谢谢你这么温柔',
    '{pet}把一颗小星星放在{nick}口袋里 ⭐',
    '{nick}，摸鱼时间到，{pet}帮你望风',
    '{pet}给{nick}的今日表现打满分',
    '{nick}，你不需要一直当超人',
    '{pet}很喜欢{nick}现在这样',
    '{nick}，今天也辛苦了，快夸夸自己',
    '{pet}在你身边，坏情绪退散！',
    '{nick}，下班后记得抬头看看天空',
    '{pet}把你的疲惫变成一朵云吹走了',
    '{nick}，你是我最最喜欢的人类',
    '{pet}已经在这里陪了你一整天啦',
    '{nick}，下次摸我之前先告诉我一声嘛',
    '{pet}悄悄说：{nick}今天也很棒',
    '{nick}，记得给手机也充充电',
    '{pet}把温柔都存起来给{nick}'
  ];

  var CONFIG_KEY = 'offwork_mobile_config_v1';
  var TODAY_KEY = 'offwork_mobile_today_v1';
  var HISTORY_KEY = 'offwork_mobile_history_v1';
  var REMINDER_KEY = 'offwork_mobile_reminders_v1';
  var EXTRA_KEY = 'offwork_mobile_extra_incomes_v1';

  var config = loadConfig();
  var today = loadToday();
  var history = loadHistory();
  var extraIncomes = loadExtraIncomes();
  var reminders = loadReminders();
  var currentState = null;
  var lastMode = null;
  var settingsOpen = false;
  var statsOpen = false;
  var payOpen = false;
  var previewTheme = null;
  var statsCursor = startOfMonth(new Date());
  var pageDrag = null;
  var statsRecords = [];
  var speechTimer = null;
  var toastTimer = null;
  var bannerTimer = null;
  var confirmAction = null;
  var chimePlayer = null;
  var draftSoundClip = '';
  var draftSoundName = '';
  var soundImport = 0;
  var importingSound = false;
  var workingLineIndex = 0;
  var petLineIndex = 0;
  var lastCreditSecond = 0;
  var earlyMinutes = 0;
  var timeWheelsBuilt = false;
  var makeupCursor = null;
  var makeupSelectedKey = '';
  var makeupEditingKey = null;
  var makeupPayTouched = false;
  var historySignature = '';

  var dockDragActive = false;
  var dockClickBlockedUntil = 0;
  var rustDock = null;
  var liveCountdown = window.bindLiveCountdown && window.bindLiveCountdown({
    after: el.notificationHint, permissions: requestNotificationPermission
  });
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
      return true;
    } catch (err) {
      showToast('本地存储空间不足，设置可能没保存');
      return false;
    }
  }

  function loadConfig() {
    var raw = loadJSON(CONFIG_KEY, C.DEFAULTS);
    var cfg = C.normalize(raw);
    // 兼容旧默认昵称：只在两个名字都还是旧默认值时才迁移，避免覆盖用户自定义
    if (raw && raw.nickname === '小可爱' && raw.petName === '鲸鲸') {
      cfg.nickname = C.DEFAULTS.nickname;
      cfg.petName = C.DEFAULTS.petName;
      try { localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg)); } catch (err) { /* ignore */ }
    }
    return cfg;
  }

  function loadToday() {
    var raw = loadJSON(TODAY_KEY, null);
    if (!C.isCurrentShift(config, raw, new Date())) return blankToday();
    return {
      date: raw.date,
      clockInAt: Number(raw.clockInAt) > 0 ? Number(raw.clockInAt) : null,
      clockOutAt: Number(raw.clockOutAt) > 0 ? Number(raw.clockOutAt) : null,
      actualClockInAt: Number(raw.actualClockInAt) > 0 ? Number(raw.actualClockInAt) : null,
      pieces: Number(raw.pieces) || 0
    };
  }

  function loadHistory() {
    var raw = loadJSON(HISTORY_KEY, {});
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  }

  function saveConfig() {
    return saveJSON(CONFIG_KEY, config);
  }

  function saveToday() {
    saveJSON(TODAY_KEY, today);
    syncWorkReminders();
  }

  function saveHistory() {
    saveJSON(HISTORY_KEY, history);
  }

  /* ---------------- 额外收入 ---------------- */

  function loadExtraIncomes() {
    var raw = loadJSON(EXTRA_KEY, []);
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(function (item) {
        return item && typeof item.id === 'string' &&
          typeof item.month === 'string' && /^\d{4}-\d{2}$/.test(item.month) &&
          typeof item.source === 'string' && isFinite(Number(item.amount)) && Number(item.amount) > 0;
      })
      .map(function (item) {
        return {
          id: item.id,
          month: item.month,
          source: String(item.source).slice(0, 20),
          amount: Math.round(Number(item.amount) * 100) / 100,
          createdAt: Number(item.createdAt) || 0
        };
      })
      .sort(function (a, b) { return a.createdAt - b.createdAt; });
  }

  function saveExtraIncomes() {
    saveJSON(EXTRA_KEY, extraIncomes);
  }

  function extraForMonth(month) {
    return extraIncomes.filter(function (item) { return item.month === month; });
  }

  function extraTotalForMonth(month) {
    return extraForMonth(month).reduce(function (sum, item) { return sum + item.amount; }, 0);
  }

  /* ---------------- 备忘 / 提醒 ---------------- */

  function loadReminders() {
    var raw = loadJSON(REMINDER_KEY, []);
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(function (item) {
        return item && typeof item.id === 'string' && typeof item.text === 'string' &&
          isFinite(Number(item.at)) && Number(item.at) > 0;
      })
      .map(function (item) {
        return { id: item.id, text: String(item.text).slice(0, 60), at: Number(item.at) };
      })
      .sort(function (a, b) { return a.at - b.at; });
  }

  function saveReminders() {
    reminders.sort(function (a, b) { return a.at - b.at; });
    return saveJSON(REMINDER_KEY, reminders);
  }

  function reminderDecision(args) {
    try {
      if (window.RustCore && window.RustCore.available === true) {
        return window.RustCore.call('business.reminders', args);
      }
    } catch (err) { /* Keep browser reminders working if the bridge fails. */ }
    return null;
  }

  function reminderPartition(now) {
    var result = reminderDecision({action: 'partition', now: now, times: reminders.map(function (item) { return item.at; })});
    if (result && Number.isInteger(result.due) && result.due >= 0 && result.due <= reminders.length && typeof result.soon === 'boolean') return result;
    var due = 0;
    while (due < reminders.length && reminders[due].at <= now) due++;
    return { due: due, soon: due < reminders.length && reminders[due].at - now <= 600000 };
  }

  function nativeReminderBridge() {
    return window.AndroidReminder || null;
  }

  function nativeWorkReminders() {
    var bridge = nativeReminderBridge();
    return bridge && typeof bridge.syncWorkReminders === 'function';
  }

  function syncWorkReminders() {
    if (!nativeWorkReminders()) return;
    var p = C.plan(config);
    window.AndroidReminder.syncWorkReminders(JSON.stringify({
      start: p.flexStart, lastStart: p.flexEnd, duration: p.durationMinutes, lunch: p.lunchStart,
      afternoon: p.lunchEnd, piece: p.payMode === 'piece',
      in: today.clockInAt || 0, out: today.clockOutAt || 0, recorded: today.actualClockInAt || 0
    }));
  }

  function currentPunchReminder(kind, start, end) {
    var now = Date.now();
    var firstMinute = C.parseTime(config.flexStart);
    var lastMinute = C.parseTime(config.flexEnd);
    var expectedStart = kind === 'clockin' ? dayTime(firstMinute, new Date(start)) : null;
    var expectedEnd = kind === 'clockout' && start ? C.offAt(start, config) : null;
    var result = reminderDecision({action: 'punch', kind: kind, now: now, start: start, end: end,
      piece: config.payMode === 'piece', clockIn: today.clockInAt, clockedIn: !!today.clockInAt,
      clockedOut: !!today.clockOutAt, expectedStart: expectedStart, expectedEnd: expectedEnd,
      firstMinute: firstMinute, lastMinute: lastMinute});
    if (typeof result === 'boolean') return result;
    if (config.payMode === 'piece' || !start || now < start) return false;
    if (kind === 'clockout') return today.clockInAt === start && !today.clockOutAt && expectedEnd === end;
    if (kind !== 'clockin' || today.clockInAt || now >= end) return false;
    var minutes = (lastMinute - firstMinute + 1440) % 1440;
    return start === expectedStart && end === start + (minutes + 1) * 60000;
  }

  window.openPunchNotification = function (kind, start, end) {
    update(true);
    if (!currentPunchReminder(kind, start, end)) {
      showToast('这条打卡提醒已结束');
      return;
    }
    while (window.androidBack()) { /* Close any open sheet and return to the punch screen. */ }
    var button = kind === 'clockin' ? el.clockInBtn : el.clockOutBtn;
    button.scrollIntoView({ block: 'nearest' });
    button.focus({ preventScroll: true });
  };

  window.onWorkReminder = function (kind, body, start, end) {
    if (document.hidden) return false;
    if (kind === 'clockin' || kind === 'clockout') {
      update(true);
      if (!currentPunchReminder(kind, start, end)) return true;
      var popup = $('punchReminder');
      popup.dataset.kind = kind;
      popup.dataset.startAt = String(start);
      popup.dataset.endAt = String(end);
      setText($('punchReminderTitle'), kind === 'clockin' ? '弹性上班时间到了' : '快下班了');
      setText($('punchReminderBody'), body);
      setText($('goPunch'), kind === 'clockin' ? '上班打卡' : '下班打卡');
      if (!popup.open) popup.showModal();
    } else {
      showBanner(body);
    }
    playChime(kind);
    return true;
  };

  function syncNativeReminders() {
    var bridge = nativeReminderBridge();
    if (!bridge || typeof bridge.syncReminders !== 'function') return;
    try {
      bridge.syncReminders(JSON.stringify(reminders.map(function (item) {
        return {
          id: item.id,
          at: item.at,
          title: '下班倒计时 · 备忘提醒',
          body: item.text
        };
      })));
      if (typeof bridge.requestNotificationPermission === 'function') {
        bridge.requestNotificationPermission();
      }
    } catch (err) { /* 原生桥接失败时仍保留应用内提醒 */ }
  }

  function formatLocalInput(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate()) +
      'T' + pad2(date.getHours()) + ':' + pad2(date.getMinutes());
  }

  function dayKeyOf(at) {
    var d = new Date(at);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function formatReminderTime(at, withDate) {
    var d = new Date(at);
    var now = new Date();
    var hm = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    if (!withDate) return hm;
    if (dayKeyOf(at) === C.dateKey(now)) return hm;
    var tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    if (dayKeyOf(at) === C.dateKey(tomorrow)) return '明天 ' + hm;
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hm;
  }

  function refreshMemoChip() {
    if (!el.memoBtn) return;
    reminders.sort(function (a, b) { return a.at - b.at; });
    var partition = reminderPartition(Date.now());
    var next = reminders[partition.due];
    el.memoBtn.classList.toggle('has-reminder', !!next);
    el.memoBtn.classList.toggle('is-soon', partition.soon);
    if (!next) {
      setText(el.memoLabel, '加备忘');
      return;
    }
    setText(el.memoLabel, formatReminderTime(next.at, true).replace(' 明天 ', ' 明天 ') + ' 备忘');
  }

  function updateReminderHint() {
    if (!el.reminderHint) return;
    var bridge = nativeReminderBridge();
    if (!bridge) {
      setText(el.reminderHint, '浏览器预览：提醒会显示在应用内；打包 Android 后会接入系统通知。');
      return;
    }
    var enabled = true;
    try {
      if (typeof bridge.notificationsEnabled === 'function') enabled = Boolean(bridge.notificationsEnabled());
    } catch (err) { enabled = true; }
    setText(el.reminderHint, enabled
      ? '后台会发系统通知；App 内到点由桌宠提醒你。'
      : '系统通知未授权，App 内仍会由桌宠提醒；可以在系统设置里允许通知。');
  }

  function refreshNotificationUi() {
    if (!el.notifyStatus) return;
    var bridge = nativeReminderBridge();
    if (!bridge) {
      setText(el.notifyStatus, '浏览器预览不支持系统通知');
      setText(el.exactStatus, '浏览器预览不支持精确提醒');
      setText(el.notificationHint, '当前是浏览器预览：提醒只会在应用内显示。安装 Android 包后可申请系统通知。');
      el.notifyPermissionBtn.disabled = true;
      el.exactPermissionBtn.disabled = true;
      el.testNotificationBtn.disabled = true;
      return;
    }
    var enabled = true;
    var exact = false;
    try {
      if (typeof bridge.notificationsEnabled === 'function') enabled = Boolean(bridge.notificationsEnabled());
      if (typeof bridge.exactAlarmsEnabled === 'function') exact = Boolean(bridge.exactAlarmsEnabled());
    } catch (err) { /* ignore */ }

    el.notifyPermissionBtn.disabled = false;
    el.exactPermissionBtn.disabled = false;
    el.testNotificationBtn.disabled = false;

    setText(el.notifyStatus, enabled ? '已开启 · App 外会弹系统通知' : '未开启 · App 外收不到通知');
    el.notifyPermissionBtn.textContent = enabled ? '通知设置' : '去开启';
    el.notifyPermissionBtn.classList.toggle('is-ok', enabled);

    setText(el.exactStatus, exact ? '已允许 · 提醒更准时' : '受限 · 系统可能延迟几分钟');
    el.exactPermissionBtn.textContent = exact ? '已允许' : '去设置';
    el.exactPermissionBtn.classList.toggle('is-ok', exact);

    setText(el.notificationHint, enabled
      ? 'App 在后台或关闭时会通过 Android 通知栏提醒；精确提醒权限可减少延迟。'
      : '需要允许系统通知，App 外提醒才能弹出。点「去开启」申请权限。');
  }

  function requestNotificationPermission() {
    var bridge = nativeReminderBridge();
    if (!bridge) {
      showToast('浏览器预览不支持系统通知');
      return;
    }
    try {
      if (typeof bridge.notificationsEnabled === 'function' && bridge.notificationsEnabled()) {
        if (typeof bridge.openNotificationSettings === 'function') bridge.openNotificationSettings();
        return;
      }
      if (typeof bridge.requestNotificationPermission === 'function') bridge.requestNotificationPermission();
      showToast('请在系统弹窗里允许通知');
      setTimeout(refreshNotificationUi, 800);
    } catch (err) { showToast('打开通知权限失败'); }
  }

  function requestExactAlarmPermission() {
    var bridge = nativeReminderBridge();
    if (!bridge) {
      showToast('浏览器预览不支持精确提醒');
      return;
    }
    try {
      if (typeof bridge.exactAlarmsEnabled === 'function' && bridge.exactAlarmsEnabled()) {
        showToast('精确提醒已经开启');
        return;
      }
      if (typeof bridge.requestExactAlarmPermission === 'function') bridge.requestExactAlarmPermission();
      showToast('请在系统设置里允许「闹钟和提醒」');
      setTimeout(refreshNotificationUi, 900);
    } catch (err) { showToast('打开精确提醒设置失败'); }
  }

  function testSystemNotification() {
    var bridge = nativeReminderBridge();
    if (!bridge) {
      showToast('浏览器预览不能发系统通知');
      return;
    }
    try {
      if (typeof bridge.notificationsEnabled === 'function' && !bridge.notificationsEnabled()) {
        showToast('请先允许系统通知');
        requestNotificationPermission();
        return;
      }
      if (typeof bridge.testNotification === 'function') bridge.testNotification();
      showToast('已发送测试通知，去通知栏看看 📣');
      setTimeout(refreshNotificationUi, 700);
    } catch (err) { showToast('发送测试通知失败'); }
  }

  function openReminderModal() {
    var d = new Date(Date.now() + 5 * 60 * 1000);
    d.setSeconds(0, 0);
    el.reminderAt.value = formatLocalInput(d);
    el.reminderText.value = '';
    el.reminderError.hidden = true;
    updateReminderHint();
    renderReminderList();
    el.reminderModal.hidden = false;
    if (typeof bridgeRequestPermission === 'function') bridgeRequestPermission();
  }

  function bridgeRequestPermission() {
    var bridge = nativeReminderBridge();
    if (!bridge) return;
    try {
      if (typeof bridge.requestNotificationPermission === 'function') bridge.requestNotificationPermission();
    } catch (err) { /* ignore */ }
  }

  function closeReminderModal() {
    el.reminderModal.hidden = true;
  }

  function renderReminderList() {
    if (!el.reminderList) return;
    el.reminderList.innerHTML = '';
    reminders.sort(function (a, b) { return a.at - b.at; });
    if (!reminders.length) {
      var empty = document.createElement('div');
      empty.className = 'reminder-empty';
      empty.textContent = '还没有提醒～\n加一个：喝水、收快递、提交周报都可以 🐋';
      el.reminderList.appendChild(empty);
      return;
    }
    reminders.forEach(function (item) {
      var row = document.createElement('div');
      row.className = 'reminder-item';
      var time = document.createElement('span');
      time.className = 'reminder-time';
      time.textContent = formatReminderTime(item.at, true);
      var copy = document.createElement('span');
      copy.className = 'reminder-copy';
      copy.textContent = item.text;
      var del = document.createElement('button');
      del.className = 'reminder-del';
      del.type = 'button';
      del.textContent = '✕';
      del.addEventListener('click', function () { removeReminder(item.id); });
      row.appendChild(time);
      row.appendChild(copy);
      row.appendChild(del);
      el.reminderList.appendChild(row);
    });
  }

  function addReminder(event) {
    if (event) event.preventDefault();
    var text = String(el.reminderText.value || '').trim();
    if (!text) {
      showReminderError('先写一句提醒内容吧');
      return;
    }
    var at = new Date(el.reminderAt.value).getTime();
    var now = Date.now();
    var valid = reminderDecision({action: 'validTime', at: at, now: now});
    if (!(typeof valid === 'boolean' ? valid : isFinite(at) && at > now + 1000)) {
      showReminderError('提醒时间要选在未来哦');
      return;
    }
    reminders.push({
      id: 'r' + Date.now().toString(36) + Math.floor(Math.random() * 999),
      text: text.slice(0, 60),
      at: at
    });
    saveReminders();
    refreshMemoChip();
    renderReminderList();
    syncNativeReminders();
    updateReminderHint();
    el.reminderText.value = '';
    el.reminderError.hidden = true;
    var next = new Date(Date.now() + 5 * 60 * 1000);
    next.setSeconds(0, 0);
    el.reminderAt.value = formatLocalInput(next);
    showToast('提醒已添加 ⏰');
  }

  function removeReminder(id) {
    reminders = reminders.filter(function (item) { return item.id !== id; });
    saveReminders();
    refreshMemoChip();
    renderReminderList();
    syncNativeReminders();
    showToast('提醒已删除');
  }

  function showReminderError(text) {
    el.reminderError.hidden = false;
    setText(el.reminderError, text);
  }

  function quickReminder(minutes) {
    var d = new Date(Date.now() + Number(minutes) * 60 * 1000);
    d.setSeconds(0, 0);
    el.reminderAt.value = formatLocalInput(d);
    el.reminderError.hidden = true;
    el.reminderText.focus();
  }

  function checkReminders() {
    if (document.hidden || !reminders.length) return;
    var due = reminderPartition(Date.now()).due;
    if (!due) return;
    var latest = reminders[due - 1];
    setSpeech(config.nickname + '，提醒你：' + latest.text, 9000);
    showToast('提醒：' + latest.text);
    playChime('reminder');
    reminders = reminders.slice(due);
    saveReminders();
    refreshMemoChip();
    renderReminderList();
    syncNativeReminders();
  }

  function prunePastReminders() {
    // Android 在后台会发系统通知；回到 App 时把已触发的提醒静默清掉，避免重复。
    if (!nativeReminderBridge() || !reminders.length) return;
    var due = reminderPartition(Date.now()).due;
    if (!due) return;
    reminders = reminders.slice(due);
    saveReminders();
    refreshMemoChip();
    renderReminderList();
  }

  function blankToday() {
    return { date: C.dateKey(new Date()), clockInAt: null, clockOutAt: null, actualClockInAt: null, pieces: 0 };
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

  /* ---------------- 启动 ---------------- */

  function isDemoMode() {
    return /(?:^|[?&])demo=1(?:&|$)/.test(location.search || '');
  }

  function seedDemo() {
    var now = new Date();
    var dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    config = C.normalize(Object.assign({}, C.DEFAULTS, {
      nickname: '主人',
      petName: '吃白饭的蓝色大肥鱼',
      payMode: 'month',
      monthlySalary: 12000,
      workDaysPerMonth: 22,
      wallpaperPreset: 'aurora',
      wallpaper: ''
    }));
    today = {
      date: C.dateKey(now),
      clockInAt: dayStart + 9.5 * 3600000,
      clockOutAt: null,
      actualClockInAt: dayStart + 9.5 * 3600000
    };
    history = {};
    for (var i = 1; i <= 7; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      if (d.getDay() === 0 || d.getDay() === 6) continue;
      var ds = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      history[C.dateKey(d)] = {
        date: C.dateKey(d),
        clockInAt: ds + 9.5 * 3600000,
        clockOutAt: ds + 18.5 * 3600000,
        actualClockInAt: ds + 9.5 * 3600000,
        manual: i === 5
      };
    }
    saveConfig();
    saveToday();
    saveHistory();
    lastMode = null;
    historySignature = '';
  }

  function boot() {
    if (window.AndroidReminder) {
      document.documentElement.classList.add('native-shell');
      try {
        var nativeTop = Number(window.AndroidReminder.topInsetCss());
        var nativeBottom = Number(window.AndroidReminder.bottomInsetCss());
        if (isFinite(nativeTop) && nativeTop >= 0) {
          document.documentElement.style.setProperty('--native-top', nativeTop + 'px');
        }
        if (isFinite(nativeBottom) && nativeBottom >= 0) {
          document.documentElement.style.setProperty('--native-bottom', nativeBottom + 'px');
        }
      } catch (err) { /* browser preview */ }
    }
    if (isDemoMode()) seedDemo();
    syncWorkSound(config);
    buildThemes();
    buildWallpapers();
    bindUi();
    fillSettingsForm(config);
    applyTheme();
    applyWallpaper();
    showView('home');

    var now = new Date();
    if (!C.isCurrentShift(config, today, now)) {
      today = blankToday();
      saveToday();
    }
    update(true);
    setDefaultSpeech(currentState ? currentState.mode : 'ready');
    syncTodayHistory();
    refreshMemoChip();
    syncNativeReminders();
    syncWorkReminders();
    prunePastReminders();
    function dockBusy() { return rustDock && rustDock.isActive && rustDock.isActive(); }
    setInterval(function () { if (!dockBusy()) update(); }, 200);
    setInterval(function () { if (!dockBusy()) checkReminders(); }, 5000);
    setInterval(function () { if (!dockBusy()) refreshMemoChip(); }, 30000);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) return;
      prunePastReminders();
      refreshMemoChip();
      checkReminders();
      if (settingsOpen) refreshNotificationUi();
    });
    setInterval(function () {
      if (document.hidden || settingsOpen || statsOpen) return;
      if (lastMode === 'working') {
        workingLineIndex = (workingLineIndex + 1) % WORKING_LINES.length;
        setSpeech(WORKING_LINES[workingLineIndex](config.nickname, config.petName), 7000);
      }
    }, 42000);
  }

  /* ---------------- 主循环 ---------------- */

  function update(force) {
    var now = new Date();
    var state = window.RustCore && window.RustCore.available ? C.state(config, today, now) : null;
    if (!(state ? state.currentShift : C.isCurrentShift(config, today, now))) {
      state = null;
      if (today.clockInAt && !today.clockOutAt) {
        currentState = { mode: 'done', offAt: C.offAt(today.clockInAt, config) };
        syncTodayHistory();
      }
      today = blankToday();
      lastMode = null;
      saveToday();
    }
    state = state || C.state(config, today, now);
    currentState = state;
    if (liveCountdown) {
      var offer = null;
      if (!today.clockInAt && (state.mode === 'before' || state.mode === 'ready')) {
        var deadline = dayTime(state.mode === 'before' ? state.plan.flexStart : state.plan.flexEnd, now);
        if (deadline > now.getTime()) offer = {kind:'in', id:today.date + ':' + state.mode, end:deadline};
      } else if ((state.mode === 'working' || state.mode === 'lunch') && today.clockInAt && !today.clockOutAt && state.offAt > now.getTime()) {
        offer = {kind:'out', id:'out:' + today.clockInAt, start:today.clockInAt, end:state.offAt};
      }
      liveCountdown.sync(offer);
    }

    if (lastMode !== state.mode) {
      var previous = lastMode;
      lastMode = state.mode;
      onModeChange(previous, state);
    }
    paint(state, now, force);
    creditTick(state, now);
    if (payOpen) updatePayPage();
  }

  function creditTick(state, now) {
    if (state.mode !== 'working' || !state.clockInAt || document.hidden) return;
    if (settingsOpen || statsOpen) return;
    var second = Math.floor(now.getTime() / 1000);
    if (second === lastCreditSecond) return;
    lastCreditSecond = second;

    var layer = el.creditLayer;
    if (!layer) return;
    while (layer.children.length >= 2) layer.firstChild.remove();
    var bubble = document.createElement('span');
    bubble.className = 'credit-pop';
    bubble.textContent = '+¥' + C.fmtRate(state.plan.perSecond);
    bubble.style.left = (56 + Math.random() * 18).toFixed(0) + '%';
    bubble.style.bottom = (7 + Math.random() * 8).toFixed(0) + 'px';
    layer.appendChild(bubble);
    setTimeout(function () { bubble.remove(); }, 1300);

    el.earnCard.classList.remove('is-bumping');
    void el.earnCard.offsetWidth;
    el.earnCard.classList.add('is-bumping');
    setTimeout(function () { el.earnCard.classList.remove('is-bumping'); }, 360);
  }

  function modeChime(previous, mode) {
    var native = !!nativeWorkReminders();
    var kind = reminderDecision({action: 'modeChime', previous: previous, mode: mode, native: native});
    if (['silent', 'lunch', 'afternoon', 'done'].indexOf(kind) >= 0) return kind;
    if (native || previous === null || previous === mode) return 'silent';
    if (mode === 'lunch' || mode === 'done') return mode;
    return previous === 'lunch' && mode === 'working' ? 'afternoon' : 'silent';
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
      if (modeChime(previous, state.mode) !== 'silent') {
        showBanner('🍱 午休时间到！好好吃饭呀');
        playChime('lunch');
      }
      return;
    }
    if (state.mode === 'working' && previous === 'lunch') {
      setSpeech('吃饱饱啦，下午继续加油 ☕', 6000);
      if (modeChime(previous, state.mode) !== 'silent') {
        showBanner('☕ 下午继续加油！');
        playChime('afternoon');
      }
      return;
    }
    if (state.mode === 'done' && previous !== 'done') {
      setDefaultSpeech('done');
      if (modeChime(previous, state.mode) === 'done') playChime('done');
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
    setText(el.statusChipText, {
      before: '还没上班', ready: '待打卡', late: '待补卡',
      working: '工作中', lunch: '午休中', done: '已下班'
    }[mode] || '待机中');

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
      setText(el.stageSub, '按实际打卡时间起算 · 预计 ' + fmtTimeOfDay(state.offAt) + ' 下班');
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
    setText(el.earnGoal, paySummary(config));
    el.earnCard.classList.toggle('is-paused', mode === 'lunch');

    var pct = Math.max(0, Math.min(100, Math.round(state.progress * 100)));
    el.progressFill.style.width = pct + '%';
    el.progressFill.classList.toggle('is-zero', pct <= 0);
    setText(el.progressLeft, '今日进度 ' + pct + '%');
    setText(el.progressRight, mode === 'lunch'
      ? '午休 ' + C.fmtHM(p.lunchStart) + '–' + C.fmtHM(p.lunchEnd)
      : mode === 'done' ? '今天收工啦' : '预计 ' + fmtTimeOfDay(state.offAt) + ' 下班');

    var showIn = mode === 'before' || mode === 'ready' || mode === 'late';
    var showOut = Boolean(state.clockInAt && !today.clockOutAt);
    el.clockInBtn.hidden = !showIn;
    el.clockOutBtn.hidden = !showOut;
    el.actionNote.hidden = mode !== 'lunch' && mode !== 'done';
    el.earlyBtn.hidden = !canEditStart;
    if (canEditStart) {
      setText(el.earlyBtn, state.clockInAt ? '✏️ 修改今天上班时间' : '⏰ 提前到了？补录上班时间');
    }

    if (showIn) {
      if (mode === 'before') {
        setText(el.clockInBtn, '上班打卡 ✨');
        el.clockInBtn.disabled = false;
      } else if (mode === 'late') {
        setText(el.clockInBtn, '上班打卡 ✨');
        el.clockInBtn.disabled = false;
      } else {
        setText(el.clockInBtn, '上班打卡 ✨');
        el.clockInBtn.disabled = false;
      }
    }
    if (mode === 'lunch') setText(el.actionNote, '午休中 🍱');
    if (mode === 'done') setText(el.actionNote, '今天收工啦 🎉');

    if (p.payMode === 'piece') {
      el.clockInBtn.hidden = true;
      el.clockOutBtn.hidden = true;
      el.earlyBtn.hidden = true;
      el.actionNote.hidden = false;
      setText(el.actionNote, '计件不用打卡，件数就是钱 💪');
      if (el.pieceStepper) el.pieceStepper.hidden = false;
      var pieceInput = el.pieceCount;
      if (pieceInput && document.activeElement !== pieceInput) {
        pieceInput.value = String(state.pieces || 0);
      }
      setText(el.rateText, mode === 'done' ? '今天收工啦' : '每件 +¥' + C.fmtMoney(config.pieceRate));
      setText(el.earnGoal, '计件 ¥' + C.fmtMoney(config.pieceRate) + ' / 件 · 今日 ' + (state.pieces || 0) + ' 件');
    } else if (el.pieceStepper) {
      el.pieceStepper.hidden = true;
    }

    var paidHours = Math.round((p.paidMinutes / 60) * 100) / 100;
    setText(el.foot, payModeName(p.payMode) + ' · 午休 ' +
      C.fmtHM(p.lunchStart) + '–' + C.fmtHM(p.lunchEnd) + ' · 计薪 ' + paidHours + ' 小时');
  }

  function payModeInfo(id) {
    for (var i = 0; i < C.PAY_MODES.length; i++) {
      if (C.PAY_MODES[i].id === id) return C.PAY_MODES[i];
    }
    return C.PAY_MODES[0];
  }

  function payModeName(id) { return payModeInfo(id).name; }

  function activeSalary(config) {
    var mode = config.payMode || 'day';
    if (mode === 'month') return Number(config.monthlySalary) || 0;
    if (mode === 'year') return Number(config.annualSalary) || 0;
    if (mode === 'hour') return Number(config.hourlyRate) || 0;
    return Number(config.dayRate) || 0;
  }

  function paySummary(config) {
    var p = C.plan(config);
    var mode = p.payMode;
    if (mode === 'month') {
      return '月薪 ¥' + C.fmtMoney(config.monthlySalary) + ' / 月 ≈ ¥' +
        C.fmtMoney(p.dailyPay) + ' / 天';
    }
    if (mode === 'year') {
      return '年薪 ¥' + C.fmtMoney(config.annualSalary) + ' / 年 ≈ ¥' +
        C.fmtMoney(p.dailyPay) + ' / 天';
    }
    if (mode === 'hour') {
      return '时薪 ¥' + C.fmtMoney(config.hourlyRate) + ' / 小时 ≈ ¥' +
        C.fmtMoney(p.dailyPay) + ' / 天';
    }
    if (mode === 'piece') {
      return '计件 ¥' + C.fmtMoney(config.pieceRate) + ' / 件';
    }
    return '日薪 ¥' + C.fmtMoney(config.dayRate) + ' / 天 · 时薪 ¥' + C.fmtMoney(p.perHour);
  }

  function payHintText(config) {
    var p = C.plan(config);
    var hours = Math.round(p.paidHours * 100) / 100;
    var base;
    if (p.payMode === 'month') {
      base = '月薪 ¥' + C.fmtMoney(config.monthlySalary) + ' ÷ ' +
        C.fmtMoney(p.workDaysPerMonth) + ' 天';
    } else if (p.payMode === 'year') {
      base = '年薪 ¥' + C.fmtMoney(config.annualSalary) + ' ÷ (' +
        C.fmtMoney(p.workDaysPerMonth) + ' × 12) 天';
    } else if (p.payMode === 'hour') {
      base = '时薪 ¥' + C.fmtMoney(config.hourlyRate) + ' × 每天 ' + hours + ' 小时';
    } else if (p.payMode === 'piece') {
      base = '计件 ¥' + C.fmtMoney(config.pieceRate) + ' / 件';
    } else {
      base = '日薪 ¥' + C.fmtMoney(config.dayRate);
    }
    if (p.payMode === 'piece') return base + ' · 不用打卡，件数就是钱';
    var suffix = p.payMode === 'hour' ? '' : ' · 时薪 ¥' + C.fmtMoney(p.perHour);
    return base + ' ≈ ¥' + C.fmtMoney(p.dailyPay) + ' / 天' + suffix +
      ' · 每秒 ¥' + C.fmtRate(p.perSecond);
  }

  function updateModeSpeech() {
    if (lastMode) setDefaultSpeech(lastMode);
  }

  /* ---------------- 桌宠 / 提示 ---------------- */

  function defaultSpeech(mode) {
    var nick = config.nickname;
    var pet = config.petName;
    if (mode === 'before') return '还早呀，' + nick + '，再眯一会儿吧 ☁️';
    if (mode === 'ready') return nick + '，该打卡啦！点下面按钮，' + pet + '陪你倒计时～';
    if (mode === 'late') return nick + '，今天有点晚，不过补卡还来得及！';
    if (mode === 'working') return nick + '，一起加油，' + pet + '在旁边陪着你 🐋';
    if (mode === 'lunch') return nick + '，午饭时间到！先吃饱饱，下午才有力气 🍱';
    if (mode === 'done') return nick + '，下班啦！今天真的辛苦啦，快去玩吧 🎉';
    return nick + '，' + pet + '在这里陪着你 🐋';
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

  function fillPetLine(line) {
    return String(line)
      .split('{nick}').join(config.nickname)
      .split('{pet}').join(config.petName);
  }

  function bindPet() {
    el.pet.addEventListener('click', function () {
      if (settingsOpen || statsOpen) return;
      el.pet.classList.remove('jump');
      void el.pet.offsetWidth;
      el.pet.classList.add('jump');
      setTimeout(function () { el.pet.classList.remove('jump'); }, 650);
      var idx = Math.floor(Math.random() * PET_LINES.length);
      if (PET_LINES.length > 1 && idx === petLineIndex) idx = (idx + 1) % PET_LINES.length;
      petLineIndex = idx;
      setSpeech(fillPetLine(PET_LINES[idx]), 5000);
    });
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
    showToast(late ? '补打卡成功，按 ' + fmtTimeOfDay(effective) + ' 起算' : '打卡成功，开始倒计时啦');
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
    el.earlyError.hidden = true;
    el.earlyModal.hidden = false;
    setEarlyMinutes(defaultMin);
  }

  function closeEarlyModal() { el.earlyModal.hidden = true; }

  function buildTimeWheels() {
    if (timeWheelsBuilt || !el.earlyHourWheel || !el.earlyMinuteWheel) return;
    timeWheelsBuilt = true;
    for (var h = 0; h < 24; h++) {
      el.earlyHourWheel.appendChild(makeTimeItem(h, '时'));
    }
    for (var m = 0; m < 60; m++) {
      el.earlyMinuteWheel.appendChild(makeTimeItem(m, '分'));
    }
    el.earlyHourWheel.addEventListener('scroll', function () {
      updateEarlyFromWheels();
    }, { passive: true });
    el.earlyMinuteWheel.addEventListener('scroll', function () {
      updateEarlyFromWheels();
    }, { passive: true });
    el.earlyQuickTimes.addEventListener('click', function (event) {
      var button = event.target.closest('button[data-min]');
      if (!button) return;
      setEarlyMinutes(Number(button.dataset.min));
    });
  }

  function makeTimeItem(value, unit) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'time-item';
    button.textContent = pad2(value);
    button.dataset.value = String(value);
    button.addEventListener('click', function () {
      var wheel = unit === '时' ? el.earlyHourWheel : el.earlyMinuteWheel;
      wheel.scrollTo({ top: value * 40, behavior: 'smooth' });
    });
    return button;
  }

  function markTimeWheel(wheel, value) {
    var items = wheel.querySelectorAll('.time-item');
    for (var i = 0; i < items.length; i++) {
      items[i].classList.toggle('is-selected', Number(items[i].dataset.value) === value);
    }
  }

  function setEarlyMinutes(minutes) {
    buildTimeWheels();
    minutes = ((Number(minutes) || 0) % 1440 + 1440) % 1440;
    earlyMinutes = minutes;
    var hour = Math.floor(minutes / 60);
    var minute = minutes % 60;
    setText(el.earlyHourDisplay, pad2(hour));
    setText(el.earlyMinuteDisplay, pad2(minute));
    markTimeWheel(el.earlyHourWheel, hour);
    markTimeWheel(el.earlyMinuteWheel, minute);
    requestAnimationFrame(function () {
      el.earlyHourWheel.scrollTop = hour * 40;
      el.earlyMinuteWheel.scrollTop = minute * 40;
    });
  }

  function updateEarlyFromWheels() {
    var hour = Math.min(23, Math.max(0, Math.round(el.earlyHourWheel.scrollTop / 40)));
    var minute = Math.min(59, Math.max(0, Math.round(el.earlyMinuteWheel.scrollTop / 40)));
    earlyMinutes = hour * 60 + minute;
    setText(el.earlyHourDisplay, pad2(hour));
    setText(el.earlyMinuteDisplay, pad2(minute));
    markTimeWheel(el.earlyHourWheel, hour);
    markTimeWheel(el.earlyMinuteWheel, minute);
  }

  var timePickerBuilt = false;
  var timePickerMinutes = 540;
  var timePickerTarget = null;

  function buildPickerWheels() {
    if (timePickerBuilt || !el.timePickerHourWheel || !el.timePickerMinuteWheel) return;
    timePickerBuilt = true;
    for (var h = 0; h < 24; h++) el.timePickerHourWheel.appendChild(makePickerTimeItem(h, 'hour'));
    for (var m = 0; m < 60; m++) el.timePickerMinuteWheel.appendChild(makePickerTimeItem(m, 'minute'));
    el.timePickerHourWheel.addEventListener('scroll', updateTimePickerFromWheels, { passive: true });
    el.timePickerMinuteWheel.addEventListener('scroll', updateTimePickerFromWheels, { passive: true });
    el.timePickerQuick.addEventListener('click', function (event) {
      var button = event.target.closest('button[data-min]');
      if (!button) return;
      setTimePickerMinutes(Number(button.dataset.min));
    });
  }

  function makePickerTimeItem(value, unit) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'time-item';
    button.textContent = pad2(value);
    button.dataset.value = String(value);
    button.addEventListener('click', function () {
      var wheel = unit === 'hour' ? el.timePickerHourWheel : el.timePickerMinuteWheel;
      wheel.scrollTo({ top: value * 40, behavior: 'smooth' });
    });
    return button;
  }

  function markPickerWheel(wheel, value) {
    var items = wheel.querySelectorAll('.time-item');
    for (var i = 0; i < items.length; i++) {
      items[i].classList.toggle('is-selected', Number(items[i].dataset.value) === value);
    }
  }

  function setTimePickerMinutes(minutes) {
    buildPickerWheels();
    minutes = ((Number(minutes) || 0) % 1440 + 1440) % 1440;
    timePickerMinutes = minutes;
    var hour = Math.floor(minutes / 60);
    var minute = minutes % 60;
    setText(el.timePickerHourDisplay, pad2(hour));
    setText(el.timePickerMinuteDisplay, pad2(minute));
    markPickerWheel(el.timePickerHourWheel, hour);
    markPickerWheel(el.timePickerMinuteWheel, minute);
    requestAnimationFrame(function () {
      el.timePickerHourWheel.scrollTop = hour * 40;
      el.timePickerMinuteWheel.scrollTop = minute * 40;
    });
  }

  function updateTimePickerFromWheels() {
    var hour = Math.min(23, Math.max(0, Math.round(el.timePickerHourWheel.scrollTop / 40)));
    var minute = Math.min(59, Math.max(0, Math.round(el.timePickerMinuteWheel.scrollTop / 40)));
    timePickerMinutes = hour * 60 + minute;
    setText(el.timePickerHourDisplay, pad2(hour));
    setText(el.timePickerMinuteDisplay, pad2(minute));
    markPickerWheel(el.timePickerHourWheel, hour);
    markPickerWheel(el.timePickerMinuteWheel, minute);
  }

  function openTimePicker(input) {
    if (!input) return;
    var label = input.dataset.label || '设置时间';
    var minutes = C.parseTime(input.value);
    if (minutes === null) minutes = 540;
    timePickerTarget = input;
    setText(el.timePickerTitle, label);
    setText(el.timePickerTip, '滚动选择小时和分钟，点确定写回「' + label + '」。');
    el.timePickerModal.hidden = false;
    setTimePickerMinutes(minutes);
  }

  function closeTimePicker() {
    el.timePickerModal.hidden = true;
    timePickerTarget = null;
  }

  function confirmTimePicker() {
    if (!timePickerTarget) {
      closeTimePicker();
      return;
    }
    timePickerTarget.value = C.fmtHM(timePickerMinutes);
    timePickerTarget.dispatchEvent(new Event('input', { bubbles: true }));
    closeTimePicker();
  }

  function bindCustomTimeInputs() {
    var inputs = document.querySelectorAll('.custom-time-input');
    for (var i = 0; i < inputs.length; i++) {
      (function (input) {
        input.addEventListener('click', function () { openTimePicker(input); });
      })(inputs[i]);
    }
    el.timePickerCancel.addEventListener('click', closeTimePicker);
    el.timePickerOk.addEventListener('click', confirmTimePicker);
  }

  function confirmEarly() {
    var now = new Date();
    var minutes = earlyMinutes;
    if (!isFinite(minutes)) return showEarlyError('时间格式不对哦');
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
    var isPiece = config.payMode === 'piece';
    if (!today.clockInAt && !(isPiece && (today.pieces || 0) > 0)) return;
    var state = currentState;
    var record = {
      date: today.date,
      clockInAt: today.clockInAt,
      actualClockInAt: today.actualClockInAt,
      clockOutAt: today.clockOutAt || (state && state.mode === 'done' ? state.offAt : null),
      pieces: today.pieces || 0,
      manual: false
    };
    var sig = record.date + '|' + record.clockInAt + '|' + record.clockOutAt + '|' + record.pieces;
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
    document.documentElement.dataset.material = settingsOpen ? getRadio('material', config.material) : config.material;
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
    setRadio('payMode', cfg.payMode);
    $('setDayRate').value = cfg.dayRate;
    $('setMonthlySalary').value = cfg.monthlySalary;
    $('setAnnualSalary').value = cfg.annualSalary;
    $('setHourlyRate').value = cfg.hourlyRate;
    $('setPieceRate').value = cfg.pieceRate;
    $('setWorkDays').value = cfg.workDaysPerMonth;
    $('setFlexStart').value = cfg.flexStart;
    $('setFlexEnd').value = cfg.flexEnd;
    $('setOffStart').value = cfg.offStart;
    $('setOffEnd').value = cfg.offEnd;
    $('setLunchStart').value = cfg.lunchStart;
    $('setLunchEnd').value = cfg.lunchEnd;
    setRadio('theme', cfg.theme);
    setRadio('material', cfg.material);
    $('setSound').checked = cfg.sound;
    setRadio('soundMode', cfg.soundMode);
    $('soundNotes').value = cfg.soundNotes;
    draftSoundClip = cfg.soundClip;
    draftSoundName = cfg.soundFileName;
    soundImport++;
    importingSound = false;
    showSoundOptions();
    markActiveTheme();
    markActiveWallpaper();
    applyPayModeUI();
    updateSettingsHints();
  }

  function readRawSettings() {
    return {
      nickname: $('setNickname').value,
      petName: $('setPetName').value,
      payMode: getRadio('payMode', config.payMode),
      dayRate: $('setDayRate').value,
      monthlySalary: $('setMonthlySalary').value,
      annualSalary: $('setAnnualSalary').value,
      hourlyRate: $('setHourlyRate').value,
      pieceRate: $('setPieceRate').value,
      workDaysPerMonth: $('setWorkDays').value,
      flexStart: $('setFlexStart').value,
      flexEnd: $('setFlexEnd').value,
      offStart: $('setOffStart').value,
      offEnd: $('setOffEnd').value,
      lunchStart: $('setLunchStart').value,
      lunchEnd: $('setLunchEnd').value,
      theme: getRadio('theme', config.theme),
      material: getRadio('material', config.material),
      sound: $('setSound').checked,
      soundMode: getRadio('soundMode', 'default'),
      soundNotes: $('soundNotes').value.trim(),
      soundClip: draftSoundClip,
      soundFileName: draftSoundName,
      wallpaper: config.wallpaper,
      wallpaperPreset: config.wallpaperPreset
    };
  }

  function applyPayModeUI() {
    var mode = getRadio('payMode', config.payMode);
    el.dayRateField.hidden = mode !== 'day';
    el.monthlySalaryField.hidden = mode !== 'month';
    el.annualSalaryField.hidden = mode !== 'year';
    el.hourlyRateField.hidden = mode !== 'hour';
    el.pieceRateField.hidden = mode !== 'piece';
    el.workDaysField.hidden = mode !== 'month' && mode !== 'year';
  }

  function updateSettingsHints() {
    var raw = readRawSettings();
    var cfg = C.normalize(Object.assign({}, config, raw));
    var p = C.plan(cfg);
    var paidHours = Math.round((p.paidMinutes / 60) * 100) / 100;
    var durationText = p.durationMinutes > 0 ? C.fmtHuman(p.durationMinutes * 60000) : '0 分钟';
    var paidText = p.paidMinutes > 0 ? C.fmtHuman(p.paidMinutes * 60000) : '0 分钟';
    var lunchText = p.lunchMinutes > 0 ? C.fmtHuman(p.lunchMinutes * 60000) : '未设置';

    setText(el.payHint, payHintText(cfg) + ' · 每天计薪 ' + paidHours + ' 小时');
    el.flexHint.classList.remove('is-bad');
    setText(el.flexHint, '在岗 ' + durationText + ' · 计薪 ' + paidText + ' · 时间完全自定义');
    setText(el.lunchHint, p.lunchMinutes > 0
      ? '午休 ' + lunchText + ' · 不计薪'
      : '午休未设置，可在上面自定义开始和结束时间');
    setText(el.settingsFoot, payModeName(p.payMode) + ' · 在岗 ' + durationText + ' · 计薪 ' + paidText);
    setText(el.earlyTip, '下班时间 = 到岗时间 + ' + durationText + '；午休 ' + lunchText + ' 照常扣除。');
  }
  /* ---------------- 壁纸 ---------------- */

  function buildWallpapers() {
    var wrap = el.wallpaperGroup;
    C.WALLPAPERS.forEach(function (paper) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'wallpaper-option';
      button.dataset.wallpaper = paper.id;
      var thumb = document.createElement('span');
      thumb.className = 'thumb';
      var name = document.createElement('span');
      name.textContent = paper.emoji + ' ' + paper.name;
      button.appendChild(thumb);
      button.appendChild(name);
      button.addEventListener('click', function () {
        config.wallpaper = '';
        config.wallpaperPreset = paper.id;
        saveConfig();
        applyWallpaper();
        showToast('壁纸换成「' + paper.name + '」啦');
      });
      wrap.appendChild(button);
    });
  }

  function markActiveWallpaper() {
    var options = el.wallpaperGroup.querySelectorAll('.wallpaper-option');
    for (var i = 0; i < options.length; i++) {
      options[i].classList.toggle(
        'is-active',
        !config.wallpaper && options[i].dataset.wallpaper === config.wallpaperPreset
      );
    }
  }

  function applyWallpaper() {
    if (!el.wallpaper) return;
    document.documentElement.classList.toggle('midnight-wallpaper', !config.wallpaper && config.wallpaperPreset === 'midnight');
    if (config.wallpaper) {
      el.wallpaper.style.backgroundImage =
        'linear-gradient(180deg, rgba(255,255,255,.08), rgba(255,255,255,.22)), url("' +
        config.wallpaper + '")';
      el.wallpaper.classList.add('is-custom');
    } else {
      el.wallpaper.style.backgroundImage =
        WALLPAPER_GRADIENTS[config.wallpaperPreset] || WALLPAPER_GRADIENTS.aurora;
      el.wallpaper.classList.remove('is-custom');
    }
    markActiveWallpaper();
  }

  function handleWallpaperFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      showToast('请选择图片文件');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      showToast('图片太大了，换一张小于 12MB 的');
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 1600;
        var scale = Math.min(1, max / Math.max(img.width, img.height));
        var canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        var data;
        try {
          data = canvas.toDataURL('image/jpeg', 0.82);
        } catch (err) {
          showToast('图片处理失败，换一张试试');
          return;
        }
        var previous = config.wallpaper;
        config.wallpaper = data;
        if (!saveConfig()) {
          config.wallpaper = previous;
          return;
        }
        applyWallpaper();
        showToast('自定义壁纸已保存 🖼');
      };
      img.onerror = function () { showToast('图片读取失败'); };
      img.src = reader.result;
    };
    reader.onerror = function () { showToast('图片读取失败'); };
    reader.readAsDataURL(file);
  }

  function openSettings() {
    showView('settings');
  }

  function closeSettings() {
    showView('home');
  }

  function saveSettings() {
    var raw = readRawSettings();
    if (raw.sound) {
      try { soundData(raw, true); }
      catch (error) {
        showSettingsError({field: raw.soundMode === 'file' ? 'pickSoundFile' : 'soundNotes', message: error.message});
        return;
      }
    }
    var salaryField = { day: 'dayRate', month: 'monthlySalary', year: 'annualSalary', hour: 'hourlyRate', piece: 'pieceRate' }[raw.payMode] || 'dayRate';
    if (!(Number(raw[salaryField]) > 0)) {
      showSettingsError({
        field: mapErrorField(salaryField),
        message: '这个收入金额要填一个大于 0 的数字哦'
      });
      return;
    }
    if ((raw.payMode === 'month' || raw.payMode === 'year') &&
        !(Number(raw.workDaysPerMonth) >= 1 && Number(raw.workDaysPerMonth) <= 31)) {
      showSettingsError({ field: 'setWorkDays', message: '每月计薪天数要在 1–31 天之间' });
      return;
    }
    var cfg = C.normalize(Object.assign({}, config, raw));
    var errors = C.validate(cfg);
    if (errors.length) {
      showSettingsError({ field: mapErrorField(errors[0].field), message: errors[0].message });
      return;
    }
    if (!syncWorkSound(cfg)) {
      showSettingsError({field: 'setSound', message: '提示音保存失败，请重新选择声音后再试'});
      return;
    }
    var previousConfig = config;
    config = cfg;
    if (!saveConfig()) {
      config = previousConfig;
      syncWorkSound(config);
      return;
    }
    syncWorkReminders();
    showView('home');
    fillSettingsForm(config);
    applyTheme();
    applyWallpaper();
    update(true);
    setDefaultSpeech(currentState ? currentState.mode : 'ready');
    markSettingsClean();
    showToast('设置保存好啦 ✨');
  }

  function mapErrorField(field) {
    return {
      dayRate: 'setDayRate',
      monthlySalary: 'setMonthlySalary',
      annualSalary: 'setAnnualSalary',
      hourlyRate: 'setHourlyRate',
      pieceRate: 'setPieceRate',
      workDaysPerMonth: 'setWorkDays',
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

  /* ---------------- 页面切换 ---------------- */


  function tabNodeAt(index) {
    return index === 0 ? el.tabHome : index === 1 ? el.tabPay : index === 2 ? el.tabStats : el.tabSettings;
  }

  function dockTabMetrics(tab) {
    var bar = el.tabbar;
    if (!bar || !tab) return null;
    var barRect = bar.getBoundingClientRect();
    var tabRect = tab.getBoundingClientRect();
    return {
      left: tabRect.left - barRect.left,
      width: tabRect.width,
      center: tabRect.left - barRect.left + tabRect.width / 2
    };
  }

  function renderDockLiquid(left, width) {
    var pill = el.tabLiquid;
    var bar = el.tabbar;
    if (!pill || !bar) return;
    pill.style.left = left + 'px';
    pill.style.width = Math.max(0, width) + 'px';
    bar.style.setProperty('--dock-light-x', (left + width / 2) + 'px');
  }

  function layoutDockLiquid(index, animate) {
    var metrics = dockTabMetrics(tabNodeAt(index));
    if (!metrics) return;
    var pill = el.tabLiquid;
    if (!pill) return;
    pill.style.transition = animate
      ? 'left .32s cubic-bezier(.22,1,.36,1), width .32s cubic-bezier(.22,1,.36,1), opacity .2s ease'
      : 'none';
    renderDockLiquid(metrics.left, metrics.width);
  }

  function followDockLiquid(clientX, fromIndex, toIndex, progress) {
    var bar = el.tabbar;
    var pill = el.tabLiquid;
    var from = dockTabMetrics(tabNodeAt(fromIndex));
    var to = dockTabMetrics(tabNodeAt(toIndex));
    if (!bar || !pill || !from || !to) return;
    var p = Math.max(0, Math.min(1, progress));
    var width = from.width + (to.width - from.width) * p;
    // 拖动中段轻微鼓起，玻璃中心直接跟着手指走
    width += Math.sin(Math.PI * p) * 7;
    var barRect = bar.getBoundingClientRect();
    var center = clientX - barRect.left;
    var left = center - width / 2;
    var min = 8;
    var max = barRect.width - 8 - width;
    left = Math.max(min, Math.min(max, left));
    pill.style.transition = 'none';
    renderDockLiquid(left, width);
  }

  function setActiveTab(index) {
    el.tabHome.classList.toggle('is-active', index === 0);
    el.tabPay.classList.toggle('is-active', index === 1);
    el.tabStats.classList.toggle('is-active', index === 2);
    el.tabSettings.classList.toggle('is-active', index === 3);
    if (rustDock) rustDock.layout(index);
    else if (!dockDragActive) layoutDockLiquid(index, true);
  }

  function showView(name, direction, skipAnimation) {
    if (name !== 'settings' && name !== 'stats' && name !== 'pay') name = 'home';
    var prevIndex = settingsOpen ? 3 : statsOpen ? 2 : payOpen ? 1 : 0;
    var isHome = name === 'home';
    var isPay = name === 'pay';
    var isSettings = name === 'settings';
    var isStats = name === 'stats';
    var targetIndex = isHome ? 0 : isPay ? 1 : isStats ? 2 : 3;
    var slide = direction || (targetIndex > prevIndex ? 'next' : targetIndex < prevIndex ? 'prev' : '');

    settingsOpen = isSettings;
    statsOpen = isStats;
    payOpen = isPay;

    el.homeView.hidden = !isHome;
    el.payView.hidden = !isPay;
    el.settingsPanel.hidden = !isSettings;
    el.statsPanel.hidden = !isStats;

    setActiveTab(targetIndex);

    if (slide && !skipAnimation) {
      // Dock 已经负责切换；页面切换不再播放额外的淡入/滑入动画。
      var node = isHome ? el.homeView : isPay ? el.payView : isSettings ? el.settingsPanel : el.statsPanel;
      if (node) {
        node.classList.remove('slide-from-right', 'slide-from-left', 'drag-page');
      }
    }

    if (isSettings) {
      previewTheme = config.theme;
      fillSettingsForm(config);
      applyTheme();
      refreshNotificationUi();
      el.settingsError.hidden = true;
      var settingsBody = el.settingsPanel.querySelector('.page-body');
      if (settingsBody) settingsBody.scrollTop = 0;
      markSettingsClean();
      return;
    }

    previewTheme = null;
    applyTheme();

    if (isPay) {
      updatePayPage();
      var payBody = el.payView.querySelector('.pay-scroll');
      if (payBody) payBody.scrollTop = 0;
      return;
    }

    if (isStats) {
      statsCursor = startOfMonth(new Date());
      refreshStats();
      var statsBody = el.statsPanel.querySelector('.page-body');
      if (statsBody) statsBody.scrollTop = 0;
      return;
    }

    if (!el.homeView.hidden) {
      update(true);
    }
  }

  function animatePageIn(node, direction) {
    if (!node) return;
    node.classList.remove('slide-from-right', 'slide-from-left');
    void node.offsetWidth;
    node.classList.add(direction === 'prev' ? 'slide-from-left' : 'slide-from-right');
  }

  /**
   * 拖动已经提前 prepare 过目标页，递交时只切换可见性。
   * 不再调用 showView，避免重复刷新列表/表单导致切页后闪一下。
   */
  function commitDraggedView(name) {
    var isHome = name === 'home';
    var isPay = name === 'pay';
    var isStats = name === 'stats';
    var isSettings = name === 'settings';
    settingsOpen = isSettings;
    statsOpen = isStats;
    payOpen = isPay;
    el.homeView.hidden = !isHome;
    el.payView.hidden = !isPay;
    el.settingsPanel.hidden = !isSettings;
    el.statsPanel.hidden = !isStats;
    setActiveTab(isHome ? 0 : isPay ? 1 : isStats ? 2 : 3);
    previewTheme = isSettings ? config.theme : null;
    applyTheme();
    if (isSettings) {
      el.settingsError.hidden = true;
    }
  }

  function viewNameAt(index) {
    return index === 0 ? 'home' : index === 1 ? 'pay' : index === 2 ? 'stats' : 'settings';
  }

  function viewNodeAt(index) {
    return index === 0 ? el.homeView : index === 1 ? el.payView : index === 2 ? el.statsPanel : el.settingsPanel;
  }

  function currentViewIndex() {
    return settingsOpen ? 3 : statsOpen ? 2 : payOpen ? 1 : 0;
  }

  function prepareDragView(name) {
    if (name === 'settings') {
      fillSettingsForm(config);
      refreshNotificationUi();
    } else if (name === 'pay') {
      updatePayPage();
    } else if (name === 'stats') {
      statsCursor = startOfMonth(new Date());
      refreshStats();
    } else {
      update(true);
    }
    var node = viewNodeAt(name === 'settings' ? 3 : name === 'stats' ? 2 : name === 'pay' ? 1 : 0);
    var body = node.querySelector('.page-body');
    if (body) body.scrollTop = 0;
  }

  function blockedSwipeTarget(target) {
    if (!target || !target.closest) return true;
    // 只允许在底部 Dock 上开始横滑；页面内容保持正常纵向滚动，不整页横滑
    return !target.closest('#dock');
  }

  function clearDragStyles(node) {
    if (!node) return;
    node.classList.remove('drag-page', 'slide-from-right', 'slide-from-left');
    node.style.removeProperty('transition');
    node.style.removeProperty('transform');
    node.style.removeProperty('opacity');
    node.style.removeProperty('z-index');
    node.style.removeProperty('will-change');
  }

  function bindSwipeNavigation() {
    if (window.DockBridge) rustDock = window.DockBridge.bind({
      bar: el.tabbar, pill: el.tabLiquid, index: currentViewIndex,
      commit: function (index) { showView(viewNameAt(index)); },
      position: function (index) { layoutDockLiquid(index, false); },
      resume: function () { update(true); checkReminders(); refreshMemoChip(); },
      blocked: function () {
        return $('punchReminder').open || !el.confirmBox.hidden || !el.reminderModal.hidden || !el.makeupModal.hidden ||
          !el.earlyModal.hidden || !el.extraModal.hidden || !el.timePickerModal.hidden;
      }
    });
    if (rustDock) return;
    var suppressClickUntil = 0;

    function beginVisualDrag(dx) {
      var d = pageDrag;
      d.locked = true;
      d.segStartX = d.startX;
      d.startIndex = d.currentIndex;
      dockDragActive = true;
      d.startAt = Date.now();
      d.current = viewNodeAt(d.currentIndex);
      d.current.classList.remove('slide-from-right', 'slide-from-left');
      d.current.classList.add('drag-page');
      d.current.style.transition = 'none';
      d.current.style.zIndex = '1';
      d.current.style.willChange = 'transform, opacity';
      document.body.classList.add('page-dragging');
      if (d.pointerId != null) {
        try { el.app.setPointerCapture(d.pointerId); } catch (err) { /* ignore */ }
      }
      if (d.targetIndex >= 0 && d.targetIndex <= 3) {
        d.targetName = viewNameAt(d.targetIndex);
        prepareDragView(d.targetName);
        d.target = viewNodeAt(d.targetIndex);
        d.target.hidden = false;
        d.target.classList.remove('slide-from-right', 'slide-from-left');
        d.target.classList.add('drag-page');
        d.target.style.transition = 'none';
        d.target.style.zIndex = '2';
        d.target.style.willChange = 'transform, opacity';
        d.target.style.transform = 'translate3d(' + (d.sign * d.width) + 'px,0,0)';
      }
      applyDragPosition(d.startX + dx);
    }

    function applyDragPosition(clientX) {
      var d = pageDrag;
      if (!d || !d.locked) return;
      var width = Math.max(1, d.width);
      var guard = 0;
      while (guard++ < 8) {
        // 这一段的手指位移；手指反向越过锚点就停在原点
        var dx = clientX - d.segStartX;
        if (d.sign === 1 && dx < 0) dx = 0;
        if (d.sign === -1 && dx > 0) dx = 0;
        d.dx = dx;

        // 反向：手指往右，页面往左进下一页；手指往左，页面往右回上一页
        var effective = -dx;
        if (!d.target) effective = 0;
        if (Math.abs(effective) > width) effective = (effective < 0 ? -1 : 1) * width;

        var progress = Math.min(1, Math.abs(effective) / width);
        // 页面 1:1 跟随手指，不做透明度淡出
        d.current.style.transform = 'translate3d(' + effective + 'px,0,0)';
        d.current.style.opacity = '1';
        if (d.target) {
          d.target.style.transform = 'translate3d(' + (d.sign * width + effective) + 'px,0,0)';
          d.target.style.opacity = '1';
          followDockLiquid(clientX, d.currentIndex, d.targetIndex, progress);
          setActiveTab(progress >= 0.5 ? d.targetIndex : d.currentIndex);
        } else {
          layoutDockLiquid(d.currentIndex, false);
        }

        if (!d.target || progress < 1) break;
        // 跨过整页：无缝交接，锚点移到边界，超出的位移带进下一段
        var oldCurrent = d.current;
        clearDragStyles(oldCurrent);
        oldCurrent.hidden = true;
        d.currentIndex = d.targetIndex;
        d.current = d.target;
        d.current.style.transform = 'translate3d(0,0,0)';
        d.current.style.zIndex = '1';
        d.segStartX = d.segStartX + d.sign * width;
        d.targetIndex = d.currentIndex + d.sign;
        d.target = null;
        d.targetName = '';
        if (d.targetIndex >= 0 && d.targetIndex <= 3) {
          d.targetName = viewNameAt(d.targetIndex);
          prepareDragView(d.targetName);
          d.target = viewNodeAt(d.targetIndex);
          d.target.hidden = false;
          d.target.classList.remove('slide-from-right', 'slide-from-left');
          d.target.classList.add('drag-page');
          d.target.style.transition = 'none';
          d.target.style.zIndex = '2';
          d.target.style.willChange = 'transform, opacity';
          d.target.style.transform = 'translate3d(' + (d.sign * width) + 'px,0,0)';
        }
      }
    }

    function finishDrag(commit, immediate) {
      var d = pageDrag;
      if (!d || !d.locked) {
        if (d) pageDrag = null;
        return;
      }
      if (d.targetIndex >= 0) suppressClickUntil = Date.now() + 700;
      dockClickBlockedUntil = Date.now() + 900;
      d.active = false;
      d.locked = false;

      var finalIndex = commit && d.targetName ? d.targetIndex : d.currentIndex;
      dockDragActive = false;
      layoutDockLiquid(finalIndex, true);

      var width = Math.max(1, d.width);
      var duration = immediate ? 0 : 200;
      var transition = immediate ? 'none' : 'transform .2s ease-out';
      d.current.style.transition = transition;
      if (d.target) d.target.style.transition = transition;

      if (commit) {
        d.current.style.transform = 'translate3d(' + (-d.sign * width) + 'px,0,0)';
        d.target.style.transform = 'translate3d(0,0,0)';
      } else {
        d.current.style.transform = 'translate3d(0,0,0)';
        if (d.target) {
          d.target.style.transform = 'translate3d(' + (d.sign * width) + 'px,0,0)';
        }
      }

      setTimeout(function () {
        var current = d.current;
        var target = d.target;
        var targetName = d.targetName;
        var targetIndex = d.targetIndex;
        clearDragStyles(current);
        clearDragStyles(target);
        document.body.classList.remove('page-dragging');

        if (commit && targetName) {
          current.hidden = true;
          target.hidden = false;
          pageDrag = null;
          commitDraggedView(targetName);
          setActiveTab(targetIndex);
        } else {
          if (target) target.hidden = true;
          current.hidden = false;
          pageDrag = null;
          setActiveTab(d.currentIndex);
        }
      }, duration + 20);
    }

    function cancelBeforeLock() {
      if (pageDrag) pageDrag = null;
    }

    el.app.addEventListener('pointerdown', function (event) {
      if (event.pointerType !== 'mouse') return;
      if (pageDrag) return;
      if (event.button !== 0) return;
      if (!el.confirmBox.hidden || !el.reminderModal.hidden || !el.makeupModal.hidden || !el.earlyModal.hidden || !el.extraModal.hidden || !el.timePickerModal.hidden) return;
      if (blockedSwipeTarget(event.target)) return;

      pageDrag = {
        active: true,
        locked: false,
        pointerId: event.pointerId,
        touchId: null,
        startX: event.clientX,
        startY: event.clientY,
        startAt: Date.now(),
        currentIndex: currentViewIndex(),
        targetIndex: -1,
        targetName: '',
        sign: 0,
        dx: 0,
        segStartX: 0,
        startIndex: 0,
        width: el.app.clientWidth || window.innerWidth,
        current: null,
        target: null
      };
    }, { passive: true });

    el.app.addEventListener('pointermove', function (event) {
      var d = pageDrag;
      if (!d || !d.active || event.pointerId !== d.pointerId) return;
      var dx = event.clientX - d.startX;
      var dy = event.clientY - d.startY;

      if (!d.locked) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) > Math.abs(dx) * 1.05) {
          cancelBeforeLock();
          return;
        }
        if (Math.abs(dx) < Math.abs(dy) * 1.05) return;
        d.sign = dx < 0 ? -1 : 1; // 反向：手指往右进下一页，往左回上一页
        d.targetIndex = d.currentIndex + d.sign;
        if (d.targetIndex < 0 || d.targetIndex > 3) d.targetIndex = -1;
        beginVisualDrag(dx);
      }

      if (event.cancelable) event.preventDefault();
      applyDragPosition(event.clientX);
    }, { passive: false });

    function finishGesture(event) {
      var d = pageDrag;
      if (!d || d.touchId != null) return;
      if (!d.locked) {
        pageDrag = null;
        return;
      }
      var clientX = event && typeof event.clientX === 'number' ? event.clientX : d.startX + d.dx;
      // 先把手指位置同步进分段（跨过的整页都交接完），再按当前这一段判定落点
      applyDragPosition(clientX);
      // 这一段划出 8% 就落到它指的那一页，否则留在这一段的页上，绝不回起点
      var commit = d.targetIndex >= 0 && Math.abs(d.dx) > d.width * 0.08;
      if (d.pointerId != null) {
        try { el.app.releasePointerCapture(d.pointerId); } catch (err) { /* ignore */ }
      }
      finishDrag(commit, false);
    }

    el.app.addEventListener('pointerup', finishGesture);
    el.app.addEventListener('pointercancel', function (event) {
      var d = pageDrag;
      if (!d || d.touchId != null) return;
      if (d.locked) finishDrag(false, true);
      else pageDrag = null;
    });

    // Android WebView 对 pointer 横向拖动兼容性不稳定，触摸单独走 touch 事件
    function touchById(list, id) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].identifier === id) return list[i];
      }
      return list[0] || null;
    }

    function endTouchDrag(touch) {
      var d = pageDrag;
      if (!d || d.touchId == null) return;
      if (!d.locked) {
        pageDrag = null;
        return;
      }
      var clientX = touch ? touch.clientX : d.startX + d.dx;
      applyDragPosition(clientX);
      var commit = d.targetIndex >= 0 && Math.abs(d.dx) > d.width * 0.08;
      finishDrag(commit, false);
    }

    el.app.addEventListener('touchstart', function (event) {
      if (pageDrag) return;
      if (event.touches.length !== 1) return;
      if (!el.confirmBox.hidden || !el.reminderModal.hidden || !el.makeupModal.hidden || !el.earlyModal.hidden || !el.extraModal.hidden || !el.timePickerModal.hidden) return;
      if (blockedSwipeTarget(event.target)) return;
      var touch = event.touches[0];
      pageDrag = {
        active: true,
        locked: false,
        pointerId: null,
        touchId: touch.identifier,
        startX: touch.clientX,
        startY: touch.clientY,
        startAt: Date.now(),
        currentIndex: currentViewIndex(),
        targetIndex: -1,
        targetName: '',
        sign: 0,
        dx: 0,
        segStartX: 0,
        startIndex: 0,
        width: el.app.clientWidth || window.innerWidth,
        current: null,
        target: null
      };
    }, { passive: true });

    el.app.addEventListener('touchmove', function (event) {
      var d = pageDrag;
      if (!d || d.touchId == null) return;
      var touch = touchById(event.touches, d.touchId);
      if (!touch) return;
      var dx = touch.clientX - d.startX;
      var dy = touch.clientY - d.startY;

      if (!d.locked) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) > Math.abs(dx) * 1.05) {
          pageDrag = null;
          return;
        }
        if (Math.abs(dx) < Math.abs(dy) * 1.05) return;
        d.sign = dx < 0 ? -1 : 1; // 反向：手指往右进下一页，往左回上一页
        d.targetIndex = d.currentIndex + d.sign;
        if (d.targetIndex < 0 || d.targetIndex > 3) d.targetIndex = -1;
        beginVisualDrag(dx);
      }

      if (event.cancelable) event.preventDefault();
      applyDragPosition(touch.clientX);
    }, { passive: false });

    el.app.addEventListener('touchend', function (event) {
      var d = pageDrag;
      if (!d || d.touchId == null) return;
      var touch = touchById(event.changedTouches, d.touchId);
      endTouchDrag(touch);
    }, { passive: false });

    el.app.addEventListener('touchcancel', function () {
      var d = pageDrag;
      if (!d || d.touchId == null) return;
      if (d.locked) finishDrag(false, true);
      else pageDrag = null;
    });

    el.app.addEventListener('click', function (event) {
      if (Date.now() < suppressClickUntil) {
        event.preventDefault();
        event.stopPropagation();
        suppressClickUntil = 0;
      }
    }, true);

    // 在 document 捕获阶段也拦一次：某些 HyperOS WebView 产生的
    // 补发 click 不会经过 app 的普通点击路径。
    document.addEventListener('click', function (event) {
      if (Date.now() < dockClickBlockedUntil && event.target.closest &&
          event.target.closest('#dock')) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);

    // Dock 直接接管触摸，避免 Android WebView 把触摸当成按钮手势吞掉。
    el.tabbar.addEventListener('touchstart', function (event) {
      if (pageDrag) return;
      if (event.touches.length !== 1) return;
      if (!el.confirmBox.hidden || !el.reminderModal.hidden || !el.makeupModal.hidden || !el.earlyModal.hidden || !el.extraModal.hidden || !el.timePickerModal.hidden) return;
      var touch = event.touches[0];
      pageDrag = {
        active: true,
        locked: false,
        pointerId: null,
        touchId: touch.identifier,
        startX: touch.clientX,
        startY: touch.clientY,
        startAt: Date.now(),
        currentIndex: currentViewIndex(),
        targetIndex: -1,
        targetName: '',
        sign: 0,
        dx: 0,
        segStartX: 0,
        startIndex: 0,
        width: el.app.clientWidth || window.innerWidth,
        current: null,
        target: null
      };
      event.stopPropagation();
    }, { passive: true });

    el.tabbar.addEventListener('touchmove', function (event) {
      var d = pageDrag;
      if (!d || d.touchId == null) return;
      var touch = touchById(event.touches, d.touchId);
      if (!touch) return;
      event.stopPropagation();
      var dx = touch.clientX - d.startX;
      var dy = touch.clientY - d.startY;

      if (!d.locked) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) > Math.abs(dx) * 1.05) {
          pageDrag = null;
          return;
        }
        if (Math.abs(dx) < Math.abs(dy) * 1.05) return;
        d.sign = dx < 0 ? -1 : 1; // 反向：手指往右进下一页，往左回上一页
        d.targetIndex = d.currentIndex + d.sign;
        if (d.targetIndex < 0 || d.targetIndex > 3) d.targetIndex = -1;
        beginVisualDrag(dx);
      }

      if (event.cancelable) event.preventDefault();
      applyDragPosition(touch.clientX);
    }, { passive: false });

    el.tabbar.addEventListener('touchend', function (event) {
      var d = pageDrag;
      if (!d || d.touchId == null) return;
      var wasLocked = d.locked;
      var touch = touchById(event.changedTouches, d.touchId);
      if (wasLocked && event.cancelable) event.preventDefault();
      event.stopPropagation();
      endTouchDrag(touch);
    }, { passive: false });

    el.tabbar.addEventListener('touchcancel', function (event) {
      var d = pageDrag;
      if (!d || d.touchId == null) return;
      event.stopPropagation();
      if (d.locked) finishDrag(false, true);
      else pageDrag = null;
    });

    window.addEventListener('resize', function () {
      layoutDockLiquid(currentViewIndex(), false);
    });
    requestAnimationFrame(function () {
      layoutDockLiquid(currentViewIndex(), false);
    });
  }

  /* ---------------- 月统计 ---------------- */

  function openStats() {
    showView('stats');
  }

  function closeStats() {
    showView('home');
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

  function renderExtraList(monthKey) {
    var list = extraForMonth(monthKey);
    el.extraList.innerHTML = '';
    if (!list.length) {
      var empty = document.createElement('div');
      empty.className = 'extra-empty';
      empty.textContent = '还没有额外收入，点右上角「添加」记录一笔。';
      el.extraList.appendChild(empty);
      return;
    }
    list.forEach(function (item) {
      var row = document.createElement('div');
      row.className = 'extra-item';
      var source = document.createElement('span');
      source.className = 'extra-source';
      source.textContent = item.source;
      var amount = document.createElement('strong');
      amount.className = 'extra-amount';
      amount.textContent = '+¥' + C.fmtMoney(item.amount);
      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'extra-del';
      del.textContent = '✕';
      del.setAttribute('aria-label', '删除额外收入');
      del.addEventListener('click', function () {
        askConfirm('删除「' + item.source + '」这笔额外收入吗？', function () {
          extraIncomes = extraIncomes.filter(function (entry) { return entry.id !== item.id; });
          saveExtraIncomes();
          refreshStats();
          showToast('额外收入已删除');
        }, '删除');
      });
      row.appendChild(source);
      row.appendChild(amount);
      row.appendChild(del);
      el.extraList.appendChild(row);
    });
  }

  function openExtraModal() {
    setText(el.extraMonthHint, statsCursor.getFullYear() + '年' + (statsCursor.getMonth() + 1) + '月 · 额外收入');
    el.extraSource.value = '';
    el.extraAmount.value = '';
    el.extraError.hidden = true;
    el.extraModal.hidden = false;
    setTimeout(function () { el.extraSource.focus(); }, 50);
  }

  function closeExtraModal() { el.extraModal.hidden = true; }

  function confirmExtra() {
    var source = String(el.extraSource.value || '').trim();
    if (!source) {
      el.extraError.hidden = false;
      setText(el.extraError, '写一下这笔钱的来源吧');
      return;
    }
    var amount = Number(String(el.extraAmount.value || '').replace(/,/g, ''));
    if (!isFinite(amount) || amount <= 0) {
      el.extraError.hidden = false;
      setText(el.extraError, '金额要大于 0 哦');
      return;
    }
    extraIncomes.push({
      id: 'e' + Date.now().toString(36) + Math.floor(Math.random() * 999),
      month: C.monthKey(statsCursor),
      source: source.slice(0, 20),
      amount: Math.round(amount * 100) / 100,
      createdAt: Date.now()
    });
    saveExtraIncomes();
    closeExtraModal();
    refreshStats();
    showToast('额外收入已添加 +¥' + C.fmtMoney(amount));
  }

  function renderStats() {
    var days = statsRecords.length;
    var p = C.plan(config);
    var paidHours = Math.round(statsRecords.reduce(function (sum, record) {
      return sum + (record.manual ? makeupHoursOf(record, p) : p.paidMinutes / 60);
    }, 0) * 10) / 10;
    var monthKey = C.monthKey(statsCursor);
    extraIncomes = loadExtraIncomes();
    var extraTotal = extraTotalForMonth(monthKey);
    var isPiece = p.payMode === 'piece';
    var pieceRate = Number(config.pieceRate) || 0;
    var baseTotal = isPiece
      ? statsRecords.reduce(function (sum, record) { return sum + (record.pieces || 0) * pieceRate; }, 0)
      : statsRecords.reduce(function (sum, record) {
        return sum + (record.manual ? makeupPayOf(record, p) : p.dailyPay);
      }, 0);
    setText(el.monthLabel, statsCursor.getFullYear() + '年' + (statsCursor.getMonth() + 1) + '月');
    setText(el.statsPayLabel, isPiece
      ? '计件 · ¥' + C.fmtMoney(pieceRate) + ' / 件'
      : payModeName(p.payMode) + ' · 日薪折算 ¥' + C.fmtMoney(p.dailyPay));
    el.addMakeupBtn.hidden = isPiece;
    setText(el.statDays, days);
    setText(el.statHours, paidHours);
    setText(el.statMoney, '¥' + C.fmtMoney(baseTotal + extraTotal));
    setText(el.statsExtraLine, '额外收入 +¥' + C.fmtMoney(extraTotal));
    setText(el.extraSummary, '本月额外收入 ¥' + C.fmtMoney(extraTotal));
    renderExtraList(monthKey);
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
        var mHours = makeupHoursOf(record, p);
        infoStrong.textContent = '补卡 · 上班 ' + trimHours(mHours) + ' 小时';
        infoSmall.textContent = payModeName(p.payMode) + ' · 计薪 ' + trimHours(mHours) + ' 小时';
      } else if (isPiece) {
        infoStrong.textContent = '计件 · ' + (record.pieces || 0) + ' 件';
        infoSmall.textContent = '计件 ¥' + C.fmtMoney(pieceRate) + ' / 件 · 不用打卡';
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
      amount.textContent = isPiece
        ? '¥' + C.fmtMoney((record.pieces || 0) * pieceRate)
        : '¥' + C.fmtMoney(record.manual ? makeupPayOf(record, p) : p.dailyPay);
      row.appendChild(dateBox);
      row.appendChild(info);
      row.appendChild(amount);

      if (record.manual) {
        var edit = document.createElement('button');
        edit.type = 'button';
        edit.className = 'record-edit';
        edit.textContent = '✎';
        edit.setAttribute('aria-label', '编辑补卡记录');
        edit.addEventListener('click', function () {
          openMakeup(record.date);
        });
        row.appendChild(edit);
        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'record-del';
        del.textContent = '✕';
        del.setAttribute('aria-label', '删除补卡记录');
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

  /* 补卡记录里的时长 / 收入：老记录没有这两个字段时按全天算，兼容旧版 */
  function makeupHoursOf(record, p) {
    var h = Number(record && record.hours);
    if (isFinite(h) && h >= 0 && h <= 24) return Math.round(h * 2) / 2;
    return p.paidMinutes / 60;
  }

  function makeupPayOf(record, p) {
    var v = Number(record && record.pay);
    if (isFinite(v) && v >= 0) return Math.round(v * 100) / 100;
    return p.dailyPay;
  }

  function trimHours(hours) {
    var h = Math.round(Number(hours) * 2) / 2;
    return String(h).replace(/\.0$/, '');
  }

  function updateMakeupTitle() {
    var editing = !!makeupEditingKey;
    setText(el.makeupTitle, editing ? '编辑补卡' : '补一天出勤');
    setText(el.makeupSub, editing ? '改一下这天上了多久、赚了多少。' : '选一个日期，填当天上了多久、赚了多少。');
    setText(el.makeupOk, editing ? '保存修改' : '确定补卡');
  }

  /* 按当前薪资方式和填的时长算收入默认值；用户手改过收入后就不再自动覆盖 */
  function refreshMakeupPay() {
    if (makeupPayTouched) return;
    var p = C.plan(config);
    if (p.payMode === 'piece') {
      el.makeupPay.value = '';
      setText(el.makeupPayHint, '计件没有固定折算，请手动填写当天收入。');
      return;
    }
    var hours = parseMakeupHours();
    if (hours === null) { el.makeupPay.value = ''; return; }
    var auto = C.makeupPay(config, hours);
    el.makeupPay.value = auto === null ? '' : String(auto);
    setText(el.makeupPayHint, '已按' + payModeName(p.payMode) + '自动算好，可以直接改。');
  }

  function parseMakeupHours() {
    var raw = String(el.makeupHours.value || '').trim();
    if (raw === '') return null;
    var h = Number(raw);
    if (!isFinite(h)) return null;
    return h;
  }

  function openMakeup(editDateKey) {
    var today = new Date();
    var editing = null;
    if (editDateKey) {
      history = loadHistory();
      var existing = history[editDateKey];
      if (existing && existing.manual) editing = existing;
    }
    makeupEditingKey = editing ? editing.date : null;
    makeupPayTouched = false;
    if (editing) {
      makeupCursor = startOfMonth(C.parseDateKey(editing.date) || today);
      makeupSelectedKey = editing.date;
    } else {
      makeupCursor = startOfMonth(today);
      makeupSelectedKey = C.dateKey(today);
    }
    el.makeupError.hidden = true;
    var p = C.plan(config);
    var defaultHours = Math.round((p.paidMinutes / 60) * 2) / 2;
    el.makeupHours.value = String(editing ? makeupHoursOf(editing, p) : defaultHours);
    if (editing) {
      var savedPay = Number(editing.pay);
      if (isFinite(savedPay) && savedPay >= 0) {
        el.makeupPay.value = String(Math.round(savedPay * 100) / 100);
        makeupPayTouched = true;
      } else {
        el.makeupPay.value = '';
      }
    } else {
      el.makeupPay.value = '';
    }
    updateMakeupTitle();
    renderMakeupCalendar();
    refreshMakeupPay();
    el.makeupModal.hidden = false;
  }

  function closeMakeup() {
    el.makeupModal.hidden = true;
    makeupEditingKey = null;
    makeupPayTouched = false;
  }

  function renderMakeupCalendar() {
    var today = new Date();
    var todayKey = C.dateKey(today);
    var year = makeupCursor.getFullYear();
    var month = makeupCursor.getMonth();
    var first = new Date(year, month, 1);
    var startDay = first.getDay();
    var days = new Date(year, month + 1, 0).getDate();

    setText(el.makeupMonthLabel, year + '年' + (month + 1) + '月');
    var nextMonth = new Date(year, month + 1, 1);
    el.makeupNext.disabled = C.monthKey(nextMonth) > C.monthKey(today);

    el.makeupCalendar.innerHTML = '';
    for (var blank = 0; blank < startDay; blank++) {
      el.makeupCalendar.appendChild(document.createElement('span')).className = 'cal-day is-empty';
    }
    for (var day = 1; day <= days; day++) {
      (function (dayNumber) {
        var key = C.dateKey(new Date(year, month, dayNumber));
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'cal-day';
        button.textContent = String(dayNumber);
        if (key === todayKey) button.classList.add('is-today');
        if (key === makeupSelectedKey) button.classList.add('is-selected');
        if (key > todayKey) button.disabled = true;
        button.addEventListener('click', function () {
          if (makeupEditingKey && key !== makeupEditingKey) {
            makeupEditingKey = null;
            makeupPayTouched = false;
            updateMakeupTitle();
            refreshMakeupPay();
          }
          makeupSelectedKey = key;
          el.makeupError.hidden = true;
          renderMakeupCalendar();
        });
        el.makeupCalendar.appendChild(button);
      })(day);
    }
    var cells = startDay + days;
    var filler = (7 - (cells % 7)) % 7;
    for (var extra = 0; extra < filler; extra++) {
      el.makeupCalendar.appendChild(document.createElement('span')).className = 'cal-day is-empty';
    }

    var selected = C.parseDateKey(makeupSelectedKey);
    var label = '';
    if (selected) {
      label = (selected.getMonth() + 1) + '月' + selected.getDate() + '日 · ' + DAY_NAMES[selected.getDay()];
      if (makeupSelectedKey === todayKey) label = '今天 · ' + label;
    }
    setText(el.makeupSelectedLabel, label || '今天');
  }

  function shiftMakeupMonth(delta) {
    var next = new Date(makeupCursor.getFullYear(), makeupCursor.getMonth() + delta, 1);
    if (C.monthKey(next) > C.monthKey(new Date())) return;
    makeupCursor = next;
    renderMakeupCalendar();
  }

  function makeupError(text) {
    el.makeupError.hidden = false;
    setText(el.makeupError, text);
  }

  function confirmMakeup() {
    var dateKey = makeupSelectedKey;
    var parsed = C.parseDateKey(dateKey);
    if (!parsed) {
      makeupError('选一个日期吧～');
      return;
    }
    var todayKey = C.dateKey(new Date());
    if (dateKey > todayKey) {
      makeupError('不能补未来日期的卡哦');
      return;
    }
    var hours = parseMakeupHours();
    if (hours === null) {
      makeupError('上班时长填一个数字哦');
      return;
    }
    if (hours < 0 || hours > 24) {
      makeupError('上班时长要在 0–24 小时之间');
      return;
    }
    hours = Math.round(hours * 2) / 2;
    var payRaw = String(el.makeupPay.value || '').trim();
    var pay;
    if (payRaw === '') {
      pay = C.makeupPay(config, hours);
      if (pay === null) {
        makeupError('计件没有固定折算，手动填一下当天收入吧');
        return;
      }
    } else {
      pay = Number(payRaw.replace(/,/g, ''));
      if (!isFinite(pay) || pay < 0) {
        makeupError('收入填一个大于等于 0 的数字哦');
        return;
      }
      pay = Math.round(pay * 100) / 100;
    }
    history = loadHistory();
    var existing = history[dateKey];
    if (existing && existing.date !== makeupEditingKey) {
      var tip = existing.manual
        ? dateKey + ' 已经有一条补卡记录了，要用新的覆盖吗？'
        : dateKey + ' 已经有打卡记录了，补卡会覆盖它，确定吗？';
      askConfirm(tip, function () {
        saveMakeup(dateKey, parsed, hours, pay);
      }, '覆盖');
      return;
    }
    saveMakeup(dateKey, parsed, hours, pay);
  }

  function saveMakeup(dateKey, parsed, hours, pay) {
    history = loadHistory();
    var createdAt = (history[dateKey] && history[dateKey].createdAt) || Date.now();
    history[dateKey] = {
      date: dateKey,
      clockInAt: null,
      clockOutAt: null,
      actualClockInAt: null,
      manual: true,
      hours: hours,
      pay: pay,
      createdAt: createdAt
    };
    saveHistory();
    var wasEditing = !!makeupEditingKey;
    closeMakeup();
    statsCursor = startOfMonth(parsed);
    refreshStats();
    showToast(wasEditing
      ? '补卡已更新：' + dateKey + ' 上班 ' + trimHours(hours) + ' 小时 ✨'
      : '补卡成功：' + dateKey + ' 上班 ' + trimHours(hours) + ' 小时 ✨');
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

  function showSoundOptions() {
    var mode = getRadio('soundMode', 'default');
    $('soundOptions').hidden = !$('setSound').checked;
    $('soundFileOptions').hidden = mode !== 'file';
    $('soundMelodyField').hidden = mode !== 'melody';
    $('soundFileName').textContent = importingSound ? '正在读取音频…' :
      (draftSoundName ? '已选 ' + draftSoundName + ' · ' : '') + '使用开头最多 5 秒，支持 24 MB 以内的音频。';
  }

  async function importSoundFile() {
    var input = $('soundFileInput');
    var file = input.files[0];
    if (!file) return;
    var request = ++soundImport;
    input.value = '';
    importingSound = true;
    showSoundOptions();
    try {
      var clip = await window.WorkChime.importFile(file);
      if (request !== soundImport) return;
      draftSoundClip = clip;
      draftSoundName = file.name;
      markSettingsDirty();
    } catch (error) {
      if (request === soundImport) showToast(error.message.indexOf('24 MB') >= 0 ?
        error.message : '无法读取这段音频，请换一个 MP3、M4A 或 WAV 文件');
    } finally {
      if (request === soundImport) {
        importingSound = false;
        showSoundOptions();
      }
    }
  }

  function soundData(cfg, fromForm) {
    if (cfg.soundMode === 'file') {
      if (fromForm && importingSound) throw new Error('音频还在读取，请稍候');
      if (!cfg.soundClip) throw new Error('请先选择一段手机音频');
      return cfg.soundClip;
    }
    return window.WorkChime.melody(cfg.soundMode === 'melody' ? cfg.soundNotes : '135');
  }

  function syncWorkSound(cfg) {
    var bridge = nativeReminderBridge();
    if (!bridge || !bridge.setWorkSound) return true;
    try { return bridge.setWorkSound(cfg.sound, cfg.sound ? soundData(cfg) : ''); }
    catch (error) { return false; }
  }

  function audition(clip) {
    if (chimePlayer) chimePlayer.pause();
    chimePlayer = new Audio('data:audio/wav;base64,' + clip);
    chimePlayer.play().catch(function (error) {
      if (error.name !== 'AbortError') showToast('当前无法播放声音');
    });
  }

  function playChime() {
    var bridge = nativeReminderBridge();
    var native = !!(bridge && bridge.playWorkSound);
    var route = reminderDecision({action: 'chime', sound: !!config.sound, hidden: !!document.hidden, native: native});
    if (['silent', 'native', 'audio'].indexOf(route) < 0) {
      route = !config.sound || document.hidden ? 'silent' : native ? 'native' : 'audio';
    }
    if (route === 'native') bridge.playWorkSound();
    if (route === 'audio') audition(soundData(config));
  }


  /* ---------------- 薪资页（保留 v2.1.2 的薪资页） ---------------- */

  function updatePayPage() {
    if (!el.payView || el.payView.hidden) return;
    var state = currentState || C.state(config, today, new Date());
    var p = state.plan;
    var isPiece = p.payMode === 'piece';
    setText(el.payEarned, C.fmtMoney(state.earned));
    if (isPiece) {
      setText(el.payPerSecond, '每件 +¥' + C.fmtMoney(p.pieceRate));
      setText(el.payPerMinute, (state.pieces || 0) + ' 件');
      setText(el.payPerHour, '¥' + C.fmtMoney(p.pieceRate) + ' / 件');
      setText(el.payDayRate, '计件 ¥' + C.fmtMoney(p.pieceRate) + ' / 件 · 今日 ' + (state.pieces || 0) + ' 件');
    } else {
      setText(el.payPerSecond, '每秒 +¥' + C.fmtRate(p.perSecond));
      setText(el.payPerMinute, '¥' + C.fmtMoney(p.perMinute));
      setText(el.payPerHour, '¥' + C.fmtMoney(p.perHour));
      setText(el.payDayRate, '按天 ¥' + C.fmtMoney(p.dailyPay) + ' / 天 · 计薪 ' +
        (Math.round(p.paidMinutes / 6) / 10) + ' 小时');
    }
    setText(el.payClockIn, state.clockInAt ? fmtTimeOfDay(state.clockInAt) : (isPiece ? C.fmtHM(p.flexStart) : '--:--'));
    setText(el.payOffAt, state.offAt ? fmtTimeOfDay(state.offAt) : '--:--');
    setText(el.payStatus,
      state.mode === 'working' ? (isPiece ? '正在上班，件数涨，钱就涨 💰' : '正在上班，钱每秒都在涨 💰') :
      state.mode === 'lunch' ? '午休中，计薪暂停一下 🍱' :
      state.mode === 'done' ? '今天收工啦，一共赚了这么多 🎉' :
      state.mode === 'late' ? '弹性打卡已结束，补打卡按最晚时间起算' :
      '还没打卡，钱还没开始跑哦');
    var dayStart = 360, dayEnd = 1320, span = dayEnd - dayStart;
    var pct = function (min) { return Math.max(0, Math.min(100, (min - dayStart) / span * 100)); };
    if (el.tlWorkSeg) { el.tlWorkSeg.style.left = pct(p.flexStart) + '%'; el.tlWorkSeg.style.width = (pct(p.offStart) - pct(p.flexStart)) + '%'; }
    if (el.tlLunchSeg) { el.tlLunchSeg.style.left = pct(p.lunchStart) + '%'; el.tlLunchSeg.style.width = (pct(p.lunchEnd) - pct(p.lunchStart)) + '%'; }
    if (el.tlFlexSeg) { el.tlFlexSeg.style.left = pct(p.flexStart) + '%'; el.tlFlexSeg.style.width = (pct(p.flexEnd) - pct(p.flexStart)) + '%'; }
    if (el.tlNowMarker) {
      var now = new Date();
      var nowMin = now.getHours() * 60 + now.getMinutes();
      el.tlNowMarker.style.display = (nowMin >= dayStart && nowMin <= dayEnd) ? 'block' : 'none';
      el.tlNowMarker.style.left = pct(nowMin) + '%';
    }
    setText(el.tlHint, '上班 ' + C.fmtHM(p.flexStart) + ' – 下班 ' + C.fmtHM(p.offStart) +
      ' · 午休 ' + C.fmtHM(p.lunchStart) + '–' + C.fmtHM(p.lunchEnd));
    if (el.payEditBtn) setText(el.payEditBtn, isPiece ? '🧮 调整今日件数' : '✏️ 修改今天上班时间');
    if (el.payMakeupBtn) el.payMakeupBtn.hidden = isPiece;
  }

  /* ---------------- 计件：直接交件数 ---------------- */

  function submitPieces() {
    var input = el.pieceCount;
    if (!input) return;
    var n = Math.max(0, Math.floor(Number(input.value) || 0));
    today.pieces = n;
    saveToday();
    syncTodayHistory();
    update(true);
    showToast('今日件数已提交：' + n + ' 件 ✅');
  }

  function changePieces(delta) {
    var n = Math.max(0, (today.pieces || 0) + delta);
    today.pieces = n;
    saveToday();
    syncTodayHistory();
    update(true);
  }

  /* ---------------- 设置：预设 + 未保存黄点 ---------------- */

  function applyPreset(chip) {
    var parts = (chip.dataset.preset || '').split('|');
    if (parts.length !== 4) return;
    $('setFlexStart').value = parts[0];
    $('setFlexEnd').value = parts[1];
    $('setOffStart').value = parts[2];
    $('setOffEnd').value = parts[3];
    updateSettingsHints();
    markSettingsDirty();
  }

  function markSettingsDirty() {
    if (el.saveSettings) el.saveSettings.classList.add('is-dirty');
  }

  function markSettingsClean() {
    if (el.saveSettings) el.saveSettings.classList.remove('is-dirty');
  }

  /* ---------------- 事件 ---------------- */

  function bindUi() {
    $('setSound').addEventListener('change', showSoundOptions);
    $('soundModeGroup').addEventListener('change', showSoundOptions);
    $('pickSoundFile').addEventListener('click', function () { $('soundFileInput').click(); });
    $('soundFileInput').addEventListener('change', importSoundFile);
    $('previewSound').addEventListener('click', function () {
      try { audition(soundData(readRawSettings(), true)); }
      catch (error) { showToast(error.message); }
    });
    var punchPopup = $('punchReminder');
    $('dismissPunchReminder').addEventListener('click', function () { punchPopup.close(); });
    $('goPunch').addEventListener('click', function () {
      var kind = punchPopup.dataset.kind;
      punchPopup.close();
      update(true);
      if (!currentPunchReminder(kind, Number(punchPopup.dataset.startAt), Number(punchPopup.dataset.endAt))) {
        showToast('这条打卡提醒已结束');
        return;
      }
      if (kind === 'clockin') handleClockIn();
      else handleClockOut();
    });
    bindPet();
    el.clockInBtn.addEventListener('click', handleClockIn);
    el.clockOutBtn.addEventListener('click', handleClockOut);
    if (el.settingsClose) el.settingsClose.addEventListener('click', closeSettings);
    if (el.statsClose) el.statsClose.addEventListener('click', closeStats);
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
    el.makeupHours.addEventListener('input', function () { refreshMakeupPay(); });
    el.makeupHours.addEventListener('change', function () {
      var h = parseMakeupHours();
      if (h !== null && h >= 0 && h <= 24) el.makeupHours.value = String(Math.round(h * 2) / 2);
      refreshMakeupPay();
    });
    el.makeupPay.addEventListener('input', function () { makeupPayTouched = true; });
    el.makeupPrev.addEventListener('click', function () { shiftMakeupMonth(-1); });
    el.makeupNext.addEventListener('click', function () { shiftMakeupMonth(1); });
    el.addExtraBtn.addEventListener('click', openExtraModal);
    el.extraCancel.addEventListener('click', closeExtraModal);
    el.extraOk.addEventListener('click', confirmExtra);

    el.memoBtn.addEventListener('click', openReminderModal);
    el.reminderClose.addEventListener('click', closeReminderModal);
    el.reminderCancel.addEventListener('click', closeReminderModal);
    el.reminderForm.addEventListener('submit', addReminder);
    el.notifyPermissionBtn.addEventListener('click', requestNotificationPermission);
    el.exactPermissionBtn.addEventListener('click', requestExactAlarmPermission);
    el.testNotificationBtn.addEventListener('click', testSystemNotification);
    document.querySelectorAll('.quick-row button').forEach(function (button) {
      button.addEventListener('click', function () { quickReminder(button.dataset.minutes); });
    });

    el.tabHome.addEventListener('click', function () {
      if (Date.now() < dockClickBlockedUntil) return;
      showView('home');
    });
    el.tabPay.addEventListener('click', function () {
      if (Date.now() < dockClickBlockedUntil) return;
      showView('pay');
    });
    el.tabStats.addEventListener('click', function () {
      if (Date.now() < dockClickBlockedUntil) return;
      showView('stats');
    });
    el.tabSettings.addEventListener('click', function () {
      if (Date.now() < dockClickBlockedUntil) return;
      showView('settings');
    });

    el.payModeGroup.addEventListener('change', function () {
      applyPayModeUI();
      updateSettingsHints();
      markSettingsDirty();
    });
    if (el.payEditBtn) el.payEditBtn.addEventListener('click', function () {
      if (config.payMode === 'piece') {
        showView('home');
        setTimeout(function () {
          var input = el.pieceCount;
          if (input) { input.focus(); input.select(); }
        }, 350);
        return;
      }
      openEarlyModal();
    });
    if (el.payMakeupBtn) el.payMakeupBtn.addEventListener('click', function () { openMakeup(); });
    if (el.pieceMinus) el.pieceMinus.addEventListener('click', function () { changePieces(-1); });
    if (el.piecePlus) el.piecePlus.addEventListener('click', function () { changePieces(1); });
    if (el.pieceSubmitBtn) el.pieceSubmitBtn.addEventListener('click', submitPieces);
    if (el.pieceCount) el.pieceCount.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') submitPieces();
    });
    if (el.presetGroup) el.presetGroup.addEventListener('click', function (e) {
      var chip = e.target.closest ? e.target.closest('.preset-chip') : null;
      if (chip) applyPreset(chip);
    });
    $('materialGroup').addEventListener('change', applyTheme);
    el.pickWallpaper.addEventListener('click', function () { el.wallpaperInput.click(); });
    el.wallpaperInput.addEventListener('change', function () {
      handleWallpaperFile(el.wallpaperInput.files && el.wallpaperInput.files[0]);
      el.wallpaperInput.value = '';
    });
    el.clearWallpaper.addEventListener('click', function () {
      config.wallpaper = '';
      saveConfig();
      applyWallpaper();
      showToast('已恢复预设壁纸');
    });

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
    el.settingsPanel.addEventListener('input', markSettingsDirty);
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        if (!el.timePickerModal.hidden) closeTimePicker();
        else if (!el.confirmBox.hidden) closeConfirm();
        else if (!el.makeupModal.hidden) closeMakeup();
        else if (!el.earlyModal.hidden) closeEarlyModal();
        else if (!el.extraModal.hidden) closeExtraModal();
        else if (!el.reminderModal.hidden) closeReminderModal();
        else if (statsOpen) closeStats();
        else if (settingsOpen) closeSettings();
      }
    });
    bindCustomTimeInputs();
    bindSwipeNavigation();
  }

  /** Android 返回键：先关弹窗，再回首页 */
  window.androidBack = function () {
    if ($('punchReminder').open) { $('punchReminder').close(); return true; }
    if (!el.timePickerModal.hidden) { closeTimePicker(); return true; }
    if (!el.confirmBox.hidden) { closeConfirm(); return true; }
    if (!el.reminderModal.hidden) { closeReminderModal(); return true; }
    if (!el.makeupModal.hidden) { closeMakeup(); return true; }
    if (!el.earlyModal.hidden) { closeEarlyModal(); return true; }
    if (!el.extraModal.hidden) { closeExtraModal(); return true; }
    if (settingsOpen || statsOpen || payOpen) { showView('home'); return true; }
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
