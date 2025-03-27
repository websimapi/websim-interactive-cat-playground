import config from './config.js';

// Pet a cat
export function petCat(cat) {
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

// Set a random destination for a cat
export function setRandomCatDestination(cat) {
    const scene = document.getElementById('scene');
    const sceneWidth = scene.clientWidth;
    const sceneHeight = scene.clientHeight;
    const padding = config.sceneBoundaryPadding;
    const bottomThird = sceneHeight * 2 / 3; // Start of bottom third
    
    cat.targetX = Math.random() * (sceneWidth - cat.width - 2 * padding) + padding;
    cat.targetY = Math.random() * (sceneHeight - bottomThird - cat.height - padding) + bottomThird;
    cat.state = 'moving';
}

// Move cats towards their targets
export function moveCats(cats) {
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

// Handle window resize for cats
export function handleCatsResize(cats) {
    // Update all cats' positions to stay within boundaries
    const scene = document.getElementById('scene');
    const sceneWidth = scene.clientWidth;
    const sceneHeight = scene.clientHeight;
    const padding = config.sceneBoundaryPadding;
    const bottomThird = sceneHeight * 2 / 3; // Start of bottom third
    
    cats.forEach(cat => {
        // Keep cats within bounds - horizontally full width, vertically bottom third
        cat.x = Math.min(Math.max(cat.x, padding), sceneWidth - cat.width - padding);
        cat.y = Math.min(Math.max(cat.y, bottomThird + padding), sceneHeight - cat.height - padding);
        
        // Update visual position
        cat.element.style.left = `${cat.x}px`;
        cat.element.style.top = `${cat.y}px`;
    });
}