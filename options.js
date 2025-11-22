/**
 * Options Page JavaScript
 */

// Import secure storage (in real extension, would use chrome.runtime.getBackgroundPage)
// For now, we'll use chrome.storage directly

let currentProvider = 'openai';

// Show toast notification
function showToast(message, duration = 3000) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  
  setTimeout(() => {
    toast.classList.remove('show');
  }, duration);
}

// Update provider-specific UI
function updateProviderUI() {
  const provider = document.getElementById('provider').value;
  const modelSelect = document.getElementById('model');
  const helpText = document.getElementById('api-key-help');
  
  currentProvider = provider;
  
  if (provider === 'openai') {
    modelSelect.innerHTML = `
      <option value="gpt-5-nano">GPT-5 Nano (cheapest - $0.05/$0.40)</option>
      <option value="gpt-4.1-nano">GPT-4.1 Nano ($0.10/$0.40)</option>
      <option value="gpt-4o-mini">GPT-4o Mini ($0.15/$0.60)</option>
      <option value="gpt-4o">GPT-4o ($2.50/$10.00)</option>
      <option value="o3-mini">O3 Mini ($1.10/$4.40)</option>
    `;
    helpText.innerHTML = 'Get your key from <a href="https://platform.openai.com/api-keys" target="_blank">OpenAI</a>';
  } else if (provider === 'anthropic') {
    modelSelect.innerHTML = `
      <option value="claude-3-haiku-20240307">Claude 3 Haiku (cheapest)</option>
      <option value="claude-3-sonnet-20240229">Claude 3 Sonnet</option>
      <option value="claude-3-opus-20240229">Claude 3 Opus</option>
    `;
    helpText.innerHTML = 'Get your key from <a href="https://console.anthropic.com/" target="_blank">Anthropic</a>';
  }
}

// Load saved settings
async function loadSettings() {
  try {
    // Get preferences from storage
    const result = await chrome.storage.sync.get(['user_preferences']);
    const prefs = result.user_preferences || {};
    
    // Set provider and model
    if (prefs.provider) {
      document.getElementById('provider').value = prefs.provider;
      currentProvider = prefs.provider;
      updateProviderUI();
    }
    if (prefs.model) {
      document.getElementById('model').value = prefs.model;
    }
    
    // Set goals
    if (prefs.goals && prefs.goals.length > 0) {
      document.getElementById('goals').value = prefs.goals.join('\n');
    }
    
    // Set productive topics
    if (prefs.productiveTopics && prefs.productiveTopics.length > 0) {
      document.getElementById('productive-topics').value = prefs.productiveTopics.join(', ');
    }
    
    // Set blocking sensitivity
    if (prefs.blockingSensitivity) {
      const radio = document.querySelector(`input[name="sensitivity"][value="${prefs.blockingSensitivity}"]`);
      if (radio) radio.checked = true;
    }
    
    // Check if API key exists
    const hasKey = await chrome.storage.sync.get([`api_key_${currentProvider}_set`]);
    if (hasKey[`api_key_${currentProvider}_set`]) {
      const statusDiv = document.getElementById('api-key-status');
      statusDiv.textContent = '✓ API key is configured';
      statusDiv.className = 'status-message success';
    }
    
    // Load statistics
    await loadStatistics();
    
  } catch (error) {
    console.error('Failed to load settings:', error);
    showToast('Failed to load settings');
  }
}

// Load statistics
async function loadStatistics() {
  try {
    const result = await chrome.storage.local.get(['statistics']);
    const stats = result.statistics || { totalBlocked: 0, totalAllowed: 0, blockedToday: 0 };
    
    document.getElementById('stat-blocked').textContent = stats.totalBlocked;
    document.getElementById('stat-allowed').textContent = stats.totalAllowed;
    document.getElementById('stat-today').textContent = stats.blockedToday;
  } catch (error) {
    console.error('Failed to load statistics:', error);
  }
}

// Save API key
async function saveApiKey() {
  const provider = document.getElementById('provider').value;
  const apiKey = document.getElementById('api-key').value.trim();
  const model = document.getElementById('model').value;
  const statusDiv = document.getElementById('api-key-status');
  
  if (!apiKey) {
    statusDiv.textContent = '⚠️ Please enter an API key';
    statusDiv.className = 'status-message error';
    return;
  }
  
  // Basic validation
  if (provider === 'openai' && !apiKey.startsWith('sk-')) {
    statusDiv.textContent = '⚠️ OpenAI API keys must start with "sk-"';
    statusDiv.className = 'status-message error';
    return;
  }
  
  if (provider === 'anthropic' && !apiKey.startsWith('sk-ant-')) {
    statusDiv.textContent = '⚠️ Anthropic API keys must start with "sk-ant-"';
    statusDiv.className = 'status-message error';
    return;
  }
  
  try {
    // Send message to background to store key
    const response = await chrome.runtime.sendMessage({
      type: 'STORE_API_KEY',
      provider,
      apiKey,
      model
    });
    
    // For now, store directly since we don't have message handler yet
    // Generate obfuscation key
    const obfKey = await getOrCreateObfuscationKey();
    const obfuscated = simpleObfuscate(apiKey, obfKey);
    
    await chrome.storage.sync.set({
      [`api_key_${provider}`]: obfuscated,
      [`api_key_${provider}_set`]: true,
      [`api_key_${provider}_timestamp`]: Date.now()
    });
    
    // Update preferences with provider and model
    const prefs = await chrome.storage.sync.get(['user_preferences']);
    const updatedPrefs = {
      ...(prefs.user_preferences || {}),
      provider,
      model,
      enabled: true
    };
    await chrome.storage.sync.set({ user_preferences: updatedPrefs });
    
    statusDiv.textContent = '✓ API key saved securely';
    statusDiv.className = 'status-message success';
    
    // Clear input for security
    document.getElementById('api-key').value = '';
    
    showToast('API configuration saved successfully!');
    
  } catch (error) {
    console.error('Failed to save API key:', error);
    statusDiv.textContent = '❌ Failed to save API key';
    statusDiv.className = 'status-message error';
  }
}

// Simple obfuscation helpers
async function getOrCreateObfuscationKey() {
  const result = await chrome.storage.local.get(['obfuscation_key']);
  if (result.obfuscation_key) {
    return result.obfuscation_key;
  }
  
  const key = generateRandomKey(32);
  await chrome.storage.local.set({ obfuscation_key: key });
  return key;
}

function generateRandomKey(length) {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

function simpleObfuscate(text, key) {
  const textBytes = new TextEncoder().encode(text);
  const keyBytes = new TextEncoder().encode(key);
  const obfuscated = new Uint8Array(textBytes.length);
  
  for (let i = 0; i < textBytes.length; i++) {
    obfuscated[i] = textBytes[i] ^ keyBytes[i % keyBytes.length];
  }
  
  return btoa(String.fromCharCode(...obfuscated));
}

// Save profile
async function saveProfile() {
  const goals = document.getElementById('goals').value
    .split('\n')
    .map(g => g.trim())
    .filter(g => g);
  
  const productiveTopics = document.getElementById('productive-topics').value
    .split(',')
    .map(t => t.trim())
    .filter(t => t);
  
  const sensitivity = document.querySelector('input[name="sensitivity"]:checked').value;
  
  try {
    const result = await chrome.storage.sync.get(['user_preferences']);
    const prefs = result.user_preferences || {};
    
    const updatedPrefs = {
      ...prefs,
      goals,
      productiveTopics,
      blockingSensitivity: sensitivity
    };
    
    await chrome.storage.sync.set({ user_preferences: updatedPrefs });
    
    showToast('Profile saved successfully!');
  } catch (error) {
    console.error('Failed to save profile:', error);
    showToast('Failed to save profile');
  }
}

// Clear cache
async function clearCache() {
  if (!confirm('Are you sure you want to clear the analysis cache?')) {
    return;
  }
  
  try {
    await chrome.storage.local.remove(['analysis_cache']);
    showToast('Cache cleared successfully!');
  } catch (error) {
    console.error('Failed to clear cache:', error);
    showToast('Failed to clear cache');
  }
}

// Delete API key
async function deleteApiKey() {
  if (!confirm('Are you sure you want to delete your API key? You will need to enter it again.')) {
    return;
  }
  
  try {
    const provider = document.getElementById('provider').value;
    await chrome.storage.sync.remove([
      `api_key_${provider}`,
      `api_key_${provider}_set`,
      `api_key_${provider}_timestamp`
    ]);
    
    const statusDiv = document.getElementById('api-key-status');
    statusDiv.textContent = '';
    statusDiv.className = 'status-message';
    
    showToast('API key deleted');
  } catch (error) {
    console.error('Failed to delete API key:', error);
    showToast('Failed to delete API key');
  }
}

// Toggle API key visibility
function toggleKeyVisibility() {
  const input = document.getElementById('api-key');
  input.type = input.type === 'password' ? 'text' : 'password';
}

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
  loadSettings();
  
  document.getElementById('provider').addEventListener('change', updateProviderUI);
  document.getElementById('toggle-key-visibility').addEventListener('click', toggleKeyVisibility);
  document.getElementById('save-api-key').addEventListener('click', saveApiKey);
  document.getElementById('save-profile').addEventListener('click', saveProfile);
  document.getElementById('clear-cache').addEventListener('click', clearCache);
  document.getElementById('delete-api-key').addEventListener('click', deleteApiKey);
  
  document.getElementById('report-issue').addEventListener('click', (e) => {
    e.preventDefault();
    window.open('https://github.com/yourusername/intelliblock/issues', '_blank');
  });
});
