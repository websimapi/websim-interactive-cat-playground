// Storage manager handles all localStorage operations for the cat adoption agency
export function saveCatImageData(timestamp, imageUrl, processingParams = {}) {
    try {
        const savedCats = JSON.parse(localStorage.getItem('catImageData') || '{}');
        savedCats[timestamp] = {
            url: imageUrl,
            processingParams: processingParams
        };
        localStorage.setItem('catImageData', JSON.stringify(savedCats));
    } catch (e) {
        console.error('Error saving cat image to localStorage:', e);
    }
}

export function getCatImageData() {
    return JSON.parse(localStorage.getItem('catImageData') || '{}');
}

export function saveCatInfo(cat) {
    try {
        const savedCats = JSON.parse(localStorage.getItem('adoptionCats') || '[]');
        
        // Check if this cat already exists
        const index = savedCats.findIndex(c => c.timestamp === cat.timestamp);
        if (index >= 0) {
            savedCats[index] = cat;
        } else {
            savedCats.push(cat);
        }
        
        localStorage.setItem('adoptionCats', JSON.stringify(savedCats));
    } catch (e) {
        console.error('Error saving cat info to localStorage:', e);
    }
}

export function getCatInfo() {
    try {
        const savedCats = JSON.parse(localStorage.getItem('adoptionCats') || '[]');
        const now = Date.now();
        
        // Filter out cats older than 24 hours
        const validCats = savedCats.filter(cat => {
            return (now - cat.timestamp) < (24 * 60 * 60 * 1000); // Less than 24 hours old
        });
        
        return validCats;
    } catch (e) {
        console.error('Error getting cat info from localStorage:', e);
        return [];
    }
}

export function updateLastGenerationTime() {
    localStorage.setItem('catsLastGenerated', Date.now().toString());
}

export function getLastGenerationTime() {
    const time = localStorage.getItem('catsLastGenerated');
    return time ? parseInt(time) : null;
}

export function getAllStorageData() {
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
    
    return storageData;
}

export function clearAllStorageData() {
    localStorage.clear();
}

export function importStorageData(data) {
    // Clear current data
    localStorage.clear();
    
    // Import new data
    for (const key in data) {
        const value = typeof data[key] === 'object' 
            ? JSON.stringify(data[key]) 
            : data[key];
        localStorage.setItem(key, value);
    }
}