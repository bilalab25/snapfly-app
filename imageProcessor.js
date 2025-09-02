const gm = require('gm');
const path = require('path');
const fs = require('fs');

class ImageProcessor {
    constructor() {
        this.imageMagick = gm.subClass({ imageMagick: true });
    }

    async processImage(inputPath, outputPath, options = {}) {
        return new Promise((resolve, reject) => {
            let image = this.imageMagick(inputPath);

            try {
                // Apply HDR-like processing
                if (options.hdrMerge) {
                    image = this.applyHDREffect(image);
                }

                // Apply color correction
                if (options.colorCorrection) {
                    image = this.applyColorCorrection(image);
                }

                // Apply twilight effect
                if (options.twilightEffect) {
                    image = this.applyTwilightEffect(image);
                }

                // Write the processed image
                image.write(outputPath, (error) => {
                    if (error) {
                        reject(error);
                    } else {
                        resolve(outputPath);
                    }
                });

            } catch (error) {
                reject(error);
            }
        });
    }

    applyHDREffect(image) {
        // Simulate HDR by enhancing contrast and adjusting levels
        return image
            .modulate(120, 130, 100) // Increase brightness and saturation
            .enhance() // Enhance the image
            .contrast(+5) // Increase contrast
            .gamma(0.8); // Adjust gamma for HDR-like effect
    }

    applyColorCorrection(image) {
        // Apply color correction adjustments
        return image
            .modulate(110, 120, 100) // Slight brightness and saturation boost
            .enhance() // General enhancement
            .normalize() // Normalize colors
            .unsharp(1.5, 1, 0.05, 0); // Subtle sharpening
    }

    applyTwilightEffect(image) {
        // Create a twilight/golden hour effect
        return image
            .modulate(105, 115, 102) // Warm up the image
            .channel('Red').gamma(0.9)
            .channel('Green').gamma(0.95)
            .channel('Blue').gamma(1.1)
            .fill('rgba(255,165,0,0.1)') // Subtle orange overlay
            .colorize(5, 3, 0); // Add warm tint
    }

    async batchProcess(inputFiles, outputDir, options = {}) {
        const results = [];
        
        for (let i = 0; i < inputFiles.length; i++) {
            const inputFile = inputFiles[i];
            const fileName = path.basename(inputFile.name, path.extname(inputFile.name));
            const extension = path.extname(inputFile.name);
            const outputFileName = `processed_${fileName}${extension}`;
            const outputPath = path.join(outputDir, outputFileName);

            try {
                // Create temporary file from buffer
                const tempPath = path.join(__dirname, 'temp', `temp_${Date.now()}_${inputFile.name}`);
                
                // Ensure temp directory exists
                const tempDir = path.dirname(tempPath);
                if (!fs.existsSync(tempDir)) {
                    fs.mkdirSync(tempDir, { recursive: true });
                }

                // Write buffer to temporary file
                fs.writeFileSync(tempPath, inputFile.buffer);

                // Process the image
                await this.processImage(tempPath, outputPath, options);

                // Clean up temporary file
                fs.unlinkSync(tempPath);

                results.push({
                    success: true,
                    original: inputFile.name,
                    processed: outputFileName,
                    path: outputPath
                });

            } catch (error) {
                results.push({
                    success: false,
                    original: inputFile.name,
                    error: error.message
                });
            }
        }

        return results;
    }

    // Check if ImageMagick is available
    static async checkImageMagick() {
        return new Promise((resolve) => {
            try {
                const testImage = gm.subClass({ imageMagick: true });
                testImage('--version')
                    .toBuffer((error, buffer) => {
                        if (error) {
                            console.log('ImageMagick not available:', error.message);
                            resolve(false);
                        } else {
                            const output = buffer.toString();
                            const available = output.includes('ImageMagick');
                            console.log('ImageMagick available:', available);
                            resolve(available);
                        }
                    });
            } catch (error) {
                console.log('ImageMagick check failed:', error.message);
                resolve(false);
            }
        });
    }
}

module.exports = ImageProcessor;