const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const grokAPI = require('./api/grok');
const searchAPI = require('./api/search');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    backgroundColor: '#0a0a0f',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    titleBarStyle: 'default',
    frame: true
  });

  mainWindow.loadFile('index.html');

  // 開発時のDevToolsを開く（本番環境では削除可能）
  // mainWindow.webContents.openDevTools();
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handlers for Grok API
ipcMain.handle('analyze-text', async (event, { text, apiKey }) => {
  try {
    const result = await grokAPI.analyzeText(text, apiKey);
    return { success: true, data: result };
  } catch (error) {
    console.error('Analysis error:', error);
    return {
      success: false,
      error: error.message || 'テキスト分析中にエラーが発生しました'
    };
  }
});

ipcMain.handle('save-api-key', async (event, apiKey) => {
  // APIキーの保存（実際の実装ではより安全な方法を使用すべき）
  // 例: electron-store や keytar を使用
  return { success: true };
});

// IPC Handlers for Web Search
ipcMain.handle('search-web', async (event, { query, apiKey, options }) => {
  try {
    const result = await searchAPI.searchWeb(query, apiKey, options);
    return { success: true, data: result };
  } catch (error) {
    console.error('Search error:', error);
    return {
      success: false,
      error: error.message || 'Web検索中にエラーが発生しました'
    };
  }
});

ipcMain.handle('analyze-search-results', async (event, { searchResults, apiKey }) => {
  try {
    const result = await grokAPI.analyzeSearchResults(searchResults, apiKey);
    return { success: true, data: result };
  } catch (error) {
    console.error('Search analysis error:', error);
    return {
      success: false,
      error: error.message || '検索結果の分析中にエラーが発生しました'
    };
  }
});

ipcMain.handle('save-search-api-key', async (event, apiKey) => {
  // Web検索APIキーの保存
  return { success: true };
});

