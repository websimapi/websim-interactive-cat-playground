import { makeWhiteTransparent } from './imageProcessor.js';
import config from './config.js';

// Generate a cat image via the AI API with transparent background
export async function generateCat() {
    try {
        // Get a random cat prompt from config
        const randomPrompt = config.catPrompts[Math.floor(Math.random() * config.catPrompts.length)];
        const seed = Math.floor(Math.random() * 1000); // Random seed for variety
        
        // Generate the cat image with AI
        const result = await websim.imageGen({
            prompt: randomPrompt,
            aspect_ratio: "1:1",
            seed: seed
        });
        
        // Process the image to make white background transparent
        const transparentCatUrl = await makeWhiteTransparent(result.url);
        
        return {
            imageUrl: transparentCatUrl,
            prompt: randomPrompt,
            seed: seed
        };
    } catch (error) {
        console.error('Error generating cat:', error);
        // Return a fallback SVG cat if generation fails
        return {
            imageUrl: createFallbackCatSvg(),
            prompt: "fallback cat svg",
            seed: 0
        };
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