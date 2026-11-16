'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('widgetAPI', {
  init: () => ipcRenderer.invoke('widget:init'),
  saveConfig: (config) => ipcRenderer.invoke('config:save', config),
  setOpacity: (value) => ipcRenderer.invoke('config:set-opacity', value),
  saveToday: (today) => ipcRenderer.invoke('today:save', today),
  resetToday: () => ipcRenderer.invoke('today:reset'),

  getMonth: (month) => ipcRenderer.invoke('history:get-month', month),
  upsertHistory: (record) => ipcRenderer.invoke('history:upsert', record),
  addManualDay: (date) => ipcRenderer.invoke('history:add-manual', date),
  removeHistory: (date) => ipcRenderer.invoke('history:remove', date),

  setPin: (pinned) => ipcRenderer.invoke('window:pin', pinned),
  hide: () => ipcRenderer.invoke('window:hide'),
  quit: () => ipcRenderer.invoke('window:quit'),
  getBounds: () => ipcRenderer.invoke('window:get-bounds'),
  setBounds: (bounds) => ipcRenderer.invoke('window:set-bounds', bounds),

  onOpenSettings: (callback) => {
    ipcRenderer.on('ui:open-settings', () => callback());
  },
  onOpenStats: (callback) => {
    ipcRenderer.on('ui:open-stats', () => callback());
  },
  onConfigChanged: (callback) => {
    ipcRenderer.on('ui:config-changed', (event, config) => callback(config));
  }
});
