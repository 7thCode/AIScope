const { contextBridge, ipcRenderer } = require('electron');

// セキュアなAPIをレンダラープロセスに公開
contextBridge.exposeInMainWorld('electronAPI', {
    analyzeText: (text, apiKey) => ipcRenderer.invoke('analyze-text', { text, apiKey }),
    saveApiKey: (apiKey) => ipcRenderer.invoke('save-api-key', apiKey),
    // Web検索関連のAPI
    searchWeb: (query, apiKey, options) => ipcRenderer.invoke('search-web', { query, apiKey, options }),
    analyzeSearchResults: (searchResults, apiKey) => ipcRenderer.invoke('analyze-search-results', { searchResults, apiKey }),
    saveSearchApiKey: (apiKey) => ipcRenderer.invoke('save-search-api-key', apiKey)
});
