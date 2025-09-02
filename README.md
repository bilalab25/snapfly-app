# SnapFly - Simple Photo Processing Desktop App

A cross-platform desktop application for basic photo editing with HDR merge, color correction, and twilight effects.

## ✨ Features

- **Drag & Drop Upload**: Easy photo upload interface
- **Image Processing**: HDR merge, color correction, twilight effect
- **Cross-Platform**: Runs on Windows, Mac, and Linux
- **Modern UI**: Clean, simple design inspired by modern web apps
- **Export Control**: Choose custom export directory

## 🚀 Quick Start

### Running the App

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the application:**
   ```bash
   npm start
   ```

### Building for Distribution

**Build for Windows (.exe):**
```bash
npm run build-win
```

**Build for Mac (.dmg):**
```bash
npm run build-mac
```

**Build for Linux (.AppImage):**
```bash
npm run build-linux
```

**Build for all platforms:**
```bash
npm run build
```

Built files will be in the `dist/` directory.

## 📋 Requirements

- Node.js 16 or higher
- npm or yarn

### Optional: ImageMagick
For advanced image processing, install ImageMagick:

**Windows:**
- Download from: https://imagemagick.org/script/download.php#windows
- Or via Chocolatey: `choco install imagemagick`

**Mac:**
```bash
brew install imagemagick
```

**Linux:**
```bash
sudo apt-get install imagemagick  # Ubuntu/Debian
sudo yum install ImageMagick      # CentOS/RHEL
```

## 🛠 Development

### Project Structure
```
snapfly/
├── main.js              # Electron main process
├── renderer.js          # Frontend JavaScript
├── imageProcessor.js    # Image processing logic
├── index.html           # Main UI
├── styles.css           # Styling
├── temp/               # Temporary files
└── assets/             # Icons and resources
```

### Troubleshooting

**App stuck on processing:**
- The app now uses reliable canvas-based processing
- No ImageMagick installation required
- Processing should complete within seconds

**Build issues:**
- Ensure all dependencies are installed: `npm install`
- Clear node_modules and reinstall if needed: `rm -rf node_modules && npm install`

## 📝 Usage

1. **Upload Photos**: Drag & drop or click to browse
2. **Select Effects**: Choose HDR merge, color correction, or twilight effect
3. **Choose Export Folder**: Click "Select Folder"
4. **Process**: Click "Process Images"
5. **Done**: Find processed images in your selected folder

## 🔧 Technical Details

- **Frontend**: HTML5, CSS3, JavaScript
- **Backend**: Node.js, Electron
- **Image Processing**: HTML5 Canvas (with optional ImageMagick fallback)
- **Build System**: electron-builder

## 📄 License

ISC License - Feel free to modify and distribute.