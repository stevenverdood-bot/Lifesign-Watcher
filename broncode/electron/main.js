const {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  shell,
  Notification,
  Tray,
  Menu,
  nativeImage,
  screen
} = require('electron');
const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');
const nodemailer = require('nodemailer');

let mainWindow = null;
let tray = null;
let savedWindowBounds = null;
app.isQuitting = false;
let uiStrings = {
  windowTitle: 'Lifesign-Watcher — Digitale Nalatenschap & Welzijnswachter',
  trayTooltip: 'Lifesign-Watcher — Welzijnswachter',
  trayOpen: 'Open Lifesign-Watcher',
  trayConfirm: 'Bevestig nu: Alles is OK (Ik leef nog)',
  traySimulate: 'Simuleer Check-in Pop-up',
  trayAbout: 'Over Lifesign-Watcher (v1.0)',
  trayQuit: 'Volledig Afsluiten',
  folderDialogTitle: 'Kies de map waarin uw brief en status lokaal bewaard blijven',
  folderDialogBtn: 'Kies deze map'
};

function getConfigPath() {
  return path.join(app.getPath('userData'), 'lifesign_config.json');
}

function getDefaultVaultFolder() {
  return path.join(app.getPath('documents'), 'LifeSign_Kluis');
}

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function createTrayIcon() {
  // Clean 16x16 heart-pulse / shield PNG data URL for macOS menu bar
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-4.35-9.5-8.5C.5 9 2.5 4.5 6.5 4.5c2.3 0 4 1.3 5.5 3.2 1.5-1.9 3.2-3.2 5.5-3.2 4 0 6 4.5 4 8-2.5 4.15-9.5 8.5-9.5 8.5z"/></svg>`;
  const dataUrl = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
  let img = nativeImage.createFromDataURL(dataUrl);
  if (img.isEmpty()) {
    img = nativeImage.createEmpty();
  } else {
    img = img.resize({ width: 18, height: 18 });
    img.setTemplateImage(true);
  }
  return img;
}

function refreshTrayMenu() {
  if (!tray) return;
  tray.setToolTip(uiStrings.trayTooltip || 'Lifesign-Watcher');
  const contextMenu = Menu.buildFromTemplate([
    {
      label: uiStrings.trayOpen || 'Open Lifesign-Watcher',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    },
    {
      label: uiStrings.trayConfirm || 'Confirm OK',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
          mainWindow.webContents.send('quick-confirm-checkin');
        }
      }
    },
    {
      label: uiStrings.traySimulate || 'Simulate Check-in',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
          mainWindow.webContents.send('trigger-checkin-popup', { simulated: true });
        }
      }
    },
    { type: 'separator' },
    {
      label: uiStrings.trayAbout || 'Over Lifesign-Watcher (v1.0)',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
          mainWindow.webContents.send('open-about-modal');
        }
      }
    },
    {
      label: uiStrings.trayQuit || 'Quit',
      click: () => {
        app.isQuitting = true;
        app.quit();
      }
    }
  ]);
  tray.setContextMenu(contextMenu);
}

function createTray() {
  try {
    tray = new Tray(createTrayIcon());
    refreshTrayMenu();
  } catch (err) {
    console.warn('Tray kon niet aangemaakt worden:', err);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1140,
    height: 840,
    minWidth: 860,
    minHeight: 640,
    title: 'Lifesign-Watcher — Digitale Nalatenschap & Welzijnswachter',
    backgroundColor: '#F4F7F6',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'www', 'index.html'));

  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

app.whenReady().then(() => {
  ensureDir(getDefaultVaultFolder());
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
});

app.on('before-quit', () => {
  app.isQuitting = true;
});

// IPC Handlers
ipcMain.handle('get-default-folder', () => {
  const dir = getDefaultVaultFolder();
  ensureDir(dir);
  return dir;
});

ipcMain.handle('set-ui-language', (_event, strings) => {
  if (strings && typeof strings === 'object') {
    uiStrings = Object.assign({}, uiStrings, strings);
    if (mainWindow && uiStrings.windowTitle) {
      mainWindow.setTitle(uiStrings.windowTitle);
    }
    refreshTrayMenu();
  }
  return { ok: true };
});

ipcMain.handle('pick-folder', async (_event, currentPath) => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: uiStrings.folderDialogTitle || 'Choose folder',
    defaultPath: currentPath && fs.existsSync(currentPath) ? currentPath : getDefaultVaultFolder(),
    buttonLabel: uiStrings.folderDialogBtn || 'Select',
    properties: ['openDirectory', 'createDirectory']
  });
  if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
    return null;
  }
  return result.filePaths[0];
});

ipcMain.handle('open-folder', async (_event, folderPath) => {
  const target = folderPath || getDefaultVaultFolder();
  ensureDir(target);
  const err = await shell.openPath(target);
  return { ok: !err, error: err || null };
});

ipcMain.handle('open-external', async (_event, url) => {
  await shell.openExternal(url);
  return { ok: true };
});

ipcMain.handle('present-checkin-overlay', () => {
  try {
    if (!mainWindow) return { ok: false };
    if (mainWindow.isMinimized()) mainWindow.restore();
    if (!savedWindowBounds && mainWindow.isVisible()) {
      savedWindowBounds = mainWindow.getBounds();
    }
    const primary = screen.getPrimaryDisplay();
    const area = primary.workArea;
    const w = Math.round(area.width * 0.92);
    const h = Math.round(area.height * 0.92);
    const x = Math.round(area.x + (area.width - w) / 2);
    const y = Math.round(area.y + (area.height - h) / 2);

    mainWindow.setBounds({ x, y, width: w, height: h }, true);
    mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    mainWindow.setAlwaysOnTop(true, 'screen-saver');
    mainWindow.show();
    mainWindow.focus();
    app.focus({ steal: true });
    if (app.dock) {
      app.dock.bounce('informational');
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

ipcMain.handle('dismiss-checkin-overlay', () => {
  try {
    if (!mainWindow) return { ok: false };
    mainWindow.setAlwaysOnTop(false);
    mainWindow.setVisibleOnAllWorkspaces(false);
    if (savedWindowBounds) {
      mainWindow.setBounds(savedWindowBounds, true);
      savedWindowBounds = null;
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

ipcMain.handle('get-battery-status', () => {
  return new Promise((resolve) => {
    execFile('/usr/bin/pmset', ['-g', 'batt'], { timeout: 3000 }, (err, stdout) => {
      if (err || !stdout) {
        return resolve({ ok: false, hasBattery: false });
      }
      const match = stdout.match(/(\d+)%/);
      if (!match) {
        return resolve({ ok: true, hasBattery: false });
      }
      const percent = Number(match[1]);
      const charging = stdout.includes('AC Power') || (stdout.includes('charging') && !stdout.includes('discharging'));
      resolve({ ok: true, hasBattery: true, percent, charging });
    });
  });
});

ipcMain.handle('load-app-config', () => {
  try {
    const cfgPath = getConfigPath();
    if (fs.existsSync(cfgPath)) {
      return JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    }
  } catch (e) {
    console.error('Fout bij laden config:', e);
  }
  return null;
});

ipcMain.handle('save-app-config', (_event, config) => {
  try {
    const cfgPath = getConfigPath();
    ensureDir(path.dirname(cfgPath));
    fs.writeFileSync(cfgPath, JSON.stringify(config, null, 2), 'utf8');
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

ipcMain.handle('save-vault-files', (_event, payload) => {
  try {
    const folder = payload.folderPath || getDefaultVaultFolder();
    ensureDir(folder);

    if (typeof payload.stage1Text === 'string') {
      fs.writeFileSync(path.join(folder, 'welzijnscheck_trap1.txt'), payload.stage1Text, 'utf8');
    }
    if (typeof payload.stage2Text === 'string') {
      fs.writeFileSync(path.join(folder, 'nalatenschap_brief.txt'), payload.stage2Text, 'utf8');
    }
    if (typeof payload.stage2Html === 'string') {
      fs.writeFileSync(path.join(folder, 'nalatenschap_brief.html'), payload.stage2Html, 'utf8');
    }
    const encPath = path.join(folder, 'nalatenschap_versleuteld.html');
    if (payload.encryptedHtml) {
      fs.writeFileSync(encPath, payload.encryptedHtml, 'utf8');
    } else if (fs.existsSync(encPath) && payload.removeEncrypted) {
      fs.unlinkSync(encPath);
    }

    // Sla ook een eigen kopie van het ingeladen ondertekende document (foto/PDF) op in de lokale kluismap
    try {
      const existingFiles = fs.readdirSync(folder);
      existingFiles.forEach((fn) => {
        if (fn.startsWith('ondertekend_')) {
          try { fs.unlinkSync(path.join(folder, fn)); } catch (_) {}
        }
      });
      if (payload.signedAttachment && payload.signedAttachment.dataUrl && payload.signedAttachment.name) {
        const commaIdx = String(payload.signedAttachment.dataUrl).indexOf(',');
        if (commaIdx !== -1) {
          const b64 = String(payload.signedAttachment.dataUrl).slice(commaIdx + 1);
          const safeName = String(payload.signedAttachment.name).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
          fs.writeFileSync(path.join(folder, 'ondertekend_' + safeName), Buffer.from(b64, 'base64'));
        }
      }
    } catch (_) {}
    if (payload.statusObj) {
      fs.writeFileSync(
        path.join(folder, 'lifesign_status.json'),
        JSON.stringify(payload.statusObj, null, 2),
        'utf8'
      );
    }
    return {
      ok: true,
      folderPath: folder,
      savedAt: new Date().toISOString()
    };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

ipcMain.handle('load-vault-files', (_event, folderPath) => {
  try {
    const folder = folderPath || getDefaultVaultFolder();
    if (!fs.existsSync(folder)) {
      return { ok: true, exists: false };
    }
    const s1Path = path.join(folder, 'welzijnscheck_trap1.txt');
    const s2Path = path.join(folder, 'nalatenschap_brief.txt');
    const stPath = path.join(folder, 'lifesign_status.json');

    return {
      ok: true,
      exists: true,
      stage1Text: fs.existsSync(s1Path) ? fs.readFileSync(s1Path, 'utf8') : null,
      stage2Text: fs.existsSync(s2Path) ? fs.readFileSync(s2Path, 'utf8') : null,
      statusObj: fs.existsSync(stPath) ? JSON.parse(fs.readFileSync(stPath, 'utf8')) : null
    };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

ipcMain.handle('show-native-notification', (_event, opts) => {
  try {
    if (Notification.isSupported()) {
      const notif = new Notification({
        title: opts.title || 'Lifesign-Watcher Check-in',
        body: opts.body || 'Bevestig even dat alles goed met u gaat.',
        silent: false
      });
      notif.on('click', () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
          if (opts.openPopup) {
            mainWindow.webContents.send('trigger-checkin-popup', { fromNotification: true });
          }
        }
      });
      notif.show();
    }
    if (opts.bringToFront && mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

ipcMain.handle('send-smtp-email', async (_event, payload) => {
  try {
    const { smtp, to, cc, subject, text, html, attachEncryptedPath, folderPath, includeVaultAttachment } = payload;
    if (!smtp || !smtp.host || !smtp.user || !smtp.pass) {
      return { ok: false, error: 'SMTP e-mailinstellingen zijn nog niet volledig ingevuld.' };
    }
    const port = Number(smtp.port) || 587;
    const transporter = nodemailer.createTransport({
      host: smtp.host.trim(),
      port,
      secure: port === 465,
      auth: {
        user: smtp.user.trim(),
        pass: smtp.pass
      }
    });

    const attachments = [];
    if (includeVaultAttachment && folderPath) {
      const encFile = path.join(folderPath, 'nalatenschap_versleuteld.html');
      const txtFile = path.join(folderPath, 'nalatenschap_brief.txt');
      if (attachEncryptedPath && fs.existsSync(encFile)) {
        attachments.push({
          filename: 'Nalatenschap_Dossier_Beveiligd.html',
          path: encFile
        });
      } else if (fs.existsSync(txtFile)) {
        attachments.push({
          filename: 'Nalatenschap_Brief.txt',
          path: txtFile
        });
      }
    }

    const info = await transporter.sendMail({
      from: `"${smtp.senderName || 'Lifesign-Watcher Wachter'}" <${smtp.user.trim()}>`,
      to,
      cc: cc || undefined,
      subject,
      text,
      html,
      attachments
    });

    return { ok: true, messageId: info.messageId };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

ipcMain.handle('http-request', async (_event, opts) => {
  try {
    const response = await fetch(opts.url, {
      method: opts.method || 'POST',
      headers: opts.headers || { 'Content-Type': 'application/json' },
      body: opts.body ? (typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body)) : undefined,
      redirect: 'follow'
    });
    const text = await response.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch (_) {
      // plain text response
    }
    return {
      ok: response.ok,
      status: response.status,
      data: json || text
    };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
