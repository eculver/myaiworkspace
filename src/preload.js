const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getConversations: () => ipcRenderer.invoke('get-conversations'),
  saveConversation: (conversation) => ipcRenderer.invoke('save-conversation', conversation),
  deleteConversation: (id) => ipcRenderer.invoke('delete-conversation', id),
  onConversationsImported: (callback) => ipcRenderer.on('conversations-imported', callback),
  getApiKeys: () => ipcRenderer.invoke('get-api-keys'),
  saveApiKey: (platform, apiKey) => ipcRenderer.invoke('save-api-key', platform, apiKey),
  getApiKey: (platform) => ipcRenderer.invoke('get-api-key', platform),
  deleteApiKey: (platform) => ipcRenderer.invoke('delete-api-key', platform)
});