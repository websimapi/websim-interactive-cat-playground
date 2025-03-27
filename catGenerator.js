import { makeWhiteTransparent } from './imageProcessor.js';
import config from './config.js';
import { saveCatImageData } from './storageManager.js';

// Generate a cat image via the AI API with transparent background
export async function generateCat(prompt = null, seed = null) {
    try {
        // Get a random cat prompt from config if not provided
        const randomPrompt = prompt || config.catPrompts[Math.floor(Math.random() * config.catPrompts.length)];
        const randomSeed = seed || Math.floor(Math.random() * 1000);
        
        // Generate the cat image with AI
        const result = await websim.imageGen({
            prompt: randomPrompt,
            aspect_ratio: "1:1",
            seed: randomSeed // Use provided seed or random for variety
        });
        
        // Return the original URL and processing params for storage
        return {
            originalUrl: result.url,
            prompt: randomPrompt,
            seed: randomSeed
        };
    } catch (error) {
        console.error('Error generating cat:', error);
        // Return a fallback SVG cat if generation fails
        return {
            originalUrl: createFallbackCatSvg(),
            prompt: "fallback",
            seed: 0
        };
    }
}

// Process the cat image for display (making white background transparent)
export async function processCatImage(imageUrl) {
    try {
        const transparentCatUrl = await makeWhiteTransparent(imageUrl);
        return transparentCatUrl;
    } catch (error) {
        console.error('Error processing cat image:', error);
        return imageUrl; // Return original if processing fails
    }
}

// Create a fallback SVG cat in case the API call fails
function createFallbackCatSvg() {
    const colors = ['orange', 'gray', 'brown', 'black'];
    const color = colors[Math.floor(Math.random() * colors.length)];
    
    const svgCat = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
        <ellipse cx="100" cy="120" rx="70" ry="50" fill="${color}" />
        <circle cx="70" cy="90" r="15" fill="${color}" />
        <circle cx="130" cy="90" r="15" fill="${color}" />
        <circle cx="70" cy="95" r="5" fill="white" />
        <circle cx="130" cy="95" r="5" fill="white" />
        <ellipse cx="100" cy="110" rx="10" ry="5" fill="pink" />
        <path d="M90,140 Q100,150 110,140" stroke="black" stroke-width="2" fill="none" />
        <path d="M50,70 L70,90" stroke="${color}" stroke-width="6" fill="none" />
        <path d="M150,70 L130,90" stroke="${color}" stroke-width="6" fill="none" />
    </svg>`;
    
    return svgCat;
}