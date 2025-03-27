import config from './config.js';
import { generateCat } from './catGenerator.js';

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

// Show or hide loading screen
function showLoading(show) {
    isLoading = show;
    document.getElementById('loading').style.display = show ? 'flex' : 'none';
    document.getElementById('playground').style.display = show ? 'none' : 'block';
}

// Generate cats and add them to the scene
async function generateCats() {
    const scene = document.getElementById('scene');
    const sceneWidth = scene.clientWidth;
    const sceneHeight = scene.clientHeight;
    
    // Clear existing cats
    scene.querySelectorAll('.cat').forEach(el => el.remove());
    cats = [];
    
    // Load existing cats from localStorage or generate new ones
    const savedCats = JSON.parse(localStorage.getItem('adoptionCats') || '[]');
    const catImageData = JSON.parse(localStorage.getItem('catImageData') || '{}');
    const now = Date.now();
    const catPromises = [];
    
    // Filter out cats older than 24 hours
    const validCats = savedCats.filter(cat => {
        return (now - cat.timestamp) < (24 * 60 * 60 * 1000); // Less than 24 hours old
    });
    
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
        validCats.push({
            timestamp: timestamp,
            prompt: prompt,
            seed: seed
        });
    }
    
    // Update localStorage with current cat data
    localStorage.setItem('adoptionCats', JSON.stringify(validCats));
    
    // Save last generation time only if we generated new cats
    if (catsToGenerate > 0) {
        localStorage.setItem('catsLastGenerated', now.toString());
    }
    
    cats = await Promise.all(catPromises);
}

// Restore a cat from saved data
async function restoreCat(scene, containerWidth, containerHeight, timestamp, imageUrl) {
    // Create cat DOM element
    const catElement = document.createElement('div');
    catElement.className = 'cat';
    
    // Random cat size within configured range
    const width = Math.floor(Math.random() * (config.catMaxWidth - config.catMinWidth) + config.catMinWidth);
    catElement.style.width = `${width}px`;
    
    // Random position in the scene with padding
    const padding = config.sceneBoundaryPadding;
    const left = Math.floor(Math.random() * (containerWidth - width - 2 * padding) + padding);
    const top = Math.floor(Math.random() * (containerHeight - width - 2 * padding) + padding);
    
    catElement.style.left = `${left}px`;
    catElement.style.top = `${top}px`;
    
    // Store the cat's creation timestamp
    catElement.setAttribute('data-timestamp', timestamp);
    
    // Create image element
    const img = document.createElement('img');
    img.src = imageUrl;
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
    const catImageUrl = await generateCat(catPrompt, catSeed);
    
    // Create cat DOM element
    const catElement = document.createElement('div');
    catElement.className = 'cat';
    
    // Random cat size within configured range
    const width = Math.floor(Math.random() * (config.catMaxWidth - config.catMinWidth) + config.catMinWidth);
    catElement.style.width = `${width}px`;
    
    // Random position in the scene with padding
    const padding = config.sceneBoundaryPadding;
    const left = Math.floor(Math.random() * (containerWidth - width - 2 * padding) + padding);
    const top = Math.floor(Math.random() * (containerHeight - width - 2 * padding) + padding);
    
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
        lastMoveTime: Date.now(),
        prompt: catPrompt,
        seed: catSeed
    };
}

// Check if cats need to be regenerated based on timestamp
function needToRegenerateCats() {
    // This function is no longer used as we now check timestamps per cat
    return false;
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
    
    // Admin menu key press
    document.addEventListener('keydown', (e) => {
        if (e.key === '`' || e.key === '~') {
            toggleAdminMenu();
        }
    });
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

// Initialize admin menu
function initAdminMenu() {
    // Create admin menu if it doesn't exist
    if (!document.getElementById('admin-menu')) {
        const adminMenu = document.createElement('div');
        adminMenu.id = 'admin-menu';
        adminMenu.innerHTML = `
            <h2>Admin Menu - LocalStorage Management</h2>
            <div class="controls">
                <button id="refresh-storage">Refresh Data</button>
                <button id="clear-storage">Clear All Data</button>
                <button id="download-storage">Download Data</button>
                <div class="file-input-wrapper">
                    <button>Import Data</button>
                    <input type="file" id="import-storage" accept=".json">
                </div>
                <button id="close-admin">Close</button>
            </div>
            <div id="storage-data"></div>
        `;
        document.body.appendChild(adminMenu);
        
        // Add event listeners for admin menu buttons
        document.getElementById('refresh-storage').addEventListener('click', refreshStorageData);
        document.getElementById('clear-storage').addEventListener('click', clearStorageData);
        document.getElementById('download-storage').addEventListener('click', downloadStorageData);
        document.getElementById('import-storage').addEventListener('change', importStorageData);
        document.getElementById('close-admin').addEventListener('click', toggleAdminMenu);
        
        // Initial refresh of data
        refreshStorageData();
    }
}

// Toggle admin menu visibility
function toggleAdminMenu() {
    const adminMenu = document.getElementById('admin-menu');
    if (adminMenu.style.display === 'block') {
        adminMenu.style.display = 'none';
    } else {
        refreshStorageData();
        adminMenu.style.display = 'block';
    }
}

// Refresh localStorage data display
function refreshStorageData() {
    const storageData = document.getElementById('storage-data');
    let content = '';
    
    // Display all localStorage items
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        let value = localStorage.getItem(key);
        
        // Try to parse and format JSON data
        try {
            const parsedValue = JSON.parse(value);
            value = JSON.stringify(parsedValue, null, 2);
        } catch (e) {
            // Keep as is if not JSON
        }
        
        content += `<strong>${key}</strong>:\n${value}\n\n`;
    }
    
    if (content === '') {
        content = 'No data found in localStorage.';
    }
    
    storageData.innerHTML = content;
}

// Clear all localStorage data
function clearStorageData() {
    if (confirm('Are you sure you want to clear all localStorage data? This will reset the cat adoption agency.')) {
        localStorage.clear();
        refreshStorageData();
        alert('All data cleared. Reload the page to generate new cats.');
    }
}

// Download localStorage data as JSON file
function downloadStorageData() {
    const storageData = {};
    
    // Collect all localStorage items
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        let value = localStorage.getItem(key);
        
        // Try to parse JSON data
        try {
            value = JSON.parse(value);
        } catch (e) {
            // Keep as string if not JSON
        }
        
        storageData[key] = value;
    }
    
    // Create and download the JSON file
    const dataStr = JSON.stringify(storageData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportName = 'cat-adoption-data-' + new Date().toISOString().slice(0, 10) + '.json';
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportName);
    linkElement.click();
}

// Import localStorage data from JSON file
function importStorageData(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            
            if (confirm('This will overwrite any existing data. Continue?')) {
                // Clear current data
                localStorage.clear();
                
                // Import new data
                for (const key in data) {
                    const value = typeof data[key] === 'object' 
                        ? JSON.stringify(data[key]) 
                        : data[key];
                    localStorage.setItem(key, value);
                }
                
                refreshStorageData();
                alert('Data imported successfully. Reload the page to see changes.');
            }
        } catch (error) {
            alert('Error importing data: ' + error.message);
        }
    };
    reader.readAsText(file);
}

// Initialize the application when the page loads
window.addEventListener('load', init);

// Update the adoption info periodically
setInterval(() => {
    updateAdoptionInfo();
}, 60000); // Update every minute