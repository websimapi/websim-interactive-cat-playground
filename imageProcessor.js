// This module handles image processing to make white backgrounds transparent

// Helper function to check if a color is close to white
function isCloseToWhite(r, g, b, threshold = 220) {
    return r > threshold && g > threshold && b > threshold;
}

// Process an image to make white background transparent
export async function makeWhiteTransparent(imageUrl) {
    try {
        // Create a canvas to manipulate the image
        const img = new Image();
        return new Promise((resolve, reject) => {
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                
                // Draw the image on canvas
                ctx.drawImage(img, 0, 0);
                
                // Get image data to manipulate pixels
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const data = imageData.data;
                
                // Loop through each pixel to detect and make white transparent
                for (let i = 0; i < data.length; i += 4) {
                    const r = data[i];
                    const g = data[i + 1];
                    const b = data[i + 2];
                    
                    // Make white-ish pixels transparent with some edge detection
                    if (isCloseToWhite(r, g, b)) {
                        // Check surrounding pixels for edge detection
                        const isEdge = isBorderPixel(data, i, canvas.width, canvas.height);
                        
                        // Set alpha channel (transparency)
                        data[i + 3] = isEdge ? 255 : 0;
                    }
                }
                
                // Put modified image data back on canvas
                ctx.putImageData(imageData, 0, 0);
                
                // Return the transparent background image
                resolve(canvas.toDataURL('image/png'));
            };
            
            img.onerror = () => {
                reject(new Error('Failed to load image'));
            };
            
            img.crossOrigin = 'Anonymous';
            img.src = imageUrl;
        });
    } catch (error) {
        console.error('Error processing image:', error);
        return imageUrl; // Return original if processing fails
    }
}

// Helper function to detect if a pixel is at the border between white and non-white
function isBorderPixel(data, index, width, height) {
    const pixelIndex = index / 4;
    const x = pixelIndex % width;
    const y = Math.floor(pixelIndex / width);
    
    // Check if we're too close to the edge of the image
    if (x <= 1 || y <= 1 || x >= width - 2 || y >= height - 2) {
        return false;
    }
    
    // Check surrounding pixels (in a 3x3 grid)
    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue; // Skip the center pixel
            
            const nx = x + dx;
            const ny = y + dy;
            const nIndex = (ny * width + nx) * 4;
            
            const r = data[nIndex];
            const g = data[nIndex + 1];
            const b = data[nIndex + 2];
            
            // If a neighboring pixel is not white, this might be an edge
            if (!isCloseToWhite(r, g, b, 200)) {
                return true;
            }
        }
    }
    
    return false;
}

