import config from './config.js';
import { generateCat } from './catGenerator.js';

// Global variables
let cats = [];
let toys = [];
let isLoading = true;
let adoptedCats = [];

// Initialize the application
async function init() {
    showLoading(true);
    
    try {
        // Load or generate cats
        await loadOrGenerateCats();
        
        // Set up event listeners
        setupEventListeners();
        
        // Start cat movements
        startCatMovements();
        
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

// Check if cats need to be regenerated based on timestamp
function needToRegenerateCats() {
    const lastGeneration = localStorage.getItem('catsLastGenerated');
    if (!lastGeneration) return true;
    
    const now = Date.now();
    const hoursSinceLastGeneration = (now - parseInt(lastGeneration)) / (1000 * 60 * 60);
    return hoursSinceLastGeneration >= 24;
}

// Load cats from localStorage or generate new ones
async function loadOrGenerateCats() {
    const scene = document.getElementById('scene');
    
    // Check if we need to regenerate cats
    if (needToRegenerateCats()) {
        console.log('Generating new cats for adoption');
        localStorage.removeItem('adoptionCats');
        await generateCats();
        localStorage.setItem('catsLastGenerated', Date.now().toString());
    } else {
        // Try to load cats from localStorage
        const savedCats = localStorage.getItem('adoptionCats');
        if (savedCats) {
            const catData = JSON.parse(savedCats);
            for (const cat of catData) {
                await createCatFromSaved(cat, scene);
            }
        } else {
            // If no saved cats, generate new ones
            await generateCats();
            localStorage.setItem('catsLastGenerated', Date.now().toString());
        }
    }
    
    // Update the adoption info
    updateAdoptionInfo();
}

// Generate cats and add them to the scene
async function generateCats() {
    const scene = document.getElementById('scene');
    const sceneWidth = scene.clientWidth;
    const sceneHeight = scene.clientHeight;
    
    // Clear existing cats
    scene.querySelectorAll('.cat').forEach(el => el.remove());
    cats = [];
    
    // Get the adoption pin area dimensions
    const adoptionPin = document.getElementById('adoption-pin');
    const pinWidth = adoptionPin.clientWidth;
    const pinHeight = adoptionPin.clientHeight;
    
    // Generate the cats within the pin
    const catPromises = [];
    const catSaveData = [];
    
    for (let i = 0; i < config.numberOfCats; i++) {
        const timestamp = Date.now() + i; // Ensure unique timestamps
        const catPromise = createCat(scene, pinWidth, pinHeight, timestamp, true);
        catPromises.push(catPromise);
        
        catSaveData.push({
            timestamp: timestamp,
            position: i
        });
    }
    
    // Update localStorage with new cat data
    localStorage.setItem('adoptionCats', JSON.stringify(catSaveData));
    
    cats = await Promise.all(catPromises);
}

// Create a single cat element
async function createCat(scene, containerWidth, containerHeight, timestamp = Date.now(), inAdoptionPin = false) {
    // Generate cat image
    const catImageUrl = await generateCat();
    
    // Create cat DOM element
    const catElement = document.createElement('div');
    catElement.className = 'cat';
    
    catElement.style.transform = '';
    
    // Random cat size within configured range
    const width = Math.floor(Math.random() * (config.catMaxWidth - config.catMinWidth) + config.catMinWidth);
    catElement.style.width = `${width}px`;
    
    // Position the cat
    let left, top;
    if (inAdoptionPin) {
        // Calculate position within the adoption pin with proper boundaries
        const pinElement = document.getElementById('adoption-pin');
        const pinRect = pinElement.getBoundingClientRect();
        const sceneRect = scene.getBoundingClientRect();
        
        // Adjust to account for pin's wall and floor decorative elements
        const effectivePinTop = pinRect.top - sceneRect.top + 20; // Adjust for pin header
        const effectivePinLeft = pinRect.left - sceneRect.left + 10; // Add some padding
        const effectivePinWidth = pinRect.width - 20; // Reduce width for padding
        const effectivePinHeight = pinRect.height - 30; // Reduce height for floor and padding
        
        // Position relative to the pin ensuring cat is fully inside effective boundaries
        const availableWidth = effectivePinWidth - width;
        const availableHeight = effectivePinHeight - width;
        
        left = effectivePinLeft + Math.floor(Math.random() * availableWidth);
        top = effectivePinTop + Math.floor(Math.random() * availableHeight);
    } else {
        // Random position in the scene
        left = Math.floor(Math.random() * (containerWidth - width));
        top = Math.floor(Math.random() * (containerHeight - width - 100));
    }
    
    catElement.style.left = `${left}px`;
    catElement.style.top = `${top}px`;
    
    // Store the cat's creation timestamp
    catElement.setAttribute('data-timestamp', timestamp);
    
    // Create image element
    const img = document.createElement('img');
    img.src = catImageUrl;
    img.alt = 'Cat';
    catElement.appendChild(img);
    
    // Add adoption badge if in pin
    if (inAdoptionPin) {
        const badge = document.createElement('div');
        badge.className = 'adoption-badge';
        badge.innerHTML = 'Adopt me!';
        catElement.appendChild(badge);
    }
    
    // Add to the scene
    scene.appendChild(catElement);
    
    // Save cat image data to localStorage
    if (inAdoptionPin) {
        try {
            const savedCats = JSON.parse(localStorage.getItem('catImageData') || '{}');
            savedCats[timestamp] = catImageUrl;
            localStorage.setItem('catImageData', JSON.stringify(savedCats));
        } catch (e) {
            console.error('Error saving cat image to localStorage:', e);
        }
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
        interestLevel: Math.random(),
        inAdoptionPin: inAdoptionPin
    };
}

// Create a cat from saved data
async function createCatFromSaved(savedCat, scene) {
    // Get the adoption pin dimensions
    const adoptionPin = document.getElementById('adoption-pin');
    const pinRect = adoptionPin.getBoundingClientRect();
    const sceneRect = scene.getBoundingClientRect();
    
    // Try to get saved image data from localStorage
    let catImageUrl;
    try {
        const savedImages = JSON.parse(localStorage.getItem('catImageData') || '{}');
        catImageUrl = savedImages[savedCat.timestamp];
    } catch (e) {
        console.error('Error retrieving cat image from localStorage:', e);
    }
    
    // If we couldn't get a saved image, generate a new one
    if (!catImageUrl) {
        return createCat(scene, pinRect.width, pinRect.height, savedCat.timestamp, true);
    }
    
    // Create the cat using the saved image
    const catData = {
        timestamp: savedCat.timestamp,
        position: savedCat.position
    };
    
    // Calculate position within the adoption pin - using proper pin boundaries
    const pinElement = document.getElementById('adoption-pin');
    const pinRect = pinElement.getBoundingClientRect();
    const sceneRect = scene.getBoundingClientRect();
    
    // Adjust to account for pin's wall and floor decorative elements
    const effectivePinTop = pinRect.top - sceneRect.top + 20; // Adjust for pin header
    const effectivePinLeft = pinRect.left - sceneRect.left + 10; // Add some padding
    
    // Position the cat within the adoption pin based on its position
    const catElement = document.createElement('div');
    catElement.className = 'cat';
    
    catElement.style.transform = '';
    
    // Random cat size within configured range
    const width = Math.floor(Math.random() * (config.catMaxWidth - config.catMinWidth) + config.catMinWidth);
    catElement.style.width = `${width}px`;
    
    // Calculate position within the adoption pin with better spacing
    // Adjust to account for pin's wall and floor decorative elements
    const effectivePinWidth = pinRect.width - 20; // Reduce width for padding
    const effectivePinHeight = pinRect.height - 30; // Reduce height for floor and padding
    
    // Position based on the cat's position index for better spacing
    const totalCats = config.numberOfCats;
    
    // Create a grid with more spacing between cats
    const columns = Math.ceil(Math.sqrt(totalCats));
    const rows = Math.ceil(totalCats / columns);
    
    const cellWidth = (effectivePinWidth - width) / columns;
    const cellHeight = (effectivePinHeight - width) / rows;
    
    const column = savedCat.position % columns;
    const row = Math.floor(savedCat.position / columns);
    
    // Position cats in a grid pattern with better spacing within the effective pin area
    let left = effectivePinLeft + (cellWidth * column) + (cellWidth - width) / 2;
    let top = effectivePinTop + (cellHeight * row) + (cellHeight - width) / 2;
    
    // Add some randomness to positions but keep them in their cells
    left += (Math.random() - 0.5) * cellWidth * 0.3;
    top += (Math.random() - 0.5) * cellHeight * 0.3;
    
    // Make sure cats don't go outside the pin boundaries
    left = Math.max(effectivePinLeft, Math.min(effectivePinLeft + effectivePinWidth - width, left));
    top = Math.max(effectivePinTop, Math.min(effectivePinTop + effectivePinHeight - width, top));
    
    catElement.style.left = `${left}px`;
    catElement.style.top = `${top}px`;
    
    // Store the cat's creation timestamp
    catElement.setAttribute('data-timestamp', savedCat.timestamp);
    
    // Create image element
    const img = document.createElement('img');
    img.src = catImageUrl;
    img.alt = 'Cat';
    catElement.appendChild(img);
    
    // Add adoption badge
    const badge = document.createElement('div');
    badge.className = 'adoption-badge';
    badge.innerHTML = 'Adopt me!';
    catElement.appendChild(badge);
    
    // Add to the scene
    scene.appendChild(catElement);
    
    // Add to cats array
    const cat = {
        element: catElement,
        width: width,
        height: width,
        x: left,
        y: top,
        vx: 0,
        vy: 0,
        state: 'idle',
        timestamp: savedCat.timestamp,
        targetX: null,
        targetY: null,
        lastMoveTime: Date.now(),
        interestLevel: Math.random(),
        inAdoptionPin: true
    };
    
    cats.push(cat);
    return cat;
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
    // Cat interaction
    cats.forEach(cat => {
        cat.element.addEventListener('click', () => {
            if (cat.inAdoptionPin) {
                adoptCat(cat);
            } else {
                petCat(cat);
            }
        });
    });
    
    // Toy drag and drop functionality
    const toys = document.querySelectorAll('.toy');
    toys.forEach(toy => {
        toy.addEventListener('dragstart', handleToyDragStart);
        toy.addEventListener('dragend', handleToyDragEnd);
    });
    
    const scene = document.getElementById('scene');
    scene.addEventListener('dragover', handleSceneDragOver);
    scene.addEventListener('drop', handleSceneDrop);
    
    // Window resize
    window.addEventListener('resize', handleResize);
    
    // Adoption related buttons
    document.getElementById('refresh-cats-btn').addEventListener('click', refreshCats);
}

// Adopt a cat
function adoptCat(cat) {
    if (!cat.inAdoptionPin) return;
    
    // Create adoption confirmation
    const confirmation = document.createElement('div');
    confirmation.className = 'adoption-confirmation';
    confirmation.innerHTML = `
        <h3>Adopt this cat?</h3>
        <p>This cat will be yours to take home!</p>
        <button id="confirm-adopt">Yes, adopt!</button>
        <button id="cancel-adopt">Cancel</button>
    `;
    
    document.body.appendChild(confirmation);
    
    // Handle confirmation buttons
    document.getElementById('confirm-adopt').addEventListener('click', () => {
        // Remove from adoption pin
        cat.inAdoptionPin = false;
        cat.element.classList.add('adopted');
        
        // Remove adoption badge
        const badge = cat.element.querySelector('.adoption-badge');
        if (badge) badge.remove();
        
        // Add adopted badge
        const adoptedBadge = document.createElement('div');
        adoptedBadge.className = 'adopted-badge';
        adoptedBadge.innerHTML = 'Adopted';
        cat.element.appendChild(adoptedBadge);
        
        // Update local storage
        updateAdoptedCatsStorage(cat);
        
        // Allow it to move around the room
        setRandomCatDestination(cat);
        
        // Remove confirmation dialog
        confirmation.remove();
        
        // Show success message
        showAdoptionSuccess();
    });
    
    document.getElementById('cancel-adopt').addEventListener('click', () => {
        confirmation.remove();
    });
}

// Update the adopted cats in localStorage
function updateAdoptedCatsStorage(cat) {
    try {
        // Get current adopted cats
        const adopted = JSON.parse(localStorage.getItem('adoptedCats') || '[]');
        
        // Add this cat
        adopted.push({
            timestamp: cat.timestamp,
            adoptedAt: Date.now()
        });
        
        // Save back to localStorage
        localStorage.setItem('adoptedCats', JSON.stringify(adopted));
        
        // Update adoption cats list
        const currentAdoptionCats = JSON.parse(localStorage.getItem('adoptionCats') || '[]');
        const updatedAdoptionCats = currentAdoptionCats.filter(c => c.timestamp !== cat.timestamp);
        localStorage.setItem('adoptionCats', JSON.stringify(updatedAdoptionCats));
    } catch (e) {
        console.error('Error updating adopted cats storage:', e);
    }
}

// Show adoption success message
function showAdoptionSuccess() {
    const message = document.createElement('div');
    message.className = 'adoption-message';
    message.innerHTML = `
        <h3>Congratulations!</h3>
        <p>You've successfully adopted a new furry friend!</p>
    `;
    
    document.body.appendChild(message);
    
    // Remove after a few seconds
    setTimeout(() => {
        message.classList.add('fade-out');
        setTimeout(() => message.remove(), 1000);
    }, 3000);
}

// Refresh cats in the adoption pin
async function refreshCats() {
    // Check if enough time has passed
    if (!needToRegenerateCats()) {
        const message = document.createElement('div');
        message.className = 'error-message';
        message.innerHTML = `
            <h3>Too Soon!</h3>
            <p>New cats will be available in ${calculateNextRefreshTime()}</p>
        `;
        
        document.body.appendChild(message);
        
        // Remove after a few seconds
        setTimeout(() => {
            message.classList.add('fade-out');
            setTimeout(() => message.remove(), 1000);
        }, 3000);
        
        return;
    }
    
    // Show loading screen
    showLoading(true);
    
    // Remove current cats from the adoption pin
    cats = cats.filter(cat => !cat.inAdoptionPin);
    document.querySelectorAll('.cat:not(.adopted)').forEach(el => el.remove());
    
    // Generate new cats
    localStorage.removeItem('adoptionCats');
    await generateCats();
    localStorage.setItem('catsLastGenerated', Date.now().toString());
    
    // Update adoption info
    updateAdoptionInfo();
    
    // Hide loading screen
    showLoading(false);
}

// Pet a cat (for adopted cats)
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

// Toy drag handlers
function handleToyDragStart(e) {
    e.dataTransfer.setData('text/plain', e.target.getAttribute('data-toy'));
    e.target.classList.add('dragging');
}

function handleToyDragEnd(e) {
    e.target.classList.remove('dragging');
}

function handleSceneDragOver(e) {
    e.preventDefault(); // Allow drop
}

function handleSceneDrop(e) {
    e.preventDefault();
    const toyType = e.dataTransfer.getData('text/plain');
    
    // Create a new toy instance in the scene
    const scene = document.getElementById('scene');
    const newToy = document.createElement('div');
    newToy.className = 'toy toy-in-scene';
    newToy.setAttribute('data-toy', toyType);
    
    // Clone the SVG content from the original toy
    const originalToy = document.querySelector(`.toy[data-toy="${toyType}"]`);
    newToy.innerHTML = originalToy.innerHTML;
    
    // Position where dropped
    newToy.style.left = `${e.clientX - scene.getBoundingClientRect().left - 25}px`;
    newToy.style.top = `${e.clientY - scene.getBoundingClientRect().top - 25}px`;
    
    scene.appendChild(newToy);
    
    // Make the toy draggable within the scene
    makeToyDraggable(newToy);
    
    // Add to toys array
    toys.push({
        element: newToy,
        type: toyType,
        x: parseInt(newToy.style.left),
        y: parseInt(newToy.style.top)
    });
    
    // Add a bounce animation
    newToy.classList.add('bounce');
    setTimeout(() => {
        newToy.classList.remove('bounce');
    }, 500);
    
    // Make cats immediately interested in the new toy
    cats.forEach(cat => {
        if (Math.random() < cat.interestLevel) {
            setToyAsTarget(cat, toys[toys.length - 1]);
        }
    });
}

// Make a toy draggable within the scene
function makeToyDraggable(toyElement) {
    let isDragging = false;
    let offsetX, offsetY;
    
    toyElement.addEventListener('mousedown', startDrag);
    document.addEventListener('mousemove', drag);
    document.addEventListener('mouseup', endDrag);
    
    function startDrag(e) {
        isDragging = true;
        offsetX = e.clientX - toyElement.getBoundingClientRect().left;
        offsetY = e.clientY - toyElement.getBoundingClientRect().top;
        toyElement.style.cursor = 'grabbing';
        e.preventDefault();
    }
    
    function drag(e) {
        if (!isDragging) return;
        
        const scene = document.getElementById('scene');
        const sceneRect = scene.getBoundingClientRect();
        
        let newX = e.clientX - sceneRect.left - offsetX;
        let newY = e.clientY - sceneRect.top - offsetY;
        
        // Boundary checks
        newX = Math.max(0, Math.min(sceneRect.width - toyElement.offsetWidth, newX));
        newY = Math.max(0, Math.min(sceneRect.height - toyElement.offsetHeight, newY));
        
        toyElement.style.left = `${newX}px`;
        toyElement.style.top = `${newY}px`;
        
        // Update toy's position in the toys array
        const toyIndex = toys.findIndex(t => t.element === toyElement);
        if (toyIndex !== -1) {
            toys[toyIndex].x = newX;
            toys[toyIndex].y = newY;
        }
    }
    
    function endDrag() {
        isDragging = false;
        toyElement.style.cursor = 'grab';
    }
    
    // Double click to remove toy
    toyElement.addEventListener('dblclick', () => {
        const toyIndex = toys.findIndex(t => t.element === toyElement);
        if (toyIndex !== -1) {
            toys.splice(toyIndex, 1);
        }
        toyElement.remove();
    });
}

// Check if cats should interact with toys
function checkToyInteractions(cat) {
    if (toys.length === 0 || cat.state === 'playing') return;
    
    // Find the closest toy
    let closestToy = null;
    let closestDistance = Infinity;
    
    toys.forEach(toy => {
        const catCenterX = cat.x + cat.width / 2;
        const catCenterY = cat.y + cat.height / 2;
        const toyCenterX = toy.x + 25; // Toy is 50x50
        const toyCenterY = toy.y + 25;
        
        const dx = toyCenterX - catCenterX;
        const dy = toyCenterY - catCenterY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < closestDistance) {
            closestDistance = distance;
            closestToy = toy;
        }
    });
    
    // If a toy is close enough and cat is interested, go to it
    if (closestDistance < config.toyAttractionDistance && Math.random() < cat.interestLevel) {
        setToyAsTarget(cat, closestToy);
    }
}

// Set a toy as the cat's target
function setToyAsTarget(cat, toy) {
    // Calculate position near the toy
    const offset = Math.random() * 30 + 10; // Random offset for more natural behavior
    const angle = Math.random() * Math.PI * 2; // Random angle
    
    cat.targetX = toy.x + 25 + Math.cos(angle) * offset - cat.width / 2;
    cat.targetY = toy.y + 25 + Math.sin(angle) * offset - cat.height / 2;
    cat.state = 'playing';
    
    cat.element.classList.add('chase');
    
    // After reaching the toy, play with it for a while
    setTimeout(() => {
        if (cat.state === 'playing') {
            cat.state = 'idle';
            cat.element.classList.remove('chase');
            
            // Add a slight animation to the toy to show interaction
            toy.element.classList.add('bounce');
            setTimeout(() => {
                toy.element.classList.remove('bounce');
            }, 500);
        }
    }, 2000 + Math.random() * 3000); // Random play time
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
    
    // Also adjust toy positions
    toys.forEach(toy => {
        toy.x = Math.min(Math.max(toy.x, 0), sceneWidth - 50);
        toy.y = Math.min(Math.max(toy.y, 0), sceneHeight - 50);
        
        toy.element.style.left = `${toy.x}px`;
        toy.element.style.top = `${toy.y}px`;
    });
}

// Start random cat movements
function startCatMovements() {
    // Initial cat positions
    moveCats();
    
    // Set up intervals for random movements
    setInterval(() => {
        cats.forEach(cat => {
            // Only move cats that are in idle state and not in adoption pin
            if (cat.state === 'idle' && !cat.inAdoptionPin && Math.random() > 0.5) {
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
    
    // Get the adoption pin boundaries with more precise calculations
    const adoptionPin = document.getElementById('adoption-pin');
    const pinRect = adoptionPin.getBoundingClientRect();
    const sceneRect = scene.getBoundingClientRect();
    
    // Create the effective pin boundaries (accounting for decorations)
    const pinPadding = 10;
    const pinTopPadding = 20; // Account for header
    const pinLeft = pinRect.left - sceneRect.left + pinPadding;
    const pinRight = pinRect.left - sceneRect.left + pinRect.width - pinPadding;
    const pinTop = pinRect.top - sceneRect.top + pinTopPadding;
    const pinBottom = pinRect.top - sceneRect.top + pinRect.height - pinPadding;
    
    cats.forEach(cat => {
        if (cat.inAdoptionPin) {
            // Ensure cats in the adoption pin stay within the effective bounds
            if (cat.x < pinLeft) {
                cat.x = pinLeft;
                cat.vx = Math.abs(cat.vx) * config.catBounciness;
            } else if (cat.x > pinRight - cat.width) {
                cat.x = pinRight - cat.width;
                cat.vx = -Math.abs(cat.vx) * config.catBounciness;
            }
            
            if (cat.y < pinTop) {
                cat.y = pinTop;
                cat.vy = Math.abs(cat.vy) * config.catBounciness;
            } else if (cat.y > pinBottom - cat.height) {
                cat.y = pinBottom - cat.height;
                cat.vy = -Math.abs(cat.vy) * config.catBounciness;
            }
            
            // Improved natural movement within pin
            // 1. Occasionally pick a new target position
            if (cat.targetX === null || cat.targetY === null || Math.random() < 0.01) {
                const availableWidth = (pinRight - pinLeft) - cat.width;
                const availableHeight = (pinBottom - pinTop) - cat.height;
                
                cat.targetX = pinLeft + Math.random() * availableWidth;
                cat.targetY = pinTop + Math.random() * availableHeight;
            }
            
            // 2. Move towards target with smooth easing
            if (cat.targetX !== null && cat.targetY !== null) {
                const dx = cat.targetX - cat.x;
                const dy = cat.targetY - cat.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                // If we're close enough to target, find a new one
                if (distance < 5) {
                    cat.targetX = null;
                    cat.targetY = null;
                } else {
                    // Move towards target with some randomness in speed
                    const catSpeed = config.catMovementSpeed * 0.5 * (0.8 + Math.random() * 0.4);
                    cat.vx = (dx / distance) * catSpeed;
                    cat.vy = (dy / distance) * catSpeed;
                    
                    // Update position with smoother movement
                    cat.x += cat.vx;
                    cat.y += cat.vy;
                    
                    // Apply natural damping
                    cat.vx *= 0.95;
                    cat.vy *= 0.95;
                    
                    // Update visual position
                    cat.element.style.left = `${cat.x}px`;
                    cat.element.style.top = `${cat.y}px`;
                }
            }
        } else if (cat.targetX !== null && cat.targetY !== null) {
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
        
        // Check if cat should be interested in any toys
        if (!cat.inAdoptionPin && cat.state !== 'playing') {
            checkToyInteractions(cat);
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
    // Don't move cats in the adoption pin
    if (cat.inAdoptionPin) return;
    
    const scene = document.getElementById('scene');
    const sceneWidth = scene.clientWidth;
    const sceneHeight = scene.clientHeight;
    const padding = config.sceneBoundaryPadding;
    
    cat.targetX = Math.random() * (sceneWidth - cat.width - 2 * padding) + padding;
    cat.targetY = Math.random() * (sceneHeight - cat.height - 2 * padding) + padding;
    cat.state = 'moving';
    
    // Add a slight bounce when starting movement
    cat.element.classList.add('bounce');
    setTimeout(() => {
        cat.element.classList.remove('bounce');
    }, 500);
}

// Initialize the application when the page loads
window.addEventListener('load', init);

// Update the adoption info periodically
setInterval(() => {
    updateAdoptionInfo();
}, 60000); // Update every minute