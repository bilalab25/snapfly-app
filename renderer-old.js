const { ipcRenderer } = require('electron');
const path = require('path');
const fs = require('fs');

class SnapFly {
    constructor() {
        this.selectedFiles = [];
        this.exportPath = null;
        this.initializeDPIFixes();
        this.initializeIntroAnimation();
        this.initializeEventListeners();
    }

    initializeDPIFixes() {
        // Simple responsive handling without forced reflows
        window.addEventListener('resize', () => {
            // Let CSS handle the responsiveness naturally
            document.documentElement.style.setProperty('--vh', `${window.innerHeight * 0.01}px`);
            document.documentElement.style.setProperty('--vw', `${window.innerWidth * 0.01}px`);
        });

        // Set initial viewport variables
        document.documentElement.style.setProperty('--vh', `${window.innerHeight * 0.01}px`);
        document.documentElement.style.setProperty('--vw', `${window.innerWidth * 0.01}px`);
    }

    initializeIntroAnimation() {
        // Hide intro screen after 8 seconds (matching CSS animation)
        setTimeout(() => {
            const introScreen = document.getElementById('introScreen');
            const mainApp = document.getElementById('mainApp');
            
            if (introScreen) {
                // Add exit class for smooth transition
                introScreen.style.animation = 'intro-screen-exit 1s ease-in-out forwards';
                
                // Remove intro screen from DOM after animation completes
                setTimeout(() => {
                    introScreen.remove();
                }, 1000);
            }
            
            // Show main app
            if (mainApp) {
                mainApp.style.opacity = '1';
                mainApp.style.animation = 'main-app-fade-in 1s ease-out forwards';
            }
        }, 8000);

        // Add close button functionality for intro screen
        const closeAppBtn = document.getElementById('closeAppBtn');
        if (closeAppBtn) {
            closeAppBtn.addEventListener('click', this.closeApp.bind(this));
        }
    }

    initializeEventListeners() {
        const dropZone = document.getElementById('dropZone');
        const fileInput = document.getElementById('fileInput');
        const browseBtn = document.getElementById('browseBtn');
        const backBtn = document.getElementById('backBtn');
        const selectFolderBtn = document.getElementById('selectFolderBtn');
        const processBtn = document.getElementById('processBtn');
        const newBatchBtn = document.getElementById('newBatchBtn');
        const mainCloseBtn = document.getElementById('mainCloseBtn');

        // Drag and drop functionality
        dropZone.addEventListener('dragover', this.handleDragOver.bind(this));
        dropZone.addEventListener('dragleave', this.handleDragLeave.bind(this));
        dropZone.addEventListener('drop', this.handleDrop.bind(this));

        // File input
        browseBtn.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', this.handleFileSelect.bind(this));

        // Back button
        if (backBtn) {
            backBtn.addEventListener('click', this.goBackToUpload.bind(this));
        }

        // Folder selection
        selectFolderBtn.addEventListener('click', this.selectExportFolder.bind(this));

        // Processing
        processBtn.addEventListener('click', this.processImages.bind(this));

        // New batch
        if (newBatchBtn) {
            newBatchBtn.addEventListener('click', this.resetApp.bind(this));
        }

        // Close app button for main screen
        if (mainCloseBtn) {
            mainCloseBtn.addEventListener('click', this.closeApp.bind(this));
        }
    }

    handleDragOver(e) {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('dropZone').classList.add('drag-over');
    }

    handleDragLeave(e) {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('dropZone').classList.remove('drag-over');
    }

    handleDrop(e) {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('dropZone').classList.remove('drag-over');

        const files = Array.from(e.dataTransfer.files).filter(file => 
            file.type.startsWith('image/')
        );

        if (files.length > 0) {
            this.processFileSelection(files);
        }
    }

    handleFileSelect(e) {
        const files = Array.from(e.target.files);
        if (files.length > 0) {
            this.processFileSelection(files);
        }
    }

    processFileSelection(files) {
        this.selectedFiles = files;
        this.showProcessingSection();
        this.displayImagePreviews();
        this.updateProcessButton();
    }

    showProcessingSection() {
        document.getElementById('uploadSection').style.display = 'none';
        document.getElementById('processingSection').style.display = 'block';
        this.updateImageCount();
    }

    goBackToUpload() {
        document.getElementById('processingSection').style.display = 'none';
        document.getElementById('uploadSection').style.display = 'block';
        document.getElementById('progressSection').style.display = 'none';
        document.getElementById('resultsSection').style.display = 'none';
    }

    updateImageCount() {
        const imageCount = document.getElementById('imageCount');
        if (imageCount) {
            const count = this.selectedFiles.length;
            imageCount.textContent = `${count} image${count !== 1 ? 's' : ''}`;
        }
    }

    displayImagePreviews() {
        const previewContainer = document.getElementById('previewContainer');
        previewContainer.innerHTML = '';

        this.selectedFiles.forEach((file, index) => {
            const previewItem = document.createElement('div');
            previewItem.className = 'preview-item';

            const img = document.createElement('img');
            const reader = new FileReader();
            
            reader.onload = (e) => {
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);

            const removeBtn = document.createElement('button');
            removeBtn.className = 'remove-btn';
            removeBtn.innerHTML = '×';
            removeBtn.addEventListener('click', () => this.removeImage(index));

            previewItem.appendChild(img);
            previewItem.appendChild(removeBtn);
            previewContainer.appendChild(previewItem);
        });
    }

    removeImage(index) {
        this.selectedFiles.splice(index, 1);
        if (this.selectedFiles.length === 0) {
            this.goBackToUpload();
        } else {
            this.displayImagePreviews();
            this.updateImageCount();
            this.updateProcessButton();
        }
    }

    async selectExportFolder() {
        try {
            const folderPath = await ipcRenderer.invoke('select-export-folder');
            if (folderPath) {
                this.exportPath = folderPath;
                document.getElementById('exportPath').querySelector('.path-value').textContent = 
                    folderPath;
                this.updateProcessButton();
            }
        } catch (error) {
            console.error('Error selecting folder:', error);
        }
    }

    updateProcessButton() {
        const processBtn = document.getElementById('processBtn');
        processBtn.disabled = !(this.selectedFiles.length > 0 && this.exportPath);
    }

    async processImages() {
        if (this.selectedFiles.length === 0 || !this.exportPath) return;

        this.showProgressSection();

        const hdrMerge = document.getElementById('hdrMerge').checked;
        const colorCorrection = document.getElementById('colorCorrection').checked;
        const twilightEffect = document.getElementById('twilightEffect').checked;

        try {
            // Always use canvas-based processing for reliability
            await this.processWithCanvas({
                hdrMerge,
                colorCorrection,
                twilightEffect
            });
        } catch (error) {
            console.error('Processing failed:', error);
            this.showError('Failed to process images. Please try again.');
        }
    }

    async processWithImageMagick(options) {
        try {
            // Convert files to base64 data
            const filesData = await Promise.all(
                this.selectedFiles.map(file => this.fileToBase64(file))
            );

            this.updateProgress(25);

            // Process with ImageMagick
            const result = await ipcRenderer.invoke('process-images-with-imagemagick', 
                filesData, options, this.exportPath);

            this.updateProgress(100);

            if (result.success) {
                this.showResults(result.results.filter(r => r.success));
            } else {
                throw new Error(result.error);
            }
        } catch (error) {
            console.error('ImageMagick processing failed, falling back to canvas:', error);
            await this.processWithCanvas(options);
        }
    }

    async processWithCanvas(options) {
        const processedImages = [];
        const totalImages = this.selectedFiles.length;

        for (let i = 0; i < this.selectedFiles.length; i++) {
            const file = this.selectedFiles[i];
            
            // Update progress
            const progress = Math.round(((i + 1) / totalImages) * 100);
            this.updateProgress(progress);

            try {
                // Process the image
                const processedImage = await this.processImage(file, options);

                // Save the processed image
                const filename = `processed_${file.name}`;
                const result = await ipcRenderer.invoke('save-processed-image', 
                    processedImage, filename, this.exportPath);

                if (result.success) {
                    processedImages.push({
                        original: file.name,
                        processed: filename,
                        path: result.path
                    });
                }
            } catch (error) {
                console.error(`Error processing ${file.name}:`, error);
            }
        }

        this.showResults(processedImages);
    }

    fileToBase64(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                resolve({
                    name: file.name,
                    data: e.target.result
                });
            };
            reader.readAsDataURL(file);
        });
    }

    async processImage(file, options) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = async (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const ctx = canvas.getContext('2d');
                    
                    canvas.width = img.width;
                    canvas.height = img.height;
                    
                    // Draw the original image
                    ctx.drawImage(img, 0, 0);
                    
                    // Apply effects in order
                    if (options.hdrMerge) {
                        this.applyHDREffect(ctx, canvas.width, canvas.height);
                    }
                    
                    if (options.colorCorrection) {
                        this.applyColorCorrection(ctx, canvas.width, canvas.height);
                    }
                    
                    if (options.twilightEffect) {
                        this.applyTwilightEffect(ctx, canvas.width, canvas.height);
                    }
                    
                    // Convert to base64
                    resolve(canvas.toDataURL('image/jpeg', 0.9));
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    }

    applyHDREffect(ctx, width, height) {
        const imageData = ctx.getImageData(0, 0, width, height);
        const data = imageData.data;
        
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            
            // GENTLE HDR approach - avoid artifacts with subtle gamma correction
            // Convert to 0-1 range for gamma correction
            const rNorm = r / 255.0;
            const gNorm = g / 255.0;
            const bNorm = b / 255.0;
            
            // Apply very gentle gamma correction (0.85) to lift shadows slightly
            // This enhances dynamic range without creating artifacts
            const rHDR = Math.pow(rNorm, 0.85);
            const gHDR = Math.pow(gNorm, 0.85);
            const bHDR = Math.pow(bNorm, 0.85);
            
            // Apply subtle contrast boost (very minimal)
            const midpoint = 0.5;
            const contrastFactor = 1.05; // Very gentle contrast
            
            const rFinal = midpoint + (rHDR - midpoint) * contrastFactor;
            const gFinal = midpoint + (gHDR - midpoint) * contrastFactor;
            const bFinal = midpoint + (bHDR - midpoint) * contrastFactor;
            
            // Convert back to 0-255 range with safe clamping
            data[i] = Math.min(255, Math.max(0, Math.round(rFinal * 255)));
            data[i + 1] = Math.min(255, Math.max(0, Math.round(gFinal * 255)));
            data[i + 2] = Math.min(255, Math.max(0, Math.round(bFinal * 255)));
        }
        
        ctx.putImageData(imageData, 0, 0);
    }

    applyColorCorrection(ctx, width, height) {
        const imageData = ctx.getImageData(0, 0, width, height);
        const data = imageData.data;
        
        for (let i = 0; i < data.length; i += 4) {
            // Color correction - enhance contrast and saturation
            const r = data[i];
            const g = data[i + 1]; 
            const b = data[i + 2];
            
            // Increase contrast and saturation
            const contrast = 1.2;
            const saturation = 1.3;
            
            // Apply contrast
            data[i] = Math.min(255, Math.max(0, (r - 128) * contrast + 128));
            data[i + 1] = Math.min(255, Math.max(0, (g - 128) * contrast + 128));
            data[i + 2] = Math.min(255, Math.max(0, (b - 128) * contrast + 128));
            
            // Apply saturation boost
            const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            data[i] = Math.min(255, Math.max(0, gray + saturation * (data[i] - gray)));
            data[i + 1] = Math.min(255, Math.max(0, gray + saturation * (data[i + 1] - gray)));
            data[i + 2] = Math.min(255, Math.max(0, gray + saturation * (data[i + 2] - gray)));
        }
        
        ctx.putImageData(imageData, 0, 0);
    }

    applyTwilightEffect(ctx, width, height) {
        const imageData = ctx.getImageData(0, 0, width, height);
        const data = imageData.data;
        
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            
            // Twilight effect - warm golden hour look
            // Enhance warm tones, reduce cool tones
            const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
            
            // Add warm golden tint
            data[i] = Math.min(255, Math.max(0, r * 1.15 + luminance * 0.1));     // Enhance red/orange
            data[i + 1] = Math.min(255, Math.max(0, g * 1.05 + luminance * 0.05)); // Slight green boost
            data[i + 2] = Math.min(255, Math.max(0, b * 0.85 - luminance * 0.05)); // Reduce blue/cool tones
            
            // Add subtle purple tint to shadows
            if (luminance < 80) {
                data[i] = Math.min(255, data[i] + 15);     // Add red to shadows
                data[i + 2] = Math.min(255, data[i + 2] + 10); // Add blue to shadows for purple
            }
        }
        
        ctx.putImageData(imageData, 0, 0);
    }

    showProgressSection() {
        document.getElementById('processingSection').style.display = 'none';
        document.getElementById('progressSection').style.display = 'block';
    }

    updateProgress(percentage) {
        document.getElementById('progressFill').style.width = `${percentage}%`;
        document.getElementById('progressText').textContent = `${percentage}% complete`;
    }

    showResults(processedImages) {
        document.getElementById('progressSection').style.display = 'none';
        document.getElementById('resultsSection').style.display = 'block';

        const resultsInfo = document.getElementById('resultsInfo');
        resultsInfo.innerHTML = `
            <p><strong>Successfully processed ${processedImages.length} images</strong></p>
            <p>Saved to: ${this.exportPath}</p>
            <div style="margin-top: 12px; text-align: left;">
                ${processedImages.map(img => 
                    `<div style="margin: 4px 0; font-size: 14px;">✓ ${img.processed}</div>`
                ).join('')}
            </div>
        `;
    }

    showError(message) {
        document.getElementById('progressSection').style.display = 'none';
        document.getElementById('resultsSection').style.display = 'block';
        
        const resultsInfo = document.getElementById('resultsInfo');
        resultsInfo.innerHTML = `
            <p style="color: #e53e3e;"><strong>Error: ${message}</strong></p>
            <button class="new-batch-btn" onclick="location.reload()">Try Again</button>
        `;
    }

    resetApp() {
        this.selectedFiles = [];
        this.exportPath = null;
        
        document.getElementById('uploadSection').style.display = 'block';
        document.getElementById('processingSection').style.display = 'none';
        document.getElementById('progressSection').style.display = 'none';
        document.getElementById('resultsSection').style.display = 'none';
        
        document.getElementById('exportPath').querySelector('.path-value').textContent = 'Not selected';
        document.getElementById('fileInput').value = '';
    }

    async closeApp() {
        try {
            await ipcRenderer.invoke('close-app');
        } catch (error) {
            console.error('Error closing app:', error);
        }
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new SnapFly();
});