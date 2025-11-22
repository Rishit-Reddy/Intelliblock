/**
 * Popup JavaScript
 */

// Load statistics and settings
async function loadData() {
  try {
    // Get preferences
    const prefsResult = await chrome.storage.sync.get(['user_preferences']);
    const prefs = prefsResult.user_preferences || {};
    
    // Update toggle state
    const toggle = document.getElementById('toggle-extension');
    const statusDot = document.getElementById('status-dot');
    const statusText = document.getElementById('status-text');
    
    if (prefs.enabled) {
      toggle.classList.add('active');
      statusDot.classList.remove('disabled');
      statusText.textContent = 'Active';
    } else {
      toggle.classList.remove('active');
      statusDot.classList.add('disabled');
      statusText.textContent = 'Disabled';
    }
    
    // Check if API key is configured
    const provider = prefs.provider || 'openai';
    const hasKeyResult = await chrome.storage.sync.get([`api_key_${provider}_set`]);
    
    if (!hasKeyResult[`api_key_${provider}_set`]) {
      document.getElementById('config-warning').style.display = 'block';
    }
    
    // Load statistics
    const statsResult = await chrome.storage.local.get(['statistics']);
    const stats = statsResult.statistics || {
      totalBlocked: 0,
      totalAllowed: 0,
      blockedToday: 0
    };
    
    document.getElementById('stat-blocked-today').textContent = stats.blockedToday || 0;
    document.getElementById('stat-total-blocked').textContent = stats.totalBlocked || 0;
    document.getElementById('stat-total-allowed').textContent = stats.totalAllowed || 0;
    
  } catch (error) {
    console.error('Failed to load data:', error);
  }
}

// Toggle extension on/off
async function toggleExtension() {
  try {
    const prefsResult = await chrome.storage.sync.get(['user_preferences']);
    const prefs = prefsResult.user_preferences || {};
    
    prefs.enabled = !prefs.enabled;
    
    await chrome.storage.sync.set({ user_preferences: prefs });
    
    // Update UI
    const toggle = document.getElementById('toggle-extension');
    const statusDot = document.getElementById('status-dot');
    const statusText = document.getElementById('status-text');
    
    if (prefs.enabled) {
      toggle.classList.add('active');
      statusDot.classList.remove('disabled');
      statusText.textContent = 'Active';
    } else {
      toggle.classList.remove('active');
      statusDot.classList.add('disabled');
      statusText.textContent = 'Disabled';
    }
    
  } catch (error) {
    console.error('Failed to toggle extension:', error);
  }
}

// Clear cache
async function clearCache() {
  if (!confirm('Clear analysis cache?')) {
    return;
  }
  
  try {
    await chrome.storage.local.remove(['analysis_cache']);
    alert('Cache cleared!');
  } catch (error) {
    console.error('Failed to clear cache:', error);
    alert('Failed to clear cache');
  }
}

// Open settings
function openSettings() {
  chrome.runtime.openOptionsPage();
}

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  
  document.getElementById('toggle-extension').addEventListener('click', toggleExtension);
  document.getElementById('open-settings').addEventListener('click', openSettings);
  document.getElementById('open-settings-link').addEventListener('click', (e) => {
    e.preventDefault();
    openSettings();
  });
  document.getElementById('clear-cache').addEventListener('click', clearCache);
});
