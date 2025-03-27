import config from './config.js';
import { generateCat } from './catGenerator.js';

// Global variables
let cats = [];
let toys = [];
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
    
    const catPromises = [];
    for (let i = 0; i < config.numberOfCats; i++) {
        catPromises.push(createCat(scene, sceneWidth, sceneHeight));
    }
    
    cats = await Promise.all(catPromises);
}

// Create a single cat element
async function createCat(scene, sceneWidth, sceneHeight) {
    // Generate cat image
    const catImageUrl = await generateCat();
    
    // Create cat DOM element
    const catElement = document.createElement('div');
    catElement.className = 'cat';
    
    // Random cat size within configured range
    const width = Math.floor(Math.random() * (config.catMaxWidth - config.catMinWidth) + config.catMinWidth);
    catElement.style.width = `${width}px`;
    
    // Random initial position
    const left = Math.floor(Math.random() * (sceneWidth - width));
    const top = Math.floor(Math.random() * (sceneHeight - width - 100));
    catElement.style.left = `${left}px`;
    catElement.style.top = `${top}px`;
    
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
        state: 'idle', // idle, moving, playing
        targetX: null,
        targetY: null,
        lastMoveTime: Date.now(),
        interestLevel: Math.random() // how likely to chase toys
    };
}

// Set up event listeners
function setupEventListeners() {
    // Cat interaction
    cats.forEach(cat => {
        cat.element.addEventListener('click', () => petCat(cat));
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

// Animation loop for smooth movements
function animationLoop() {
    moveCats();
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
                
                // Apply flipping based on movement direction for more realistic appearance
                if (cat.vx < 0) {
                    cat.element.style.transform = 'scaleX(-1)';
                } else if (cat.vx > 0) {
                    cat.element.style.transform = 'scaleX(1)';
                }
            }
        }
        
        // Check if cat should be interested in any toys
        if (cat.state !== 'playing') {
            checkToyInteractions(cat);
        }
    });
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
    
    // Add a slight bounce when starting movement
    cat.element.classList.add('bounce');
    setTimeout(() => {
        cat.element.classList.remove('bounce');
    }, 500);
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

// Initialize the application when the page loads
window.addEventListener('load', init);

