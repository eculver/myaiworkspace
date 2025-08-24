let conversations = [];
let currentConversation = null;
let isEditing = false;

const elements = {
    conversationsList: document.getElementById('conversations-list'),
    welcomeScreen: document.getElementById('welcome-screen'),
    conversationEditor: document.getElementById('conversation-editor'),
    searchInput: document.getElementById('search-input'),
    platformFilter: document.getElementById('platform-filter'),
    newConversationBtn: document.getElementById('new-conversation-btn'),
    conversationTitle: document.getElementById('conversation-title'),
    conversationPlatform: document.getElementById('conversation-platform'),
    conversationTags: document.getElementById('conversation-tags'),
    conversationContent: document.getElementById('conversation-content'),
    saveConversationBtn: document.getElementById('save-conversation-btn'),
    deleteConversationBtn: document.getElementById('delete-conversation-btn'),
    loading: document.getElementById('loading')
};

async function loadConversations() {
    showLoading();
    try {
        conversations = await window.electronAPI.getConversations();
        renderConversationsList();
    } catch (error) {
        console.error('Failed to load conversations:', error);
    }
    hideLoading();
}

function renderConversationsList() {
    const searchTerm = elements.searchInput.value.toLowerCase();
    const platformFilter = elements.platformFilter.value;
    
    const filteredConversations = conversations.filter(conv => {
        const matchesSearch = conv.title.toLowerCase().includes(searchTerm) ||
                             conv.content.toLowerCase().includes(searchTerm) ||
                             (conv.tags && conv.tags.toLowerCase().includes(searchTerm));
        
        const matchesPlatform = !platformFilter || conv.platform === platformFilter;
        
        return matchesSearch && matchesPlatform;
    });

    elements.conversationsList.innerHTML = '';

    if (filteredConversations.length === 0) {
        elements.conversationsList.innerHTML = '<div class="no-results">No conversations found</div>';
        return;
    }

    filteredConversations.forEach(conversation => {
        const item = document.createElement('div');
        item.className = 'conversation-item';
        if (currentConversation && currentConversation.id === conversation.id) {
            item.classList.add('active');
        }
        
        const createdAt = new Date(conversation.created_at).toLocaleDateString();
        const updatedAt = new Date(conversation.updated_at).toLocaleDateString();
        const isUpdated = conversation.created_at !== conversation.updated_at;
        
        item.innerHTML = `
            <h3>${escapeHtml(conversation.title)}</h3>
            <div class="meta">
                <span class="platform">${escapeHtml(conversation.platform)}</span>
                <span class="date">${isUpdated ? updatedAt : createdAt}</span>
            </div>
        `;
        
        item.addEventListener('click', () => selectConversation(conversation));
        elements.conversationsList.appendChild(item);
    });
}

function selectConversation(conversation) {
    if (isEditing && hasUnsavedChanges()) {
        const save = confirm('You have unsaved changes. Do you want to save before switching conversations?');
        if (save) {
            saveConversation();
        }
    }
    
    currentConversation = conversation;
    showConversationEditor();
    
    elements.conversationTitle.value = conversation.title;
    elements.conversationPlatform.value = conversation.platform;
    elements.conversationTags.value = conversation.tags || '';
    elements.conversationContent.value = conversation.content;
    
    isEditing = false;
    renderConversationsList();
}

function showConversationEditor() {
    elements.welcomeScreen.style.display = 'none';
    elements.conversationEditor.style.display = 'flex';
    elements.deleteConversationBtn.style.display = currentConversation && currentConversation.id ? 'block' : 'none';
}

function showWelcomeScreen() {
    elements.welcomeScreen.style.display = 'flex';
    elements.conversationEditor.style.display = 'none';
}

function createNewConversation() {
    if (isEditing && hasUnsavedChanges()) {
        const save = confirm('You have unsaved changes. Do you want to save before creating a new conversation?');
        if (save) {
            saveConversation();
        }
    }
    
    currentConversation = {
        title: 'New Conversation',
        platform: 'ChatGPT',
        content: '',
        tags: ''
    };
    
    showConversationEditor();
    
    elements.conversationTitle.value = currentConversation.title;
    elements.conversationPlatform.value = currentConversation.platform;
    elements.conversationTags.value = currentConversation.tags;
    elements.conversationContent.value = currentConversation.content;
    elements.conversationTitle.select();
    
    isEditing = true;
    renderConversationsList();
}

async function saveConversation() {
    if (!currentConversation) return;
    
    const conversationData = {
        id: currentConversation.id,
        title: elements.conversationTitle.value.trim() || 'Untitled Conversation',
        platform: elements.conversationPlatform.value,
        content: elements.conversationContent.value,
        tags: elements.conversationTags.value
    };
    
    showLoading();
    try {
        const result = await window.electronAPI.saveConversation(conversationData);
        currentConversation.id = result.id;
        currentConversation.title = conversationData.title;
        currentConversation.platform = conversationData.platform;
        currentConversation.content = conversationData.content;
        currentConversation.tags = conversationData.tags;
        
        isEditing = false;
        await loadConversations();
    } catch (error) {
        console.error('Failed to save conversation:', error);
        alert('Failed to save conversation. Please try again.');
    }
    hideLoading();
}

async function deleteConversation() {
    if (!currentConversation || !currentConversation.id) return;
    
    const confirmed = confirm('Are you sure you want to delete this conversation? This action cannot be undone.');
    if (!confirmed) return;
    
    showLoading();
    try {
        await window.electronAPI.deleteConversation(currentConversation.id);
        currentConversation = null;
        showWelcomeScreen();
        await loadConversations();
    } catch (error) {
        console.error('Failed to delete conversation:', error);
        alert('Failed to delete conversation. Please try again.');
    }
    hideLoading();
}

function hasUnsavedChanges() {
    if (!currentConversation) return false;
    
    return elements.conversationTitle.value !== (currentConversation.title || '') ||
           elements.conversationPlatform.value !== (currentConversation.platform || 'ChatGPT') ||
           elements.conversationTags.value !== (currentConversation.tags || '') ||
           elements.conversationContent.value !== (currentConversation.content || '');
}

function markAsEditing() {
    isEditing = true;
}

function showLoading() {
    elements.loading.style.display = 'flex';
}

function hideLoading() {
    elements.loading.style.display = 'none';
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Event listeners
elements.newConversationBtn.addEventListener('click', createNewConversation);
elements.saveConversationBtn.addEventListener('click', saveConversation);
elements.deleteConversationBtn.addEventListener('click', deleteConversation);

elements.searchInput.addEventListener('input', renderConversationsList);
elements.platformFilter.addEventListener('change', renderConversationsList);

elements.conversationTitle.addEventListener('input', markAsEditing);
elements.conversationPlatform.addEventListener('change', markAsEditing);
elements.conversationTags.addEventListener('input', markAsEditing);
elements.conversationContent.addEventListener('input', markAsEditing);

// Auto-save functionality
let autoSaveTimeout;
function scheduleAutoSave() {
    clearTimeout(autoSaveTimeout);
    autoSaveTimeout = setTimeout(() => {
        if (isEditing && currentConversation) {
            saveConversation();
        }
    }, 2000); // Auto-save after 2 seconds of inactivity
}

elements.conversationTitle.addEventListener('input', scheduleAutoSave);
elements.conversationPlatform.addEventListener('change', scheduleAutoSave);
elements.conversationTags.addEventListener('input', scheduleAutoSave);
elements.conversationContent.addEventListener('input', scheduleAutoSave);

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (currentConversation) {
            saveConversation();
        }
    }
    
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        createNewConversation();
    }
});

// Handle conversations imported event
window.electronAPI.onConversationsImported(() => {
    loadConversations();
});

// Prevent data loss
window.addEventListener('beforeunload', (e) => {
    if (isEditing && hasUnsavedChanges()) {
        e.preventDefault();
        e.returnValue = '';
    }
});

// Initialize app
loadConversations();