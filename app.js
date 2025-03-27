import config from './config.js';
import { generateCat } from './catGenerator.js';

// Global variables
let cats = [];
let isLoading = true;

// Initialize the application
async function init() {
    showLoading(true);
    
    try {
        // Check if we need to regenerate cats or load from localStorage
        if (needToRegenerateCats()) {
            await generateCats();
        } else {
            await loadCatsFromStorage();
        }
        
        // Set up event listeners
        setupEventListeners();
        
        // Start cat movements
        startCatMovements();
        
        updateAdoptionInfo();
        showLoading(false);
    } catch (error) {
        console.error('Initialization error:', error);
        showLoading(false);
    }
}

// Load cats from localStorage
async function loadCatsFromStorage() {
    try {
        const scene = document.getElementById('scene');
        const sceneWidth = scene.clientWidth;
        const sceneHeight = scene.clientHeight;
        
        // Clear existing cats
        scene.querySelectorAll('.cat').forEach(el => el.remove());
        cats = [];
        
        // Get saved cat data
        const savedCatData = JSON.parse(localStorage.getItem('adoptionCats') || '[]');
        const catImageData = JSON.parse(localStorage.getItem('catImageData') || '{}');
        
        if (savedCatData.length === 0) {
            // No saved cats, generate new ones
            await generateCats();
            return;
        }
        
        // Load each cat
        const catPromises = savedCatData.map(async (catData) => {
            const timestamp = catData.timestamp;
            const catImageUrl = catImageData[timestamp];
            
            if (!catImageUrl) {
                // If image not found, generate a new cat
                return createCat(scene, sceneWidth, sceneHeight, timestamp);
            }
            
            // Create cat DOM element
            const catElement = document.createElement('div');
            catElement.className = 'cat';
            
            // Random cat size within configured range
            const width = Math.floor(Math.random() * (config.catMaxWidth - config.catMinWidth) + config.catMinWidth);
            catElement.style.width = `${width}px`;
            
            // Random position in the scene with padding
            const padding = config.sceneBoundaryPadding;
            const left = Math.floor(Math.random() * (sceneWidth - width - 2 * padding) + padding);
            const top = Math.floor(Math.random() * (sceneHeight - width - 2 * padding) + padding);
            
            catElement.style.left = `${left}px`;
            catElement.style.top = `${top}px`;
            
            // Store the cat's creation timestamp
            catElement.setAttribute('data-timestamp', timestamp);
            
            // Create image element
            const img = document.createElement('img');
            img.src = catImageUrl;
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
        });
        
        cats = await Promise.all(catPromises);
    } catch (error) {
        console.error('Error loading cats from storage:', error);
        // Fallback to generating new cats
        await generateCats();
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
    
    // Generate the cats
    const catPromises = [];
    const catSaveData = [];
    
    for (let i = 0; i < config.numberOfCats; i++) {
        const timestamp = Date.now() + i; // Ensure unique timestamps
        const catPromise = createCat(scene, sceneWidth, sceneHeight, timestamp);
        catPromises.push(catPromise);
        
        catSaveData.push({
            timestamp: timestamp
        });
    }
    
    // Wait for all cats to be created
    cats = await Promise.all(catPromises);
    
    // Update localStorage with new cat data
    localStorage.setItem('adoptionCats', JSON.stringify(catSaveData));
    localStorage.setItem('catsLastGenerated', Date.now().toString());
}

// Create a single cat element
async function createCat(scene, sceneWidth, sceneHeight, timestamp = Date.now()) {
    // Generate cat image
    const catImageUrl = await generateCat();
    
    // Create cat DOM element
    const catElement = document.createElement('div');
    catElement.className = 'cat';
    
    // Random cat size within configured range
    const width = Math.floor(Math.random() * (config.catMaxWidth - config.catMinWidth) + config.catMinWidth);
    catElement.style.width = `${width}px`;
    
    // Random position in the scene with padding
    const padding = config.sceneBoundaryPadding;
    const left = Math.floor(Math.random() * (sceneWidth - width - 2 * padding) + padding);
    const top = Math.floor(Math.random() * (sceneHeight - width - 2 * padding) + padding);
    
    catElement.style.left = `${left}px`;
    catElement.style.top = `${top}px`;
    
    // Store the cat's creation timestamp
    catElement.setAttribute('data-timestamp', timestamp);
    
    // Create image element
    const img = document.createElement('img');
    img.src = catImageUrl;
    img.alt = 'Cat';
    catElement.appendChild(img);
    
    // Add to the scene
    scene.appendChild(catElement);
    
    // Save cat image data to localStorage
    try {
        const savedCats = JSON.parse(localStorage.getItem('catImageData') || '{}');
        savedCats[timestamp] = catImageUrl;
        localStorage.setItem('catImageData', JSON.stringify(savedCats));
    } catch (e) {
        console.error('Error saving cat image to localStorage:', e);
    }
    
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

// Show or hide loading screen
function showLoading(show) {
    isLoading = show;
    document.getElementById('loading').style.display = show ? 'flex' : 'none';
    document.getElementById('playground').style.display = show ? 'none' : 'block';
}

// Check if cats need to be regenerated based on timestamp
function needToRegenerateCats() {
    const lastGeneration = localStorage.getItem('catsLastGenerated');
    if (!lastGeneration) return true;
    
    const now = Date.now();
    const hoursSinceLastGeneration = (now - parseInt(lastGeneration)) / (1000 * 60 * 60);
    return hoursSinceLastGeneration >= 24;
}

// Update adoption info
function updateAdoptionInfo() {
    const nextRefreshTime = calculateNextRefreshTime();
    const infoElement = document.getElementById('adoption-info');
    
    if (infoElement) {
        infoElement.textContent = `Next cats available: ${nextRefreshTime}`;
    }
}

// Calculate when the next cat refresh will happen
function calculateNextRefreshTime() {
    const lastGeneration = localStorage.getItem('catsLastGenerated');
    if (!lastGeneration) return 'Now';
    
    const generationTime = parseInt(lastGeneration);
    const nextGenerationTime = generationTime + (24 * 60 * 60 * 1000); // 24 hours in ms
    const now = Date.now();
    
    if (nextGenerationTime <= now) return 'Now';
    
    const timeLeft = nextGenerationTime - now;
    const hoursLeft = Math.floor(timeLeft / (60 * 60 * 1000));
    const minutesLeft = Math.floor((timeLeft % (60 * 60 * 1000)) / (60 * 1000));
    
    return `${hoursLeft}h ${minutesLeft}m`;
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
    window.addEventListener('resize', handleResize);
}

// Pet a cat
function petCat(cat) {
    if (cat.state !== 'playing') {
        cat.element.classList.add('pet');
        cat.state = 'idle'; // Stop any movement
        cat.targetX = null;
        cat.targetY = null;
        
        // Show heart animation
        const heart = document.createElement('div');
        heart.className = 'heart';
        heart.innerHTML = '❤️';
        heart.style.left = `${cat.x + cat.width / 2}px`;
        heart.style.top = `${cat.y}px`;
        document.getElementById('scene').appendChild(heart);
        
        // Remove heart after animation
        setTimeout(() => {
            heart.remove();
        }, 1000);
        
        // Remove pet animation class
        setTimeout(() => {
            cat.element.classList.remove('pet');
        }, config.petAnimationDuration);
    }
}

// Handle window resize
function handleResize() {
    // Update all cats' positions to stay within boundaries
    const scene = document.getElementById('scene');
    const sceneWidth = scene.clientWidth;
    const sceneHeight = scene.clientHeight;
    const padding = config.sceneBoundaryPadding;
    
    cats.forEach(cat => {
        // Keep cats within bounds
        cat.x = Math.min(Math.max(cat.x, padding), sceneWidth - cat.width - padding);
        cat.y = Math.min(Math.max(cat.y, padding), sceneHeight - cat.height - padding);
        
        // Update visual position
        cat.element.style.left = `${cat.x}px`;
        cat.element.style.top = `${cat.y}px`;
    });
}

// Start random cat movements
function startCatMovements() {
    // Initial cat positions
    moveCats();
    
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

// Move cats towards their targets
function moveCats() {
    const scene = document.getElementById('scene');
    const sceneWidth = scene.clientWidth;
    const sceneHeight = scene.clientHeight;
    
    cats.forEach(cat => {
        if (cat.targetX !== null && cat.targetY !== null) {
            // Calculate distance to target
            const dx = cat.targetX - cat.x;
            const dy = cat.targetY - cat.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            // If close enough to target, stop movement
            if (distance < 5) {
                cat.vx = 0;
                cat.vy = 0;
                cat.targetX = null;
                cat.targetY = null;
                cat.state = 'idle';
            } else {
                // Move towards target
                cat.vx = (dx / distance) * config.catMovementSpeed;
                cat.vy = (dy / distance) * config.catMovementSpeed;
                
                // Update position
                cat.x += cat.vx;
                cat.y += cat.vy;
                
                // Apply bounce effect if hitting boundaries
                const padding = config.sceneBoundaryPadding;
                
                if (cat.x < padding) {
                    cat.x = padding;
                    cat.vx *= -config.catBounciness;
                } else if (cat.x > sceneWidth - cat.width - padding) {
                    cat.x = sceneWidth - cat.width - padding;
                    cat.vx *= -config.catBounciness;
                }
                
                if (cat.y < padding) {
                    cat.y = padding;
                    cat.vy *= -config.catBounciness;
                } else if (cat.y > sceneHeight - cat.height - padding) {
                    cat.y = sceneHeight - cat.height - padding;
                    cat.vy *= -config.catBounciness;
                }
                
                // Update element position
                cat.element.style.left = `${cat.x}px`;
                cat.element.style.top = `${cat.y}px`;
            }
        }
    });
}

// Animation loop for smooth movements
function animationLoop() {
    if (!isLoading) {
        moveCats();
    }
    requestAnimationFrame(animationLoop);
}

// Set a random destination for a cat
function setRandomCatDestination(cat) {
    const scene = document.getElementById('scene');
    const sceneWidth = scene.clientWidth;
    const sceneHeight = scene.clientHeight;
    const padding = config.sceneBoundaryPadding;
    
    cat.targetX = Math.random() * (sceneWidth - cat.width - 2 * padding) + padding;
    cat.targetY = Math.random() * (sceneHeight - cat.height - 2 * padding) + padding;
    cat.state = 'moving';
}

// Initialize the application when the page loads
window.addEventListener('load', init);

// Update the adoption info periodically
setInterval(() => {
    updateAdoptionInfo();
}, 60000); // Update every minute