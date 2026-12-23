const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  getDefaultFolder: () => ipcRenderer.invoke('get-default-folder'),
  pickFolder: (currentPath) => ipcRenderer.invoke('pick-folder', currentPath),
  openFolder: (folderPath) => ipcRenderer.invoke('open-folder', folderPath),
  saveVaultFiles: (payload) => ipcRenderer.invoke('save-vault-files', payload),
  loadVaultFiles: (folderPath) => ipcRenderer.invoke('load-vault-files', folderPath),
  loadAppConfig: () => ipcRenderer.invoke('load-app-config'),
  saveAppConfig: (config) => ipcRenderer.invoke('save-app-config', config),
  showNativeNotification: (opts) => ipcRenderer.invoke('show-native-notification', opts),
  sendSmtpEmail: (payload) => ipcRenderer.invoke('send-smtp-email', payload),
  httpRequest: (opts) => ipcRenderer.invoke('http-request', opts),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  getBatteryStatus: () => ipcRenderer.invoke('get-battery-status'),
  presentCheckinOverlay: () => ipcRenderer.invoke('present-checkin-overlay'),
  dismissCheckinOverlay: () => ipcRenderer.invoke('dismiss-checkin-overlay'),
  setUiLanguage: (strings) => ipcRenderer.invoke('set-ui-language', strings),
  onTriggerCheckinPopup: (callback) => {
    ipcRenderer.on('trigger-checkin-popup', (_event, data) => callback(data));
  },
  onQuickConfirmCheckin: (callback) => {
    ipcRenderer.on('quick-confirm-checkin', () => callback());
  },
  onOpenAboutModal: (callback) => {
    ipcRenderer.on('open-about-modal', () => callback());
  }
});
