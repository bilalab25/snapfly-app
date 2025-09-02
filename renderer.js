const { ipcRenderer } = require('electron');
const path = require('path');

class SnapFly {
    constructor() {
        this.selectedFiles = [];
        this.exportPath = null;
        this.initializeIntroAnimation();
        this.initializeEventListeners();
        this.initializeResponsiveHandling();
    }

    initializeResponsiveHandling() {
        // Handle window resize for perfect responsiveness
        const updateViewportUnits = () => {
            document.documentElement.style.setProperty('--vh', `${window.innerHeight * 0.01}px`);
            document.documentElement.style.setProperty('--vw', `${window.innerWidth * 0.01}px`);
        };

        window.addEventListener('resize', updateViewportUnits);
        updateViewportUnits();

        // Ensure sections are properly sized
        const resizeObserver = new ResizeObserver(() => {
            this.adjustSectionHeights();
        });
        
        resizeObserver.observe(document.body);
    }

    adjustSectionHeights() {
        const sections = document.querySelectorAll('.section');
        sections.forEach(section => {
            if (!section.classList.contains('hidden')) {
                section.style.height = `${window.innerHeight}px`;
            }
        });
    }

    initializeIntroAnimation() {
        // Enhanced intro animation with dynamic text changes
        this.startLoadingTextAnimation();
        
        // Hide intro screen after 9 seconds
        setTimeout(() => {
            const introScreen = document.getElementById('introScreen');
            const mainApp = document.getElementById('mainApp');
            
            if (introScreen) {
                introScreen.style.animation = 'intro-screen-exit 1.5s ease-in-out forwards';
                setTimeout(() => {
                    introScreen.remove();
                }, 1500);
            }
            
            if (mainApp) {
                mainApp.style.opacity = '1';
            }
        }, 9000);

        // Add close button functionality for intro screen
        const closeAppBtn = document.getElementById('closeAppBtn');
        if (closeAppBtn) {
            closeAppBtn.addEventListener('click', this.showExitModal.bind(this));
        }
    }

    startLoadingTextAnimation() {
        const loadingWords = document.querySelectorAll('.loading-word');
        const loadingSteps = [
            { word: 'Initializing', delay: 6000 },
            { word: 'Loading', delay: 7000 },
            { word: 'Preparing', delay: 8000 },
            { word: 'Ready', delay: 8500 }
        ];

        loadingSteps.forEach((step, index) => {
            setTimeout(() => {
                // Remove active class from all words
                loadingWords.forEach(word => word.classList.remove('active'));
                
                // Add active class to current word
                const currentWord = document.querySelector(`.loading-word:nth-child(${index + 1})`);
                if (currentWord) {
                    currentWord.classList.add('active');
                }
            }, step.delay);
        });
    }

    initializeEventListeners() {
        const dropZone = document.getElementById('dropZone');
        const fileInput = document.getElementById('fileInput');
        const browseBtn = document.getElementById('browseBtn');
        const backBtn = document.getElementById('backBtn');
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

        // Navigation
        if (backBtn) {
            backBtn.addEventListener('click', this.goBackToUpload.bind(this));
        }

        // Combined processing (folder selection + processing)
        processBtn.addEventListener('click', this.selectFolderAndProcess.bind(this));

        // New batch
        if (newBatchBtn) {
            newBatchBtn.addEventListener('click', this.resetApp.bind(this));
        }

        // Close app button for main screen
        if (mainCloseBtn) {
            mainCloseBtn.addEventListener('click', this.showExitModal.bind(this));
        }

        // Initialize exit modal functionality
        this.initializeExitModal();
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
        this.showSection('processingSection');
        this.displayImagePreviews();
        this.updateImageCount();
        this.updateProcessButton();
    }

    showSection(sectionId) {
        // Hide all sections
        const sections = document.querySelectorAll('.section');
        sections.forEach(section => {
            section.classList.remove('active');
        });

        // Show target section
        const targetSection = document.getElementById(sectionId);
        if (targetSection) {
            targetSection.classList.add('active');
            
            // Force layout recalculation
            setTimeout(() => {
                this.adjustSectionHeights();
            }, 50);
        }
    }

    goBackToUpload() {
        this.showSection('uploadSection');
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


    updateProcessButton() {
        const processBtn = document.getElementById('processBtn');
        processBtn.disabled = this.selectedFiles.length === 0;
    }

    async selectFolderAndProcess() {
        if (this.selectedFiles.length === 0) return;

        // First select the folder
        try {
            const exportPath = await ipcRenderer.invoke('select-export-folder');
            if (exportPath) {
                this.exportPath = exportPath;
                // Immediately start processing after folder selection
                await this.processImages();
            }
        } catch (error) {
            console.error('Error during folder selection and processing:', error);
        }
    }

    async processImages() {
        if (this.selectedFiles.length === 0 || !this.exportPath) return;

        this.showSection('progressSection');

        const hdrMerge = document.getElementById('hdrMerge').checked;
        const colorCorrection = document.getElementById('colorCorrection').checked;
        const twilightEffect = document.getElementById('twilightEffect').checked;

        try {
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
            
            // Gentle HDR approach
            const rNorm = r / 255.0;
            const gNorm = g / 255.0;
            const bNorm = b / 255.0;
            
            const rHDR = Math.pow(rNorm, 0.85);
            const gHDR = Math.pow(gNorm, 0.85);
            const bHDR = Math.pow(bNorm, 0.85);
            
            const midpoint = 0.5;
            const contrastFactor = 1.05;
            
            const rFinal = midpoint + (rHDR - midpoint) * contrastFactor;
            const gFinal = midpoint + (gHDR - midpoint) * contrastFactor;
            const bFinal = midpoint + (bHDR - midpoint) * contrastFactor;
            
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
            const r = data[i];
            const g = data[i + 1]; 
            const b = data[i + 2];
            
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
            
            const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
            
            // Add warm golden tint
            data[i] = Math.min(255, Math.max(0, r * 1.15 + luminance * 0.1));
            data[i + 1] = Math.min(255, Math.max(0, g * 1.05 + luminance * 0.05));
            data[i + 2] = Math.min(255, Math.max(0, b * 0.85 - luminance * 0.05));
            
            // Add subtle purple tint to shadows
            if (luminance < 80) {
                data[i] = Math.min(255, data[i] + 15);
                data[i + 2] = Math.min(255, data[i + 2] + 10);
            }
        }
        
        ctx.putImageData(imageData, 0, 0);
    }

    updateProgress(percentage) {
        document.getElementById('progressFill').style.width = `${percentage}%`;
        document.getElementById('progressText').textContent = `${percentage}% complete`;
    }

    showResults(processedImages) {
        this.showSection('resultsSection');

        const resultsInfo = document.getElementById('resultsInfo');
        resultsInfo.innerHTML = `
            <p><strong>Successfully processed ${processedImages.length} images</strong></p>
            <p>Saved to: ${this.exportPath}</p>
            <div style="margin-top: 1rem; text-align: left;">
                ${processedImages.map(img => 
                    `<div style="margin: 0.25rem 0; font-size: 0.875rem;">✓ ${img.processed}</div>`
                ).join('')}
            </div>
        `;
    }

    showError(message) {
        this.showSection('resultsSection');
        
        const resultsInfo = document.getElementById('resultsInfo');
        resultsInfo.innerHTML = `
            <p style="color: #f85149;"><strong>Error: ${message}</strong></p>
            <button class="new-batch-btn" onclick="location.reload()">Try Again</button>
        `;
    }

    resetApp() {
        this.selectedFiles = [];
        this.exportPath = null;
        
        this.showSection('uploadSection');
        
        document.getElementById('fileInput').value = '';
    }

    initializeExitModal() {
        const exitModal = document.getElementById('exitModal');
        const exitCancel = document.getElementById('exitCancel');
        const exitConfirm = document.getElementById('exitConfirm');

        if (exitCancel) {
            exitCancel.addEventListener('click', this.hideExitModal.bind(this));
        }

        if (exitConfirm) {
            exitConfirm.addEventListener('click', this.confirmExit.bind(this));
        }

        // Close modal when clicking outside
        if (exitModal) {
            exitModal.addEventListener('click', (e) => {
                if (e.target === exitModal) {
                    this.hideExitModal();
                }
            });
        }

        // Close modal with Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && exitModal && exitModal.classList.contains('active')) {
                this.hideExitModal();
            }
        });
    }

    showExitModal() {
        const exitModal = document.getElementById('exitModal');
        if (exitModal) {
            exitModal.classList.add('active');
            document.body.style.overflow = 'hidden';
            
            // Focus on the cancel button for keyboard navigation
            setTimeout(() => {
                const exitCancel = document.getElementById('exitCancel');
                if (exitCancel) {
                    exitCancel.focus();
                }
            }, 100);
        }
    }

    hideExitModal() {
        const exitModal = document.getElementById('exitModal');
        if (exitModal) {
            exitModal.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    confirmExit() {
        this.hideExitModal();
        this.closeApp();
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