const {app, BrowserWindow, shell, Menu} = require('electron');
const path = require('path');

const APP_URL =
  process.env.CISTEKS_APP_URL ||
  'https://ais-pre-2usoybhwqg3fbmqkbm7gwc-952930149797.us-east1.run.app';

const AUTH_HOSTS = [
  'accounts.google.com',
  'accounts.youtube.com',
  'apis.google.com',
  'ais-pre-2usoybhwqg3fbmqkbm7gwc-952930149797.us-east1.run.app',
  'gen-lang-client-0750406726.firebaseapp.com',
];

function isInternalOrAuthUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    return AUTH_HOSTS.some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`),
    );
  } catch {
    return false;
  }
}

let mainWindow = null;

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

function createMainWindow() {
  Menu.setApplicationMenu(null);

  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: 'Cisteks Studio Analysis v1.0',
    backgroundColor: '#1b2838',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      partition: 'persist:cisteks',
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({url}) => {
    if (isInternalOrAuthUrl(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 520,
          height: 660,
          parent: mainWindow,
          backgroundColor: '#171a21',
          autoHideMenuBar: true,
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            partition: 'persist:cisteks',
          },
        },
      };
    }

    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url);
    }
    return {action: 'deny'};
  });

  mainWindow.webContents.on(
    'did-fail-load',
    (_event, errorCode, _errorDescription, validatedURL, isMainFrame) => {
      if (isMainFrame && errorCode !== -3 && validatedURL.startsWith('http')) {
        mainWindow.loadFile(path.join(__dirname, 'offline.html'));
      }
    },
  );

  mainWindow.loadURL(APP_URL);
}

app.whenReady().then(() => {
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
