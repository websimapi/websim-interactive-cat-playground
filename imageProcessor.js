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
                
                // First pass: Find edges
                const isEdge = new Array(data.length / 4).fill(false);
                for (let i = 0; i < data.length; i += 4) {
                    const r = data[i];
                    const g = data[i + 1];
                    const b = data[i + 2];
                    
                    if (isCloseToWhite(r, g, b)) {
                        // Check surrounding pixels for edge detection
                        if (isBorderPixel(data, i, canvas.width, canvas.height)) {
                            isEdge[i/4] = true;
                        }
                    }
                }
                
                // Second pass: Apply flood fill from the edges inward
                const processed = new Array(data.length / 4).fill(false);
                const queue = [];
                
                // Start with edges around the image
                for (let x = 0; x < canvas.width; x++) {
                    floodFillAdd(queue, processed, x, 0, canvas.width);
                    floodFillAdd(queue, processed, x, canvas.height - 1, canvas.width);
                }
                for (let y = 0; y < canvas.height; y++) {
                    floodFillAdd(queue, processed, 0, y, canvas.width);
                    floodFillAdd(queue, processed, canvas.width - 1, y, canvas.width);
                }
                
                // Flood fill to find outside pixels
                while (queue.length > 0) {
                    const pos = queue.shift();
                    const i = pos * 4;
                    
                    // If this is a white-ish pixel and not an edge, make it transparent
                    const r = data[i];
                    const g = data[i + 1];
                    const b = data[i + 2];
                    
                    if (isCloseToWhite(r, g, b) && !isEdge[pos]) {
                        data[i + 3] = 0; // Make transparent
                        
                        // Add neighboring pixels to queue
                        const x = pos % canvas.width;
                        const y = Math.floor(pos / canvas.width);
                        
                        if (x > 0) floodFillAdd(queue, processed, x - 1, y, canvas.width);
                        if (y > 0) floodFillAdd(queue, processed, x, y - 1, canvas.width);
                        if (x < canvas.width - 1) floodFillAdd(queue, processed, x + 1, y, canvas.width);
                        if (y < canvas.height - 1) floodFillAdd(queue, processed, x, y + 1, canvas.width);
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

// Helper function for flood fill algorithm
function floodFillAdd(queue, processed, x, y, width) {
    const pos = y * width + x;
    if (!processed[pos]) {
        processed[pos] = true;
        queue.push(pos);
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
    
    // Check surrounding pixels (in a 5x5 grid for better edge detection)
    for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
            if (dx === 0 && dy === 0) continue; // Skip the center pixel
            
            const nx = x + dx;
            const ny = y + dy;
            
            // Ensure we're within image bounds
            if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
            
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