const platforms = ['ChatGPT', 'Gemini', 'Claude', 'Other'];

async function loadApiKeys() {
    showLoading();
    try {
        const apiKeys = await window.electronAPI.getApiKeys();
        const platformsWithKeys = new Set(apiKeys.map(key => key.platform));
        
        for (const platform of platforms) {
            const hasKey = platformsWithKeys.has(platform);
            const statusElement = document.getElementById(`status-${platform}`);
            
            if (hasKey) {
                statusElement.textContent = 'Configured';
                statusElement.className = 'platform-status has-key';
                
                const key = await window.electronAPI.getApiKey(platform);
                const inputElement = document.getElementById(`key-${platform}`);
                inputElement.value = key;
            } else {
                statusElement.textContent = 'Not configured';
                statusElement.className = 'platform-status';
            }
        }
    } catch (error) {
        console.error('Failed to load API keys:', error);
        showError('Failed to load API keys. Please try again.');
    }
    hideLoading();
}

async function saveApiKey(platform) {
    const inputElement = document.getElementById(`key-${platform}`);
    const apiKey = inputElement.value.trim();
    
    showLoading();
    try {
        await window.electronAPI.saveApiKey(platform, apiKey);
        
        const statusElement = document.getElementById(`status-${platform}`);
        if (apiKey) {
            statusElement.textContent = 'Configured';
            statusElement.className = 'platform-status has-key';
            showSuccess(`${platform} API key saved successfully!`);
        } else {
            statusElement.textContent = 'Not configured';
            statusElement.className = 'platform-status';
            showSuccess(`${platform} API key removed successfully!`);
        }
    } catch (error) {
        console.error('Failed to save API key:', error);
        showError(`Failed to save ${platform} API key. Please try again.`);
    }
    hideLoading();
}

async function deleteApiKey(platform) {
    const confirmed = confirm(`Are you sure you want to delete the ${platform} API key?`);
    if (!confirmed) return;
    
    showLoading();
    try {
        await window.electronAPI.deleteApiKey(platform);
        
        const inputElement = document.getElementById(`key-${platform}`);
        const statusElement = document.getElementById(`status-${platform}`);
        
        inputElement.value = '';
        statusElement.textContent = 'Not configured';
        statusElement.className = 'platform-status';
        
        showSuccess(`${platform} API key deleted successfully!`);
    } catch (error) {
        console.error('Failed to delete API key:', error);
        showError(`Failed to delete ${platform} API key. Please try again.`);
    }
    hideLoading();
}

function toggleVisibility(platform) {
    const inputElement = document.getElementById(`key-${platform}`);
    const button = inputElement.nextElementSibling;
    
    if (inputElement.type === 'password') {
        inputElement.type = 'text';
        button.textContent = 'Hide';
    } else {
        inputElement.type = 'password';
        button.textContent = 'Show';
    }
}

function showLoading() {
    document.getElementById('loading').style.display = 'flex';
}

function hideLoading() {
    document.getElementById('loading').style.display = 'none';
}

function showSuccess(message) {
    showNotification(message, 'success');
}

function showError(message) {
    showNotification(message, 'error');
}

function showNotification(message, type) {
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }

    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <span>${message}</span>
        <button class="notification-close" onclick="this.parentElement.remove()">&times;</button>
    `;

    const style = document.createElement('style');
    style.textContent = `
        .notification {
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 16px;
            border-radius: 6px;
            color: white;
            font-size: 14px;
            z-index: 10000;
            display: flex;
            align-items: center;
            gap: 12px;
            max-width: 400px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        }
        
        .notification-success {
            background-color: #28a745;
        }
        
        .notification-error {
            background-color: #dc3545;
        }
        
        .notification-close {
            background: none;
            border: none;
            color: white;
            font-size: 18px;
            cursor: pointer;
            padding: 0;
            width: 20px;
            height: 20px;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        
        .notification-close:hover {
            opacity: 0.8;
        }
    `;

    if (!document.querySelector('style[data-notifications]')) {
        style.setAttribute('data-notifications', 'true');
        document.head.appendChild(style);
    }

    document.body.appendChild(notification);

    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
    }
    
    if (e.key === 'Escape') {
        window.close();
    }
});

// Auto-save functionality
let autoSaveTimeouts = {};
platforms.forEach(platform => {
    const inputElement = document.getElementById(`key-${platform}`);
    inputElement.addEventListener('input', () => {
        clearTimeout(autoSaveTimeouts[platform]);
        autoSaveTimeouts[platform] = setTimeout(() => {
            if (inputElement.value.trim() !== '') {
                saveApiKey(platform);
            }
        }, 2000);
    });
    
    inputElement.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            saveApiKey(platform);
        }
    });
});

// Initialize
loadApiKeys();