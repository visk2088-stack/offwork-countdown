'use strict';

const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, screen } = require('electron');
const path = require('path');
const fs = require('fs');

const ROOT = __dirname;

// 固定应用名，保证打包版 / 开发版使用同一个数据目录
app.setName('offwork-widget');

if (process.platform === 'linux') {
  app.commandLine.appendSwitch('enable-transparent-visuals');
}

// 打包后 data 放到用户目录，避免安装在只读位置时写不进去
const DATA_ROOT = app.isPackaged ? app.getPath('userData') : ROOT;
const DATA_DIR = path.join(DATA_ROOT, 'data');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');
const TODAY_FILE = path.join(DATA_DIR, 'today.json');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');
const WINDOW_FILE = path.join(DATA_DIR, 'window.json');
const ICON_PNG = path.join(ROOT, 'assets', 'icon.png');
const ICON_ICO = path.join(ROOT, 'assets', 'icon.ico');

const { DEFAULTS, normalize, dateKey, monthKey, parseDateKey } = require('./js/calc.js');

const DEFAULT_WIDTH = 360;
const DEFAULT_HEIGHT = 590;
const MIN_WIDTH = 260;
const MIN_HEIGHT = 400;
const MAX_WIDTH = 1200;
const MAX_HEIGHT = 1200;

let win = null;
let tray = null;
let trayAvailable = false;
let config = normalize(DEFAULTS);
let forceQuit = false;
let saveBoundsTimer = null;

/* ---------------- 文件读写 ---------------- */

function ensureDataDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJSON(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    return fallback;
  }
}

function writeJSON(file, value) {
  ensureDataDir();
  const tmp = file + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, file);
}

function loadConfig() {
  ensureDataDir();
  if (!fs.existsSync(CONFIG_FILE)) writeJSON(CONFIG_FILE, normalize(DEFAULTS));
  config = normalize(readJSON(CONFIG_FILE, DEFAULTS));
  writeJSON(CONFIG_FILE, config);
  return config;
}

/** 开机自启动的目标：便携版要指向外面那个单文件 exe，而不是临时解压目录 */
function autoStartTarget() {
  return process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
}

function applyAutoStart(enabled) {
  if (!app.isPackaged) return;
  try {
    if (process.platform === 'win32') {
      app.setLoginItemSettings({
        openAtLogin: Boolean(enabled),
        name: 'offwork-widget',
        path: autoStartTarget(),
        args: []
      });
      return;
    }

    if (process.platform === 'linux') {
      const autostartDir = path.join(app.getPath('home'), '.config', 'autostart');
      const desktopFile = path.join(autostartDir, 'offwork-widget.desktop');
      if (enabled) {
        fs.mkdirSync(autostartDir, { recursive: true });
        const execPath = autoStartTarget().replace(/"/g, '\\"');
        const content = [
          '[Desktop Entry]',
          'Type=Application',
          'Name=下班倒计时',
          'Comment=可爱风下班倒计时桌面小组件',
          'Exec="' + execPath + '"',
          'Terminal=false',
          'X-GNOME-Autostart-enabled=true',
          'Categories=Utility;',
          ''
        ].join('\n');
        fs.writeFileSync(desktopFile, content, 'utf8');
      } else if (fs.existsSync(desktopFile)) {
        fs.unlinkSync(desktopFile);
      }
    }
  } catch (err) {
    console.error('设置开机自启动失败：', err && err.message);
  }
}

function loadToday() {
  const raw = readJSON(TODAY_FILE, null);
  if (!raw || typeof raw !== 'object') return null;
  return raw;
}

function loadHistory() {
  const raw = readJSON(HISTORY_FILE, {});
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
}

function saveHistory(history) {
  writeJSON(HISTORY_FILE, history);
}

/* ---------------- 窗口位置 / 尺寸 ---------------- */

function clampSize(width, height) {
  return {
    width: Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, Math.round(width))),
    height: Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, Math.round(height)))
  };
}

function defaultWindowState() {
  const area = screen.getPrimaryDisplay().workArea;
  const size = clampSize(DEFAULT_WIDTH, DEFAULT_HEIGHT);
  return {
    x: Math.round(area.x + area.width - size.width - 28),
    y: Math.round(area.y + area.height - size.height - 20),
    width: size.width,
    height: size.height
  };
}

function loadWindowState() {
  const saved = readJSON(WINDOW_FILE, null);
  const fallback = defaultWindowState();
  if (!saved) return fallback;
  const width = isFinite(saved.width) ? clampSize(saved.width, saved.height || DEFAULT_HEIGHT).width : fallback.width;
  const height = isFinite(saved.height) ? clampSize(saved.width || DEFAULT_WIDTH, saved.height).height : fallback.height;
  const x = isFinite(saved.x) ? Math.round(saved.x) : fallback.x;
  const y = isFinite(saved.y) ? Math.round(saved.y) : fallback.y;
  const visible = screen.getAllDisplays().some((display) => {
    const area = display.workArea;
    return (
      x + 80 > area.x &&
      x < area.x + area.width - 40 &&
      y + 40 > area.y &&
      y < area.y + area.height - 40
    );
  });
  if (!visible) return { x: fallback.x, y: fallback.y, width, height };
  return { x, y, width, height };
}

function scheduleSaveBounds() {
  clearTimeout(saveBoundsTimer);
  saveBoundsTimer = setTimeout(() => {
    if (!win || win.isDestroyed()) return;
    const bounds = win.getBounds();
    writeJSON(WINDOW_FILE, bounds);
  }, 350);
}

/* ---------------- 窗口 ---------------- */

function createWindow() {
  const bounds = loadWindowState();
  const startHidden = process.argv.includes('--hidden');
  let width = bounds.width;
  let height = bounds.height;
  const sizeArg = process.argv.find((arg) => arg.startsWith('--size='));
  if (sizeArg) {
    const m = /^(\d+)x(\d+)$/.exec(sizeArg.slice('--size='.length));
    if (m) {
      width = clampSize(Number(m[1]), Number(m[2])).width;
      height = clampSize(Number(m[1]), Number(m[2])).height;
    }
  }

  win = new BrowserWindow({
    width,
    height,
    x: bounds.x,
    y: bounds.y,
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT,
    maxWidth: MAX_WIDTH,
    maxHeight: MAX_HEIGHT,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    resizable: true,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: Boolean(config.topmost),
    hasShadow: false,
    show: false,
    icon: process.platform === 'win32' ? ICON_ICO : ICON_PNG,
    title: '下班倒计时',
    webPreferences: {
      preload: path.join(ROOT, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false
    }
  });

  win.setMenuBarVisibility(false);
  win.setResizable(true);
  win.loadFile(path.join(ROOT, 'index.html'));

  win.once('ready-to-show', () => {
    if (startHidden) return;
    win.show();
    if (process.argv.includes('--dev')) {
      win.webContents.openDevTools({ mode: 'detach' });
    }
    maybeTakeScreenshot();
  });

  win.on('moved', scheduleSaveBounds);
  win.on('resized', scheduleSaveBounds);

  win.on('close', (event) => {
    if (forceQuit) return;
    event.preventDefault();
    win.hide();
  });

  win.on('closed', () => {
    win = null;
  });

  win.on('show', rebuildTrayMenu);
  win.on('hide', rebuildTrayMenu);
}

function showWindow() {
  if (!win || win.isDestroyed()) {
    createWindow();
    return;
  }
  win.show();
  win.focus();
}

function toggleWindow() {
  if (!win || win.isDestroyed()) return;
  if (win.isVisible()) win.hide();
  else showWindow();
  rebuildTrayMenu();
}

/* ---------------- 托盘 ---------------- */

function rebuildTrayMenu() {
  if (!tray) return;
  const menu = Menu.buildFromTemplate([
    {
      label: win && win.isVisible() ? '隐藏小组件' : '显示小组件',
      click: toggleWindow
    },
    {
      label: '置顶显示',
      type: 'checkbox',
      checked: Boolean(config.topmost),
      click: (item) => {
        config = normalize({ ...config, topmost: item.checked });
        writeJSON(CONFIG_FILE, config);
        if (win && !win.isDestroyed()) win.setAlwaysOnTop(item.checked);
        if (win) win.webContents.send('ui:config-changed', config);
        rebuildTrayMenu();
      }
    },
    { label: '打开设置', click: () => { showWindow(); if (win) win.webContents.send('ui:open-settings'); } },
    { label: '打开月统计', click: () => { showWindow(); if (win) win.webContents.send('ui:open-stats'); } },
    { type: 'separator' },
    {
      label: '退出下班倒计时',
      click: () => {
        forceQuit = true;
        app.quit();
      }
    }
  ]);
  tray.setContextMenu(menu);
}

function createTray() {
  try {
    let image = nativeImage.createFromPath(ICON_PNG);
    if (image.isEmpty()) image = nativeImage.createFromPath(ICON_ICO);
    image = image.resize({ width: 32, height: 32 });
    tray = new Tray(image);
    tray.setToolTip('下班倒计时 · 点我显示/隐藏');
    tray.on('click', toggleWindow);
    rebuildTrayMenu();
    trayAvailable = true;
  } catch (err) {
    trayAvailable = false;
    tray = null;
    console.error('托盘不可用，将窗口保留在任务栏：', err && err.message);
  }
  if (win && !win.isDestroyed()) win.setSkipTaskbar(trayAvailable);
}

/* ---------------- 月统计记录 ---------------- */

function sanitizeAutoRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const date = typeof raw.date === 'string' ? raw.date.trim() : '';
  if (!parseDateKey(date)) return null;
  const pick = (value) => (isFinite(Number(value)) && Number(value) > 0 ? Number(value) : null);
  return {
    date,
    clockInAt: pick(raw.clockInAt),
    clockOutAt: pick(raw.clockOutAt),
    actualClockInAt: pick(raw.actualClockInAt),
    manual: false,
    updatedAt: Date.now()
  };
}

function registerIpc() {
  ipcMain.handle('widget:init', () => ({
    config,
    today: loadToday(),
    now: Date.now(),
    version: app.getVersion(),
    bounds: win && !win.isDestroyed() ? win.getBounds() : null
  }));

  ipcMain.handle('config:save', (event, raw) => {
    config = normalize(raw);
    writeJSON(CONFIG_FILE, config);
    if (win && !win.isDestroyed()) win.setAlwaysOnTop(Boolean(config.topmost));
    applyAutoStart(config.autoStart);
    rebuildTrayMenu();
    return { config };
  });

  ipcMain.handle('config:set-opacity', (event, value) => {
    config = normalize({ ...config, opacity: Number(value) / 100 });
    writeJSON(CONFIG_FILE, config);
    return { config };
  });

  ipcMain.handle('today:save', (event, raw) => {
    const safe = {
      date: raw && typeof raw === 'object' ? String(raw.date || '') : '',
      clockInAt: raw && isFinite(Number(raw.clockInAt)) && Number(raw.clockInAt) > 0 ? Number(raw.clockInAt) : null,
      clockOutAt: raw && isFinite(Number(raw.clockOutAt)) && Number(raw.clockOutAt) > 0 ? Number(raw.clockOutAt) : null,
      actualClockInAt: raw && isFinite(Number(raw.actualClockInAt)) && Number(raw.actualClockInAt) > 0
        ? Number(raw.actualClockInAt)
        : null
    };
    writeJSON(TODAY_FILE, safe);
    return safe;
  });

  ipcMain.handle('today:reset', () => {
    writeJSON(TODAY_FILE, { date: null });
    return true;
  });

  ipcMain.handle('history:get-month', (event, month) => {
    const key = typeof month === 'string' && /^\d{4}-\d{2}$/.test(month) ? month : monthKey(new Date());
    const history = loadHistory();
    const records = Object.keys(history)
      .filter((date) => date.startsWith(key + '-'))
      .sort()
      .map((date) => history[date]);
    return { month: key, records };
  });

  ipcMain.handle('history:upsert', (event, raw) => {
    const record = sanitizeAutoRecord(raw);
    if (!record) return { ok: false, error: '记录格式不对' };
    const history = loadHistory();
    const existing = history[record.date];
    if (existing && existing.manual) return { ok: false, error: '这天是补卡记录' };
    history[record.date] = {
      ...existing,
      ...record,
      manual: false
    };
    saveHistory(history);
    return { ok: true, record: history[record.date] };
  });

  ipcMain.handle('history:add-manual', (event, date) => {
    const key = String(date || '').trim();
    const parsed = parseDateKey(key);
    if (!parsed) return { ok: false, error: '日期格式不对' };
    const today = new Date();
    const todayKey = dateKey(today);
    if (key > todayKey) return { ok: false, error: '不能补未来日期的卡哦' };
    const history = loadHistory();
    if (history[key]) return { ok: false, error: '这天已经有记录啦' };
    history[key] = {
      date: key,
      clockInAt: null,
      clockOutAt: null,
      actualClockInAt: null,
      manual: true,
      createdAt: Date.now()
    };
    saveHistory(history);
    return { ok: true, record: history[key] };
  });

  ipcMain.handle('history:remove', (event, date) => {
    const key = String(date || '').trim();
    if (!parseDateKey(key)) return { ok: false, error: '日期格式不对' };
    const history = loadHistory();
    if (!history[key]) return { ok: false, error: '没有找到这天的记录' };
    delete history[key];
    saveHistory(history);
    return { ok: true };
  });

  ipcMain.handle('window:pin', (event, pinned) => {
    config = normalize({ ...config, topmost: Boolean(pinned) });
    writeJSON(CONFIG_FILE, config);
    if (win && !win.isDestroyed()) win.setAlwaysOnTop(Boolean(config.topmost));
    rebuildTrayMenu();
    return { config };
  });

  ipcMain.handle('window:hide', () => {
    if (!win || win.isDestroyed()) return false;
    // 没有托盘（Linux 某些桌面环境）时最小化，避免窗口找不回来
    if (!trayAvailable) win.minimize();
    else win.hide();
    rebuildTrayMenu();
    return true;
  });

  ipcMain.handle('window:quit', () => {
    forceQuit = true;
    app.quit();
  });

  ipcMain.handle('window:get-bounds', () => (win && !win.isDestroyed() ? win.getBounds() : null));

  ipcMain.handle('window:set-bounds', (event, raw) => {
    if (!win || win.isDestroyed() || !raw) return null;
    const size = clampSize(Number(raw.width) || win.getBounds().width, Number(raw.height) || win.getBounds().height);
    const bounds = {
      x: Math.round(Number(raw.x) || 0),
      y: Math.round(Number(raw.y) || 0),
      width: size.width,
      height: size.height
    };
    win.setBounds(bounds);
    return win.getBounds();
  });
}

/* ---------------- 截图调试 ---------------- */

function maybeTakeScreenshot() {
  const shotArg = process.argv.find((arg) => arg.startsWith('--shot='));
  if (!shotArg) return;
  const out = shotArg.slice('--shot='.length);
  const mockArg = process.argv.find((arg) => arg.startsWith('--mock='));
  const mock = mockArg ? mockArg.slice('--mock='.length) : 'working';

  setTimeout(async () => {
    try {
      if (mock && mock !== 'default') {
        await win.webContents.executeJavaScript(
          `window.__preview && window.__preview(${JSON.stringify(mock)})`
        );
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
      const image = await win.webContents.capturePage();
      fs.writeFileSync(out, image.toPNG());
      console.log('screenshot saved:', out);
    } catch (err) {
      console.error('screenshot failed:', err);
    }
    forceQuit = true;
    app.quit();
  }, 1600);
}

/* ---------------- 启动 ---------------- */

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', showWindow);

  app.whenReady().then(async () => {
    if (process.platform === 'win32') app.setAppUserModelId('com.cute.offwork.widget');
    Menu.setApplicationMenu(null);
    loadConfig();
    registerIpc();
    applyAutoStart(config.autoStart);
    // Linux 下透明窗口需要合成器配合，稍等一下再创建更稳
    if (process.platform === 'linux') {
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
    createWindow();
    createTray();
    console.log('数据目录:', DATA_DIR);
    app.on('activate', showWindow);
  });

  app.on('window-all-closed', () => {
    // 托盘里继续待命
  });

  app.on('before-quit', () => {
    forceQuit = true;
  });
}
