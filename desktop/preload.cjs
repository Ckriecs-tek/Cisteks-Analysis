const {contextBridge} = require('electron');

contextBridge.exposeInMainWorld('cisteksDesktop', {
  version: '1.0.0',
  platform: process.platform,
});
