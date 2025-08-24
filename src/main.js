const { app, BrowserWindow, Menu, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs').promises;
const sqlite3 = require('sqlite3').verbose();
const crypto = require('crypto');
const { machineId } = require('node-machine-id');

const isDev = process.argv.includes('--dev');

let mainWindow;
let settingsWindow;
let db;
let encryptionKey;

function createDatabase() {
  return new Promise((resolve, reject) => {
    const dbPath = path.join(app.getPath('userData'), 'conversations.db');
    db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        reject(err);
        return;
      }
      
      db.run(`CREATE TABLE IF NOT EXISTS conversations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        platform TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        content TEXT NOT NULL,
        tags TEXT
      )`, (err) => {
        if (err) {
          reject(err);
          return;
        }
        
        db.run(`CREATE TABLE IF NOT EXISTS api_keys (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          platform TEXT UNIQUE NOT NULL,
          encrypted_key TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`, (err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        });
      });
    });
  });
}

async function initializeEncryption() {
  try {
    const machineIdentifier = await machineId();
    encryptionKey = crypto.createHash('sha256').update(machineIdentifier + 'ai-conv-manager').digest();
  } catch (error) {
    console.error('Failed to initialize encryption:', error);
    encryptionKey = crypto.createHash('sha256').update('fallback-key-ai-conv-manager').digest();
  }
}

function encryptApiKey(apiKey) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipher('aes-256-cbc', encryptionKey);
  let encrypted = cipher.update(apiKey, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decryptApiKey(encryptedData) {
  try {
    const parts = encryptedData.split(':');
    const decipher = crypto.createDecipher('aes-256-cbc', encryptionKey);
    let decrypted = decipher.update(parts[1], 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (error) {
    console.error('Failed to decrypt API key:', error);
    return '';
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    titleBarStyle: 'hiddenInset'
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Import Conversations',
          accelerator: 'CmdOrCtrl+I',
          click: () => {
            importConversations();
          }
        },
        {
          label: 'Export Conversations',
          accelerator: 'CmdOrCtrl+E',
          click: () => {
            exportConversations();
          }
        },
        { type: 'separator' },
        {
          label: 'Settings',
          accelerator: 'CmdOrCtrl+,',
          click: () => {
            createSettingsWindow();
          }
        },
        { type: 'separator' },
        {
          label: 'Quit',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { label: 'Undo', accelerator: 'CmdOrCtrl+Z', role: 'undo' },
        { label: 'Redo', accelerator: 'Shift+CmdOrCtrl+Z', role: 'redo' },
        { type: 'separator' },
        { label: 'Cut', accelerator: 'CmdOrCtrl+X', role: 'cut' },
        { label: 'Copy', accelerator: 'CmdOrCtrl+C', role: 'copy' },
        { label: 'Paste', accelerator: 'CmdOrCtrl+V', role: 'paste' }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

function createSettingsWindow() {
  if (settingsWindow) {
    settingsWindow.focus();
    return;
  }

  settingsWindow = new BrowserWindow({
    width: 600,
    height: 500,
    parent: mainWindow,
    modal: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    titleBarStyle: 'hiddenInset'
  });

  settingsWindow.loadFile(path.join(__dirname, 'settings.html'));

  if (isDev) {
    settingsWindow.webContents.openDevTools();
  }

  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
}

async function importConversations() {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'JSON Files', extensions: ['json'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });

  if (!result.canceled && result.filePaths.length > 0) {
    try {
      const data = await fs.readFile(result.filePaths[0], 'utf8');
      const conversations = JSON.parse(data);
      
      for (const conv of conversations) {
        await new Promise((resolve, reject) => {
          db.run(
            'INSERT INTO conversations (title, platform, content, tags) VALUES (?, ?, ?, ?)',
            [conv.title, conv.platform, conv.content, conv.tags || ''],
            (err) => err ? reject(err) : resolve()
          );
        });
      }
      
      mainWindow.webContents.send('conversations-imported');
    } catch (error) {
      console.error('Import failed:', error);
    }
  }
}

async function exportConversations() {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: 'conversations.json',
    filters: [
      { name: 'JSON Files', extensions: ['json'] }
    ]
  });

  if (!result.canceled) {
    try {
      const conversations = await new Promise((resolve, reject) => {
        db.all('SELECT * FROM conversations ORDER BY created_at DESC', (err, rows) => {
          err ? reject(err) : resolve(rows);
        });
      });
      
      await fs.writeFile(result.filePath, JSON.stringify(conversations, null, 2));
    } catch (error) {
      console.error('Export failed:', error);
    }
  }
}

ipcMain.handle('get-conversations', () => {
  return new Promise((resolve, reject) => {
    db.all('SELECT * FROM conversations ORDER BY updated_at DESC', (err, rows) => {
      err ? reject(err) : resolve(rows);
    });
  });
});

ipcMain.handle('save-conversation', (event, conversation) => {
  return new Promise((resolve, reject) => {
    if (conversation.id) {
      db.run(
        'UPDATE conversations SET title = ?, platform = ?, content = ?, tags = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [conversation.title, conversation.platform, conversation.content, conversation.tags || '', conversation.id],
        function(err) {
          err ? reject(err) : resolve({ id: conversation.id });
        }
      );
    } else {
      db.run(
        'INSERT INTO conversations (title, platform, content, tags) VALUES (?, ?, ?, ?)',
        [conversation.title, conversation.platform, conversation.content, conversation.tags || ''],
        function(err) {
          err ? reject(err) : resolve({ id: this.lastID });
        }
      );
    }
  });
});

ipcMain.handle('delete-conversation', (event, id) => {
  return new Promise((resolve, reject) => {
    db.run('DELETE FROM conversations WHERE id = ?', [id], (err) => {
      err ? reject(err) : resolve();
    });
  });
});

ipcMain.handle('get-api-keys', () => {
  return new Promise((resolve, reject) => {
    db.all('SELECT platform FROM api_keys ORDER BY platform', (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows.map(row => ({ platform: row.platform, hasKey: true })));
      }
    });
  });
});

ipcMain.handle('save-api-key', (event, platform, apiKey) => {
  return new Promise((resolve, reject) => {
    if (!apiKey || apiKey.trim() === '') {
      db.run('DELETE FROM api_keys WHERE platform = ?', [platform], (err) => {
        err ? reject(err) : resolve();
      });
      return;
    }

    const encryptedKey = encryptApiKey(apiKey.trim());
    db.run(
      'INSERT OR REPLACE INTO api_keys (platform, encrypted_key, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)',
      [platform, encryptedKey],
      (err) => {
        err ? reject(err) : resolve();
      }
    );
  });
});

ipcMain.handle('get-api-key', (event, platform) => {
  return new Promise((resolve, reject) => {
    db.get('SELECT encrypted_key FROM api_keys WHERE platform = ?', [platform], (err, row) => {
      if (err) {
        reject(err);
      } else if (row) {
        const decryptedKey = decryptApiKey(row.encrypted_key);
        resolve(decryptedKey);
      } else {
        resolve('');
      }
    });
  });
});

ipcMain.handle('delete-api-key', (event, platform) => {
  return new Promise((resolve, reject) => {
    db.run('DELETE FROM api_keys WHERE platform = ?', [platform], (err) => {
      err ? reject(err) : resolve();
    });
  });
});

app.whenReady().then(async () => {
  await initializeEncryption();
  await createDatabase();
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

app.on('before-quit', () => {
  if (db) {
    db.close();
  }
});