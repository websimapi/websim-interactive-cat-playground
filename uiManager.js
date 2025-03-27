import { getAllStorageData, clearAllStorageData, importStorageData } from './storageManager.js';

// Show or hide loading screen
export function showLoading(show) {
    document.getElementById('loading').style.display = show ? 'flex' : 'none';
    document.getElementById('playground').style.display = show ? 'none' : 'block';
}

// Update adoption info
export function updateAdoptionInfo() {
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

// Initialize admin menu
export function initAdminMenu() {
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
        document.getElementById('import-storage').addEventListener('change', importStorageDataFile);
        document.getElementById('close-admin').addEventListener('click', toggleAdminMenu);
        
        // Initial refresh of data
        refreshStorageData();
    }
}

// Toggle admin menu visibility
export function toggleAdminMenu() {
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
        clearAllStorageData();
        refreshStorageData();
        alert('All data cleared. Reload the page to generate new cats.');
    }
}

// Download localStorage data as JSON file
function downloadStorageData() {
    // Create and download the JSON file
    const dataStr = JSON.stringify(getAllStorageData(), null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportName = 'cat-adoption-data-' + new Date().toISOString().slice(0, 10) + '.json';
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportName);
    linkElement.click();
}

// Import localStorage data from JSON file
function importStorageDataFile(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            
            if (confirm('This will overwrite any existing data. Continue?')) {
                importStorageData(data);
                refreshStorageData();
                alert('Data imported successfully. Reload the page to see changes.');
            }
        } catch (error) {
            alert('Error importing data: ' + error.message);
        }
    };
    reader.readAsText(file);
}