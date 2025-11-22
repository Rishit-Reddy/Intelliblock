/**
 * Background Service Worker
 * Handles LLM API calls, content analysis, and blocking decisions
 */

import secureStorage from './secure-storage.js';

// LLM API Handler
class LLMAnalyzer {
  constructor() {
    this.openaiEndpoint = 'https://api.openai.com/v1/chat/completions';
    this.anthropicEndpoint = 'https://api.anthropic.com/v1/messages';
  }

  /**
   * Analyze content using LLM
   * @param {Object} content - Content metadata to analyze
   * @param {Object} userProfile - User's productivity profile
   * @returns {Promise<Object>} Analysis result
   */
  async analyzeContent(content, userProfile) {
    const { provider, model } = userProfile;
    
    // Check cache first
    const cacheKey = this.generateCacheKey(content);
    const cached = await secureStorage.getCachedAnalysis(cacheKey);
    if (cached) {
      console.log('✓ Using cached analysis');
      return cached;
    }

    // Get API key
    const apiKey = await secureStorage.getApiKey(provider);
    if (!apiKey) {
      throw new Error('API key not found. Please configure in settings.');
    }

    // Build prompt
    const prompt = this.buildPrompt(content, userProfile);
    
    // Call appropriate API
    let result;
    if (provider === 'openai') {
      result = await this.callOpenAI(apiKey, model, prompt);
    } else if (provider === 'anthropic') {
      result = await this.callAnthropic(apiKey, model, prompt);
    } else {
      throw new Error(`Unsupported provider: ${provider}`);
    }

    // Cache the result
    await secureStorage.cacheAnalysis(cacheKey, result);
    
    return result;
  }

  /**
   * Generate cache key from content
   */
  generateCacheKey(content) {
    const key = `${content.platform}_${content.url || content.id || ''}`;
    return btoa(key).substring(0, 64); // Use base64 hash
  }

  /**
   * Build the LLM prompt
   */
  buildPrompt(content, userProfile) {
    const text = content.title?.substring(0,50) || content.description?.substring(0,50) || '';
    const goals = userProfile.goals?.join(',').substring(0,30) || 'productivity';
    return `User goal: ${goals}
Content: ${text}

Classify as PRODUCTIVE or UNPRODUCTIVE. Return ONLY valid JSON with no prose or code blocks:
{"classification":"PRODUCTIVE","confidence":85,"reasoning":"brief explanation","category":"edu"}`;
  }

  /**
   * Call OpenAI API
   */
  async callOpenAI(apiKey, model, prompt) {
    const response = await fetch(this.openaiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model || 'gpt-5-nano',
        messages: [{
          role: 'user',
          content: prompt
        }],
        response_format: { type: "json_object" },
        max_completion_tokens: 1000
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`OpenAI API error: ${error.error?.message || response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;
    
    // Check for empty response
    if (!content || content.trim().length === 0) {
      console.error('❌ LLM returned empty content');
      console.error('Finish reason:', data.choices[0].finish_reason);
      console.error('Usage:', data.usage);
      throw new Error('LLM returned empty content');
    }
    
    // Parse JSON response (response_format ensures it's valid JSON)
    try {
      const result = JSON.parse(content);
      return {
        classification: result.classification,
        confidence: result.confidence,
        reasoning: result.reasoning,
        category: result.category,
        timestamp: Date.now()
      };
    } catch (e) {
      console.error('❌ Failed to parse JSON:', e.message);
      console.error('Content:', content);
      throw new Error(`Invalid JSON from LLM: ${e.message}`);
    }
  }

  /**
   * Call Anthropic Claude API
   */
  async callAnthropic(apiKey, model, prompt) {
    const response = await fetch(this.anthropicEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: model || 'claude-3-haiku-20240307',
        max_tokens: 300,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Anthropic API error: ${error.error?.message || response.statusText}`);
    }

    const data = await response.json();
    const content = data.content[0].text;
    
    // Check for empty response
    if (!content || content.trim().length === 0) {
      console.error('❌ Claude returned empty content');
      throw new Error('Claude returned empty content');
    }
    
    // Parse JSON response
    try {
      // Claude might wrap in markdown code blocks
      let jsonStr = content.trim();
      if (jsonStr.startsWith('```')) {
        jsonStr = jsonStr.replace(/```json?\n?/g, '').replace(/```$/g, '').trim();
      }
      
      const result = JSON.parse(jsonStr);
      return {
        classification: result.classification,
        confidence: result.confidence,
        reasoning: result.reasoning,
        category: result.category,
        timestamp: Date.now()
      };
    } catch (e) {
      console.error('❌ Failed to parse JSON:', e.message);
      console.error('Content:', content);
      throw new Error(`Invalid JSON from Claude: ${e.message}`);
    }
  }

  /**
   * Determine if content should be blocked based on analysis
   */
  shouldBlock(analysis, sensitivity = 'balanced') {
    if (analysis.classification === 'PRODUCTIVE') {
      return false;
    }

    // Apply sensitivity threshold
    const thresholds = {
      strict: 40,   // Block if 40%+ confidence it's unproductive
      balanced: 60, // Block if 60%+ confidence
      lenient: 80   // Block only if 80%+ confidence
    };

    const threshold = thresholds[sensitivity] || thresholds.balanced;
    return analysis.confidence >= threshold;
  }
}

// Initialize analyzer
const analyzer = new LLMAnalyzer();

// Message handler for content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background received message:', request.type);

  // Handle async responses
  (async () => {
    try {
      switch (request.type) {
        case 'ANALYZE_CONTENT':
          await handleAnalyzeContent(request, sender, sendResponse);
          break;
        
        case 'GET_PREFERENCES':
          const prefs = await secureStorage.getPreferences();
          sendResponse({ success: true, preferences: prefs });
          break;
        
        case 'UPDATE_STATS':
          await secureStorage.updateStats(request.blocked);
          sendResponse({ success: true });
          break;
        
        case 'GET_STATS':
          const stats = await secureStorage.getStats();
          sendResponse({ success: true, stats });
          break;

        default:
          sendResponse({ success: false, error: 'Unknown message type' });
      }
    } catch (error) {
      console.error('Error handling message:', error);
      sendResponse({ success: false, error: error.message });
    }
  })();

  // Return true to indicate async response
  return true;
});

/**
 * Handle content analysis request
 */
async function handleAnalyzeContent(request, sender, sendResponse) {
  try {
    // Get user preferences
    const userProfile = await secureStorage.getPreferences();
    
    // Check if extension is enabled
    if (!userProfile.enabled) {
      sendResponse({ 
        success: true, 
        shouldBlock: false,
        reason: 'Extension is disabled'
      });
      return;
    }

    // Check if API key is configured
    const hasKey = await secureStorage.hasApiKey(userProfile.provider);
    if (!hasKey) {
      sendResponse({ 
        success: false, 
        error: 'API key not configured. Please set up in extension settings.'
      });
      return;
    }

    // Analyze content
    const analysis = await analyzer.analyzeContent(request.content, userProfile);
    
    // Determine if should block
    const shouldBlock = analyzer.shouldBlock(analysis, userProfile.blockingSensitivity);
    
    // Update statistics
    await secureStorage.updateStats(shouldBlock);
    
    // Send response
    sendResponse({
      success: true,
      shouldBlock,
      analysis,
      tabId: sender.tab?.id
    });

  } catch (error) {
    console.error('Analysis failed:', error);
    sendResponse({
      success: false,
      error: error.message,
      shouldBlock: false // Fail open - don't block on errors
    });
  }
}

// Handle extension installation
chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    console.log('IntelliBlock installed!');
    
    // Initialize storage
    await secureStorage.initObfuscationKey();
    
    // Set default preferences
    await secureStorage.storePreferences({
      provider: 'openai',
      model: 'gpt-5-nano',
      blockingSensitivity: 'balanced',
      goals: [],
      productiveTopics: [],
      enabled: false // Start disabled until API key is set
    });
    
    // Open options page for setup
    chrome.runtime.openOptionsPage();
  }
});

// Keep service worker alive
chrome.runtime.onStartup.addListener(() => {
  console.log('IntelliBlock service worker started');
});

console.log('✓ IntelliBlock background service worker loaded');
