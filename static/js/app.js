// State Management
let allReleaseNotes = [];
let activeTypeFilter = 'all';
let searchQuery = '';

// DOM Elements
const refreshBtn = document.getElementById('refresh-btn');
const exportCsvBtn = document.getElementById('export-csv-btn');
const retryBtn = document.getElementById('retry-btn');
const resetFiltersBtn = document.getElementById('reset-filters-btn');
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search');
const typeFiltersContainer = document.getElementById('type-filters');
const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const emptyState = document.getElementById('empty-state');
const notesContainer = document.getElementById('notes-container');
const errorMessage = document.getElementById('error-message');

// Modal Elements
const tweetModal = document.getElementById('tweet-modal');
const closeModalBtn = document.getElementById('close-modal');
const cancelTweetBtn = document.getElementById('cancel-tweet');
const publishTweetBtn = document.getElementById('publish-tweet');
const tweetTextarea = document.getElementById('tweet-textarea');
const tweetPreviewText = document.getElementById('tweet-preview-text');
const charCount = document.getElementById('char-count');
const progressCircle = document.getElementById('progress-circle');
const previewDate = document.getElementById('preview-date');

// Toast Elements
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');

// Initialize Progress Ring Math
const radius = progressCircle.r.baseVal.value;
const circumference = radius * 2 * Math.PI;
progressCircle.style.strokeDasharray = `${circumference} ${circumference}`;

// Initialize Page
document.addEventListener('DOMContentLoaded', () => {
    fetchReleaseNotes();
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    // Action buttons
    refreshBtn.addEventListener('click', fetchReleaseNotes);
    exportCsvBtn.addEventListener('click', exportToCSV);
    retryBtn.addEventListener('click', fetchReleaseNotes);
    resetFiltersBtn.addEventListener('click', clearAllFilters);
    
    // Search input
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        clearSearchBtn.style.display = searchQuery ? 'block' : 'none';
        filterAndRender();
    });
    
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        filterAndRender();
    });
    
    // Type Filters
    typeFiltersContainer.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip');
        if (!chip) return;
        
        // Update active class
        document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        
        activeTypeFilter = chip.dataset.type;
        filterAndRender();
    });
    
    // Tweet Modal actions
    closeModalBtn.addEventListener('click', closeTweetModal);
    cancelTweetBtn.addEventListener('click', closeTweetModal);
    
    tweetTextarea.addEventListener('input', (e) => {
        updateTweetPreview(e.target.value);
    });
    
    publishTweetBtn.addEventListener('click', submitTweet);
    
    // Close modal on click outside content
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) {
            closeTweetModal();
        }
    });
}

// Fetch Release Notes from API
async function fetchReleaseNotes() {
    showState('loading');
    
    // Start spinner animation
    const spinner = refreshBtn.querySelector('.spinner-icon');
    spinner.classList.add('spinning');
    refreshBtn.disabled = true;
    
    try {
        const response = await fetch('/api/release-notes');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        allReleaseNotes = await response.json();
        
        if (allReleaseNotes.length === 0) {
            showState('empty');
        } else {
            showState('content');
            filterAndRender();
        }
    } catch (error) {
        console.error('Error fetching release notes:', error);
        errorMessage.textContent = `Could not parse release notes feed: ${error.message}`;
        showState('error');
    } finally {
        // Stop spinner
        spinner.classList.remove('spinning');
        refreshBtn.disabled = false;
    }
}

// Show/Hide page states (loading, error, content, etc.)
function showState(state) {
    loadingState.style.display = state === 'loading' ? 'flex' : 'none';
    errorState.style.display = state === 'error' ? 'flex' : 'none';
    emptyState.style.display = state === 'empty' ? 'flex' : 'none';
    notesContainer.style.display = state === 'content' ? 'flex' : 'none';
    
    // Enable/disable Export CSV button based on if we have content
    if (exportCsvBtn) {
        exportCsvBtn.disabled = (state !== 'content' || allReleaseNotes.length === 0);
    }
}

// Clear all filter search states
function clearAllFilters() {
    searchInput.value = '';
    searchQuery = '';
    clearSearchBtn.style.display = 'none';
    
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    document.querySelector('.chip[data-type="all"]').classList.add('active');
    activeTypeFilter = 'all';
    
    filterAndRender();
}

// Filter release notes and render
function filterAndRender() {
    const filteredEntries = [];
    
    allReleaseNotes.forEach(entry => {
        const matchingUpdates = entry.updates.filter(update => {
            // Filter by category
            if (activeTypeFilter !== 'all') {
                if (activeTypeFilter === 'Changed/Other') {
                    if (['Feature', 'Issue', 'Deprecation'].includes(update.type)) {
                        return false;
                    }
                } else if (update.type !== activeTypeFilter) {
                    return false;
                }
            }
            
            // Filter by search query (checks type name or main content text)
            if (searchQuery) {
                const textMatch = update.plain_text.toLowerCase().includes(searchQuery);
                const typeMatch = update.type.toLowerCase().includes(searchQuery);
                return textMatch || typeMatch;
            }
            
            return true;
        });
        
        if (matchingUpdates.length > 0) {
            filteredEntries.push({
                ...entry,
                updates: matchingUpdates
            });
        }
    });
    
    if (filteredEntries.length === 0) {
        showState('empty');
    } else {
        showState('content');
        renderTimeline(filteredEntries);
    }
}

// Render the filtered updates timeline
function renderTimeline(entries) {
    notesContainer.innerHTML = '';
    
    entries.forEach(entry => {
        const daySection = document.createElement('div');
        daySection.className = 'day-section';
        
        // Create Daily Header
        const dayHeader = document.createElement('div');
        dayHeader.className = 'day-header';
        
        const node = document.createElement('div');
        node.className = 'timeline-node';
        
        const title = document.createElement('h3');
        title.className = 'day-title';
        title.textContent = entry.date;
        
        dayHeader.appendChild(node);
        dayHeader.appendChild(title);
        
        if (entry.link) {
            const link = document.createElement('a');
            link.className = 'day-link';
            link.href = entry.link;
            link.target = '_blank';
            link.innerHTML = '<i class="fa-solid fa-arrow-up-right-from-square"></i> Official Notes';
            dayHeader.appendChild(link);
        }
        
        daySection.appendChild(dayHeader);
        
        // Create Updates
        entry.updates.forEach((update, idx) => {
            const updateCard = document.createElement('div');
            // Determine type class
            let typeClass = 'type-other';
            let badgeClass = 'badge-other';
            if (update.type === 'Feature') {
                typeClass = 'type-feature';
                badgeClass = 'badge-feature';
            } else if (update.type === 'Issue') {
                typeClass = 'type-issue';
                badgeClass = 'badge-issue';
            } else if (update.type === 'Deprecation') {
                typeClass = 'type-deprecation';
                badgeClass = 'badge-deprecation';
            }
            
            updateCard.className = `update-card ${typeClass}`;
            
            // Header: Badge & Actions wrapper
            const cardHeader = document.createElement('div');
            cardHeader.className = 'card-header';
            
            const badge = document.createElement('span');
            badge.className = `badge ${badgeClass}`;
            badge.textContent = update.type;
            
            const cardActions = document.createElement('div');
            cardActions.className = 'card-actions';
            
            const copyBtn = document.createElement('button');
            copyBtn.className = 'copy-action-btn';
            copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy';
            copyBtn.title = 'Copy text to clipboard';
            copyBtn.addEventListener('click', () => copyToClipboard(update.plain_text, copyBtn));
            
            const tweetBtn = document.createElement('button');
            tweetBtn.className = 'tweet-action-btn';
            tweetBtn.innerHTML = '<i class="fa-brands fa-x-twitter"></i> Tweet';
            tweetBtn.addEventListener('click', () => openTweetModal(entry.date, update));
            
            cardActions.appendChild(copyBtn);
            cardActions.appendChild(tweetBtn);
            
            cardHeader.appendChild(badge);
            cardHeader.appendChild(cardActions);
            
            // Content
            const cardContent = document.createElement('div');
            cardContent.className = 'card-content';
            cardContent.innerHTML = update.content_html;
            
            updateCard.appendChild(cardHeader);
            updateCard.appendChild(cardContent);
            daySection.appendChild(updateCard);
        });
        
        notesContainer.appendChild(daySection);
    });
}

// Open Tweet Modal with populated text
function openTweetModal(date, update) {
    const formattedDate = formatDate(date);
    
    // Set preview date
    const now = new Date();
    previewDate.textContent = `${now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} · ${now.toLocaleDateString([], {month: 'short', day: 'numeric', year: 'numeric'})}`;
    
    // Draft template
    // Limit to safe starting lengths
    let cleanText = update.plain_text;
    if (cleanText.length > 180) {
        cleanText = cleanText.substring(0, 177) + '...';
    }
    
    const draftText = `📢 BigQuery Update (${date}):\n\n🔹 [${update.type}] ${cleanText}\n\nRead more: https://docs.cloud.google.com/bigquery/docs/release-notes #GoogleCloud #BigQuery`;
    
    tweetTextarea.value = draftText;
    updateTweetPreview(draftText);
    
    // Show Modal
    tweetModal.classList.add('active');
    tweetModal.style.display = 'flex';
    
    // Focus textarea
    setTimeout(() => {
        tweetTextarea.focus();
        tweetTextarea.setSelectionRange(tweetTextarea.value.indexOf('[') + 1, tweetTextarea.value.indexOf(']'));
    }, 100);
}

// Close Tweet Modal
function closeTweetModal() {
    tweetModal.classList.remove('active');
    setTimeout(() => {
        tweetModal.style.display = 'none';
    }, 300);
}

// Update Tweet Preview & Progress indicators
function updateTweetPreview(text) {
    tweetPreviewText.textContent = text;
    
    const maxChars = 280;
    const remaining = maxChars - text.length;
    charCount.textContent = remaining;
    
    // Highlight characters limit warnings
    if (remaining < 0) {
        charCount.style.color = '#ef4444'; // Red
        progressCircle.style.stroke = '#ef4444';
    } else if (remaining <= 20) {
        charCount.style.color = '#f59e0b'; // Amber
        progressCircle.style.stroke = '#f59e0b';
    } else {
        charCount.style.color = '#9ca3af'; // Muted
        progressCircle.style.stroke = '#1d9bf0'; // Twitter Blue
    }
    
    // Calculate circular progress dash offset
    const percentage = Math.min((text.length / maxChars) * 100, 100);
    const offset = circumference - (percentage / 100) * circumference;
    progressCircle.style.strokeDashoffset = offset;
    
    // Disable tweet button if empty or too long
    publishTweetBtn.disabled = text.length === 0 || remaining < 0;
    publishTweetBtn.style.opacity = (text.length === 0 || remaining < 0) ? '0.5' : '1';
}

// Submit tweet - Open Twitter Intent URL
function submitTweet() {
    const text = tweetTextarea.value;
    if (text.length === 0 || text.length > 280) return;
    
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(twitterUrl, '_blank');
    
    closeTweetModal();
    showToast('Redirected to Twitter to publish your tweet!');
}

// Show feedback Toast notification
function showToast(message) {
    toastMessage.textContent = message;
    toast.style.display = 'flex';
    
    setTimeout(() => {
        toast.style.opacity = '1';
    }, 50);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => {
            toast.style.display = 'none';
        }, 300);
    }, 4000);
}

// Utility to normalize date strings
function formatDate(dateStr) {
    return dateStr;
}

// Copy update details to clipboard
function copyToClipboard(text, buttonElement) {
    navigator.clipboard.writeText(text).then(() => {
        // Success feedback state
        buttonElement.classList.add('success');
        const originalHtml = buttonElement.innerHTML;
        buttonElement.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
        showToast('Copied update text to clipboard!');
        
        setTimeout(() => {
            buttonElement.classList.remove('success');
            buttonElement.innerHTML = originalHtml;
        }, 2000);
    }).catch(err => {
        console.error('Failed to copy text: ', err);
        showToast('Failed to copy to clipboard.');
    });
}

// Export currently filtered release notes to CSV file
function exportToCSV() {
    if (allReleaseNotes.length === 0) return;
    
    // We'll export the currently filtered/searched list of updates
    const filteredEntries = [];
    allReleaseNotes.forEach(entry => {
        const matchingUpdates = entry.updates.filter(update => {
            if (activeTypeFilter !== 'all') {
                if (activeTypeFilter === 'Changed/Other') {
                    if (['Feature', 'Issue', 'Deprecation'].includes(update.type)) {
                        return false;
                    }
                } else if (update.type !== activeTypeFilter) {
                    return false;
                }
            }
            if (searchQuery) {
                const textMatch = update.plain_text.toLowerCase().includes(searchQuery);
                const typeMatch = update.type.toLowerCase().includes(searchQuery);
                return textMatch || typeMatch;
            }
            return true;
        });
        
        if (matchingUpdates.length > 0) {
            filteredEntries.push({
                ...entry,
                updates: matchingUpdates
            });
        }
    });
    
    if (filteredEntries.length === 0) {
        showToast('No data matches the current filters to export!');
        return;
    }
    
    // Construct CSV rows
    const headers = ['Date', 'Type', 'Update Details', 'Official Link'];
    const rows = [headers];
    
    filteredEntries.forEach(entry => {
        entry.updates.forEach(update => {
            rows.push([
                entry.date,
                update.type,
                update.plain_text,
                entry.link
            ]);
        });
    });
    
    // Escape cell values and compile into CSV
    const csvContent = rows.map(row => 
        row.map(val => {
            const cell = val === null || val === undefined ? '' : String(val);
            return `"${cell.replace(/"/g, '""')}"`;
        }).join(',')
    ).join('\r\n');
    
    // Trigger download of the CSV
    try {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        
        let filename = 'bigquery_release_notes';
        if (activeTypeFilter !== 'all') {
            filename += `_${activeTypeFilter.toLowerCase().replace('/', '_')}`;
        }
        if (searchQuery) {
            filename += `_search`;
        }
        filename += '.csv';
        
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        showToast(`Exported ${rows.length - 1} updates to CSV!`);
    } catch (error) {
        console.error('CSV Export failed:', error);
        showToast('Failed to export CSV.');
    }
}
