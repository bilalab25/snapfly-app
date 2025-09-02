const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const ImageProcessor = require('./imageProcessor');

let mainWindow;

// Enable proper DPI support without forced scaling
app.commandLine.appendSwitch('high-dpi-support', 'true');

function createWindow() {
  // Get screen dimensions for proper sizing
  const { screen } = require('electron');
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize;
  
  // Calculate responsive window size based on screen
  const windowWidth = Math.max(800, Math.min(1400, Math.floor(screenWidth * 0.85)));
  const windowHeight = Math.max(600, Math.min(900, Math.floor(screenHeight * 0.85)));

  mainWindow = new BrowserWindow({
    width: windowWidth,
    height: windowHeight,
    minWidth: 800,  // Much more flexible minimum
    minHeight: 600, // Allow smaller screens
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true,
      webSecurity: false
    },
    icon: path.join(__dirname, 'assets', 'icon.png'),
    titleBarStyle: 'default',
    show: false,
    resizable: true,
    maximizable: true,
    center: true,
    fullscreen: true  // Start in fullscreen mode
  });

  mainWindow.loadFile('index.html');

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.setFullScreen(true); // Ensure fullscreen is active
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// IPC handlers for file operations
ipcMain.handle('select-export-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    modal: true
  });
  
  if (!result.canceled) {
    return result.filePaths[0];
  }
  return null;
});

ipcMain.handle('save-processed-image', async (event, imageData, filename, exportPath) => {
  try {
    // Ensure export directory exists
    if (!fs.existsSync(exportPath)) {
      fs.mkdirSync(exportPath, { recursive: true });
    }
    
    const buffer = Buffer.from(imageData.replace(/^data:image\/\w+;base64,/, ''), 'base64');
    const filePath = path.resolve(exportPath, filename); // Use resolve for cross-platform paths
    
    fs.writeFileSync(filePath, buffer);
    return { success: true, path: filePath };
  } catch (error) {
    console.error('Save error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('process-images-with-imagemagick', async (event, filesData, options, exportPath) => {
  try {
    const processor = new ImageProcessor();
    
    // Convert file data to proper format
    const inputFiles = filesData.map(fileData => ({
      name: fileData.name,
      buffer: Buffer.from(fileData.data.replace(/^data:image\/\w+;base64,/, ''), 'base64')
    }));

    const results = await processor.batchProcess(inputFiles, exportPath, options);
    return { success: true, results };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('check-imagemagick', async () => {
  try {
    const available = await ImageProcessor.checkImageMagick();
    return { available };
  } catch (error) {
    return { available: false, error: error.message };
  }
});

// Handle app close request
ipcMain.handle('close-app', () => {
  app.quit();
});