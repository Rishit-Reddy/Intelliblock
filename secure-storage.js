/**
 * Secure Storage Manager for API Keys
 * 
 * Security Approach:
 * 1. Uses Chrome Storage API (sync) - encrypted by Chrome at rest
 * 2. Additional XOR obfuscation layer (not encryption, but prevents casual inspection)
 * 3. API keys never leave user's browser except to call LLM APIs
 * 4. No transmission to any IntelliBlock servers
 * 
 * Note: Chrome Storage API is encrypted by Chrome itself when synced across devices
 * using the user's Google account credentials. This provides transport security.
 */

class SecureStorage {
  constructor() {
    // Generate a device-specific key for obfuscation (stored locally, not synced)
    this.initObfuscationKey();
  }

  /**
   * Initialize or retrieve device-specific obfuscation key
   */
  async initObfuscationKey() {
    const result = await chrome.storage.local.get(['obfuscation_key']);
    if (!result.obfuscation_key) {
      // Generate a random key unique to this device
      const key = this.generateRandomKey(32);
      await chrome.storage.local.set({ obfuscation_key: key });
      this.obfuscationKey = key;
    } else {
      this.obfuscationKey = result.obfuscation_key;
    }
  }

  /**
   * Generate a random key for obfuscation
   */
  generateRandomKey(length) {
    const array = new Uint8Array(length);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Simple XOR obfuscation (not encryption, just obfuscation)
   * Prevents casual inspection of stored data
   */
  obfuscate(text) {
    if (!this.obfuscationKey) {
      throw new Error('Obfuscation key not initialized');
    }
    
    const textBytes = new TextEncoder().encode(text);
    const keyBytes = new TextEncoder().encode(this.obfuscationKey);
    const obfuscated = new Uint8Array(textBytes.length);
    
    for (let i = 0; i < textBytes.length; i++) {
      obfuscated[i] = textBytes[i] ^ keyBytes[i % keyBytes.length];
    }
    
    // Convert to base64 for storage
    return btoa(String.fromCharCode(...obfuscated));
  }

  /**
   * Reverse the obfuscation
   */
  deobfuscate(obfuscatedText) {
    if (!this.obfuscationKey) {
      throw new Error('Obfuscation key not initialized');
    }
    
    // Decode from base64
    const obfuscated = new Uint8Array(
      atob(obfuscatedText).split('').map(char => char.charCodeAt(0))
    );
    const keyBytes = new TextEncoder().encode(this.obfuscationKey);
    const original = new Uint8Array(obfuscated.length);
    
    for (let i = 0; i < obfuscated.length; i++) {
      original[i] = obfuscated[i] ^ keyBytes[i % keyBytes.length];
    }
    
    return new TextDecoder().decode(original);
  }

  /**
   * Securely store the API key
   * @param {string} apiKey - The user's OpenAI/Anthropic API key
   * @param {string} provider - 'openai' or 'anthropic'
   */
  async storeApiKey(apiKey, provider = 'openai') {
    if (!apiKey || typeof apiKey !== 'string') {
      throw new Error('Invalid API key');
    }

    // Wait for obfuscation key to be ready
    if (!this.obfuscationKey) {
      await this.initObfuscationKey();
    }

    // Obfuscate the API key
    const obfuscated = this.obfuscate(apiKey);
    
    // Store in Chrome sync storage (encrypted by Chrome)
    await chrome.storage.sync.set({
      [`api_key_${provider}`]: obfuscated,
      [`api_key_${provider}_set`]: true, // Flag to indicate key exists
      [`api_key_${provider}_timestamp`]: Date.now()
    });

    console.log(`✓ API key for ${provider} stored securely`);
  }

  /**
   * Retrieve and decrypt the API key
   * @param {string} provider - 'openai' or 'anthropic'
   * @returns {Promise<string|null>} The API key or null if not found
   */
  async getApiKey(provider = 'openai') {
    // Wait for obfuscation key to be ready
    if (!this.obfuscationKey) {
      await this.initObfuscationKey();
    }

    const result = await chrome.storage.sync.get([`api_key_${provider}`]);
    const obfuscated = result[`api_key_${provider}`];
    
    if (!obfuscated) {
      return null;
    }

    try {
      return this.deobfuscate(obfuscated);
    } catch (error) {
      console.error('Failed to retrieve API key:', error);
      return null;
    }
  }

  /**
   * Check if API key exists without retrieving it
   * @param {string} provider - 'openai' or 'anthropic'
   */
  async hasApiKey(provider = 'openai') {
    const result = await chrome.storage.sync.get([`api_key_${provider}_set`]);
    return result[`api_key_${provider}_set`] === true;
  }

  /**
   * Delete the stored API key
   * @param {string} provider - 'openai' or 'anthropic'
   */
  async deleteApiKey(provider = 'openai') {
    await chrome.storage.sync.remove([
      `api_key_${provider}`,
      `api_key_${provider}_set`,
      `api_key_${provider}_timestamp`
    ]);
    console.log(`✓ API key for ${provider} deleted`);
  }

  /**
   * Validate API key format (basic check)
   */
  validateApiKeyFormat(apiKey, provider = 'openai') {
    if (!apiKey || typeof apiKey !== 'string') {
      return { valid: false, error: 'API key must be a string' };
    }

    if (provider === 'openai') {
      // OpenAI keys start with 'sk-'
      if (!apiKey.startsWith('sk-')) {
        return { valid: false, error: 'OpenAI API keys must start with "sk-"' };
      }
      if (apiKey.length < 40) {
        return { valid: false, error: 'API key seems too short' };
      }
    } else if (provider === 'anthropic') {
      // Anthropic keys start with 'sk-ant-'
      if (!apiKey.startsWith('sk-ant-')) {
        return { valid: false, error: 'Anthropic API keys must start with "sk-ant-"' };
      }
    }

    return { valid: true };
  }

  /**
   * Store user preferences (not sensitive)
   */
  async storePreferences(preferences) {
    await chrome.storage.sync.set({ user_preferences: preferences });
  }

  /**
   * Get user preferences
   */
  async getPreferences() {
    const result = await chrome.storage.sync.get(['user_preferences']);
    return result.user_preferences || {
      provider: 'openai',
      model: 'gpt-4-turbo-preview',
      blockingSensitivity: 'balanced', // strict, balanced, lenient
      goals: [],
      productiveTopics: [],
      enabled: true
    };
  }

  /**
   * Store cache data (content analysis results)
   */
  async cacheAnalysis(contentId, result) {
    const cache = await this.getCache();
    cache[contentId] = {
      ...result,
      timestamp: Date.now()
    };

    // Keep only last 1000 entries
    const entries = Object.entries(cache);
    if (entries.length > 1000) {
      // Sort by timestamp and keep newest 1000
      const sorted = entries.sort((a, b) => b[1].timestamp - a[1].timestamp);
      const newCache = Object.fromEntries(sorted.slice(0, 1000));
      await chrome.storage.local.set({ analysis_cache: newCache });
    } else {
      await chrome.storage.local.set({ analysis_cache: cache });
    }
  }

  /**
   * Get cached analysis result
   */
  async getCachedAnalysis(contentId) {
    const cache = await this.getCache();
    const result = cache[contentId];
    
    if (!result) return null;
    
    // Cache expires after 7 days
    const age = Date.now() - result.timestamp;
    if (age > 7 * 24 * 60 * 60 * 1000) {
      return null;
    }
    
    return result;
  }

  /**
   * Get full cache
   */
  async getCache() {
    const result = await chrome.storage.local.get(['analysis_cache']);
    return result.analysis_cache || {};
  }

  /**
   * Clear cache
   */
  async clearCache() {
    await chrome.storage.local.remove(['analysis_cache']);
  }

  /**
   * Store statistics
   */
  async updateStats(blocked = false) {
    const stats = await this.getStats();
    
    if (blocked) {
      stats.totalBlocked++;
      stats.blockedToday++;
    } else {
      stats.totalAllowed++;
    }
    
    stats.lastUpdated = Date.now();
    
    await chrome.storage.local.set({ statistics: stats });
  }

  /**
   * Get statistics
   */
  async getStats() {
    const result = await chrome.storage.local.get(['statistics']);
    return result.statistics || {
      totalBlocked: 0,
      totalAllowed: 0,
      blockedToday: 0,
      lastUpdated: Date.now()
    };
  }
}

// Export singleton instance
const secureStorage = new SecureStorage();

// Make it available globally in the extension
if (typeof globalThis !== 'undefined') {
  globalThis.secureStorage = secureStorage;
}

export default secureStorage;
