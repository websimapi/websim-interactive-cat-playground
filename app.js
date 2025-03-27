import config from './config.js';
import { generateCat, processCatImage } from './catGenerator.js';
import { showLoading, updateAdoptionInfo, initAdminMenu, toggleAdminMenu } from './uiManager.js';
import { getCatInfo, saveCatInfo, getCatImageData, updateLastGenerationTime, saveCatImageData } from './storageManager.js';
import { petCat, setRandomCatDestination, moveCats, handleCatsResize } from './catAnimationManager.js';

// Global variables
let cats = [];
let isLoading = true;

// Initialize the application
async function init() {
    showLoading(true);
    
    try {
        // Generate cats
        await generateCats();
        
        // Set up event listeners
        setupEventListeners();
        
        // Start cat movements
        startCatMovements();
        
        // Initialize the admin menu
        initAdminMenu();
        
        showLoading(false);
    } catch (error) {
        console.error('Initialization error:', error);
        showLoading(false);
    }
}

// Generate cats and add them to the scene
async function generateCats() {
    const scene = document.getElementById('scene');
    const sceneWidth = scene.clientWidth;
    const sceneHeight = scene.clientHeight;
    
    // Clear existing cats
    scene.querySelectorAll('.cat').forEach(el => el.remove());
    cats = [];
    
    // Load existing cats from localStorage
    const validCats = getCatInfo();
    const catImageData = getCatImageData();
    const now = Date.now();
    const catPromises = [];
    
    // Determine how many new cats we need
    const catsToGenerate = config.numberOfCats - validCats.length;
    
    // Add existing valid cats
    for (const cat of validCats) {
        if (catImageData[cat.timestamp]) {
            const catPromise = restoreCat(scene, sceneWidth, sceneHeight, cat.timestamp, catImageData[cat.timestamp]);
            catPromises.push(catPromise);
        }
    }
    
    // Generate new cats if needed
    for (let i = 0; i < catsToGenerate; i++) {
        const timestamp = now + i; // Ensure unique timestamps
        const promptIndex = Math.floor(Math.random() * config.catPrompts.length);
        const prompt = config.catPrompts[promptIndex];
        const seed = Math.floor(Math.random() * 1000);
        
        const catPromise = createCat(scene, sceneWidth, sceneHeight, timestamp, prompt, seed);
        catPromises.push(catPromise);
        
        // Add to savedCats array
        saveCatInfo({
            timestamp: timestamp,
            prompt: prompt,
            seed: seed
        });
    }
    
    // Update last generation time only if we generated new cats
    if (catsToGenerate > 0) {
        updateLastGenerationTime();
    }
    
    cats = await Promise.all(catPromises);
}

// Restore a cat from saved data
async function restoreCat(scene, containerWidth, containerHeight, timestamp, imageData) {
    // Create cat DOM element
    const catElement = document.createElement('div');
    catElement.className = 'cat';
    
    // Random cat size within configured range
    const width = Math.floor(Math.random() * (config.catMaxWidth - config.catMinWidth) + config.catMinWidth);
    catElement.style.width = `${width}px`;
    
    // Position in the bottom 1/3 of the screen with padding
    const padding = config.sceneBoundaryPadding;
    const left = Math.floor(Math.random() * (containerWidth - width - 2 * padding) + padding);
    const bottomThird = containerHeight * 2 / 3; // Start of bottom third
    const top = Math.floor(Math.random() * (containerHeight - bottomThird - width - padding) + bottomThird);
    
    catElement.style.left = `${left}px`;
    catElement.style.top = `${top}px`;
    
    // Store the cat's creation timestamp
    catElement.setAttribute('data-timestamp', timestamp);
    
    // Create image element
    const img = document.createElement('img');
    
    // Process the image to make background transparent
    try {
        const processedImageUrl = await processCatImage(imageData.url);
        img.src = processedImageUrl;
    } catch (error) {
        console.error('Error processing saved image:', error);
        img.src = imageData.url; // Fallback to original URL
    }
    
    img.alt = 'Cat';
    catElement.appendChild(img);
    
    // Add to the scene
    scene.appendChild(catElement);
    
    // Return cat data
    return {
        element: catElement,
        width: width,
        height: width,
        x: left,
        y: top,
        vx: 0,
        vy: 0,
        state: 'idle',
        timestamp: timestamp,
        targetX: null,
        targetY: null,
        lastMoveTime: Date.now()
    };
}

// Create a single cat element with specific prompt and seed
async function createCat(scene, containerWidth, containerHeight, timestamp = Date.now(), prompt = null, seed = null) {
    // Use provided prompt and seed or get random ones
    const catPrompt = prompt || config.catPrompts[Math.floor(Math.random() * config.catPrompts.length)];
    const catSeed = seed || Math.floor(Math.random() * 1000);
    
    // Generate cat image
    const catData = await generateCat(catPrompt, catSeed);
    
    // Create cat DOM element
    const catElement = document.createElement('div');
    catElement.className = 'cat';
    
    // Random cat size within configured range
    const width = Math.floor(Math.random() * (config.catMaxWidth - config.catMinWidth) + config.catMinWidth);
    catElement.style.width = `${width}px`;
    
    // Position in the bottom 1/3 of the screen with padding
    const padding = config.sceneBoundaryPadding;
    const left = Math.floor(Math.random() * (containerWidth - width - 2 * padding) + padding);
    const bottomThird = containerHeight * 2 / 3; // Start of bottom third
    const top = Math.floor(Math.random() * (containerHeight - bottomThird - width - padding) + bottomThird);
    
    catElement.style.left = `${left}px`;
    catElement.style.top = `${top}px`;
    
    // Store the cat's creation timestamp
    catElement.setAttribute('data-timestamp', timestamp);
    
    // Create image element
    const img = document.createElement('img');
    
    // Process the image to make background transparent
    try {
        const processedImageUrl = await processCatImage(catData.originalUrl);
        img.src = processedImageUrl;
    } catch (error) {
        console.error('Error processing new image:', error);
        img.src = catData.originalUrl; // Fallback to original URL
    }
    
    img.alt = 'Cat';
    catElement.appendChild(img);
    
    // Add to the scene
    scene.appendChild(catElement);
    
    // Save cat image data to localStorage (store websim URL, not base64)
    saveCatImageData(timestamp, catData.originalUrl, {
        prompt: catData.prompt,
        seed: catData.seed
    });
    
    // Return cat data
    return {
        element: catElement,
        width: width,
        height: width,
        x: left,
        y: top,
        vx: 0,
        vy: 0,
        state: 'idle',
        timestamp: timestamp,
        targetX: null,
        targetY: null,
        lastMoveTime: Date.now(),
        prompt: catData.prompt,
        seed: catData.seed
    };
}

// Set up event listeners
function setupEventListeners() {
    // Cat interaction - pet cats on click
    cats.forEach(cat => {
        cat.element.addEventListener('click', () => {
            petCat(cat);
        });
    });
    
    // Window resize
    window.addEventListener('resize', () => handleCatsResize(cats));
    
    // Admin menu key press
    document.addEventListener('keydown', (e) => {
        if (e.key === '`' || e.key === '~') {
            toggleAdminMenu();
        }
    });
}

// Start random cat movements
function startCatMovements() {
    // Initial cat positions
    moveCats(cats);
    
    // Set up intervals for random movements
    setInterval(() => {
        cats.forEach(cat => {
            // Only move cats that are in idle state
            if (cat.state === 'idle' && Math.random() > 0.5) {
                setRandomCatDestination(cat);
            }
        });
    }, config.catMovementInterval);
    
    // Animation loop for smooth movements
    requestAnimationFrame(animationLoop);
}

// Animation loop for smooth movements
function animationLoop() {
    if (!isLoading) {
        moveCats(cats);
    }
    requestAnimationFrame(animationLoop);
}

// Initialize the application when the page loads
window.addEventListener('load', init);

// Update the adoption info periodically
setInterval(() => {
    updateAdoptionInfo();
}, 60000); // Update every minute