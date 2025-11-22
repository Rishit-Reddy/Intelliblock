/**
 * Content Script for Instagram
 * Analyzes Instagram posts, reels, and stories
 */

(function() {
  'use strict';

  console.log('IntelliBlock Instagram content script loaded');

  let lastAnalyzedUrl = null;
  let analysisInProgress = false;

  /**
   * Extract Instagram content metadata using Open Graph tags
   */
  function extractMetadata() {
    const url = window.location.href;
    
    // Extract from Open Graph meta tags (most reliable for reels)
    const ogTitle = document.querySelector('meta[property="og:title"]')?.content || '';
    const ogDescription = document.querySelector('meta[property="og:description"]')?.content || '';
    const ogImage = document.querySelector('meta[property="og:image"]')?.content || '';
    
    // Fallback to page elements
    let description = ogDescription || ogTitle;
    if (!description) {
      const captionElement = document.querySelector('h1') || 
                            document.querySelector('[class*="Caption"]') ||
                            document.querySelector('span[dir="auto"]');
      if (captionElement) {
        description = captionElement.textContent?.trim().substring(0, 500) || '';
      }
    }

    // Extract author from og:title or page elements
    let author = '';
    if (ogTitle && ogTitle.includes(' on Instagram:')) {
      author = ogTitle.split(' on Instagram:')[0].trim();
    } else {
      const authorElement = document.querySelector('a[role="link"] span') ||
                           document.querySelector('[class*="UsernameText"]');
      if (authorElement) {
        author = authorElement.textContent?.trim() || 'Unknown';
      }
    }

    // Determine content type
    let contentType = 'post';
    if (url.includes('/reel/') || url.includes('/reels/')) {
      contentType = 'reel';
    } else if (url.includes('/stories/')) {
      contentType = 'story';
    } else if (url.includes('/explore/')) {
      contentType = 'explore';
    }

    return {
      platform: 'instagram',
      url: url,
      title: `${contentType} by ${author}`,
      description: description || `Instagram ${contentType}`,
      author: author,
      category: contentType,
      tags: [contentType, 'social-media']
    };
  }

  /**
   * Analyze current content
   */
  async function analyzeContent() {
    const url = window.location.href;
    
    // Skip if already analyzed or on main feed
    if (lastAnalyzedUrl === url || url === 'https://www.instagram.com/' || analysisInProgress) {
      return;
    }

    // Only analyze specific content pages
    if (!url.includes('/p/') && !url.includes('/reel/') && !url.includes('/reels/') && !url.includes('/stories/')) {
      return;
    }

    lastAnalyzedUrl = url;
    analysisInProgress = true;

    console.log('🔍 Analyzing Instagram content...');

    try {
      // Check if extension context is available
      if (!chrome.runtime || !chrome.runtime.id) {
        console.error('❌ Extension context lost - reload extension');
        analysisInProgress = false;
        return;
      }

      const metadata = extractMetadata();
      console.log('📊 Metadata extracted:', metadata);
      
      const response = await chrome.runtime.sendMessage({
        type: 'ANALYZE_CONTENT',
        content: metadata
      });

      console.log('📡 Response received:', response);

      if (response.success && response.shouldBlock) {
        console.log('❌ Content blocked:', response.analysis.reasoning);
        blockContent(response.analysis);
      } else if (response.success) {
        console.log('✅ Content allowed:', response.analysis.reasoning);
      } else {
        console.error('❌ Analysis failed:', response.error);
      }
    } catch (error) {
      console.error('❌ Failed to analyze Instagram content:', error);
      // If it's a connection error, it might be Instagram blocking us
      if (error.message?.includes('Extension context invalidated')) {
        console.error('🔄 Extension needs reload - go to chrome://extensions/');
      }
    } finally {
      analysisInProgress = false;
    }
  }

  /**
   * Block Instagram content
   */
  function blockContent(analysis) {
    // Check if already blocked
    if (document.getElementById('intelliblock-overlay')) {
      return;
    }

    const overlay = document.createElement('div');
    overlay.id = 'intelliblock-overlay';
    overlay.innerHTML = `
      <div class="intelliblock-modal">
        <div class="intelliblock-header">
          <div class="intelliblock-icon">🚫</div>
          <h2>Content Blocked - Stay Focused</h2>
        </div>
        
        <div class="intelliblock-body">
          <p class="intelliblock-reason">
            <strong>Why blocked:</strong> ${analysis.reasoning}
          </p>
          
          <div class="intelliblock-details">
            <span class="intelliblock-badge">Category: ${analysis.category}</span>
            <span class="intelliblock-badge">Confidence: ${analysis.confidence}%</span>
          </div>
          
          <p class="intelliblock-motivation">
            💡 <em>Your productivity goals are more important than scrolling.</em>
          </p>
        </div>
        
        <div class="intelliblock-actions">
          <button id="intelliblock-go-back" class="intelliblock-btn intelliblock-btn-primary">
            ← Go Back
          </button>
          <button id="intelliblock-allow-once" class="intelliblock-btn intelliblock-btn-secondary">
            Allow Once
          </button>
        </div>
        
        <div class="intelliblock-footer">
          <small>IntelliBlock • <a href="#" id="intelliblock-settings">Settings</a></small>
        </div>
      </div>
    `;

    const styles = document.createElement('style');
    styles.textContent = `
      #intelliblock-overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.95);
        z-index: 999999;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }
      
      .intelliblock-modal {
        background: #1e1e1e;
        border-radius: 16px;
        padding: 40px;
        max-width: 600px;
        width: 90%;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
        color: #ffffff;
      }
      
      .intelliblock-header {
        text-align: center;
        margin-bottom: 30px;
      }
      
      .intelliblock-icon {
        font-size: 64px;
        margin-bottom: 20px;
      }
      
      .intelliblock-header h2 {
        margin: 0;
        font-size: 28px;
        font-weight: 600;
        color: #ffffff;
      }
      
      .intelliblock-body {
        margin-bottom: 30px;
      }
      
      .intelliblock-reason {
        background: #2a2a2a;
        padding: 20px;
        border-radius: 8px;
        margin-bottom: 20px;
        line-height: 1.6;
        color: #e0e0e0;
      }
      
      .intelliblock-details {
        display: flex;
        gap: 10px;
        margin-bottom: 20px;
        flex-wrap: wrap;
      }
      
      .intelliblock-badge {
        background: #3a3a3a;
        padding: 6px 12px;
        border-radius: 20px;
        font-size: 14px;
        color: #a0a0a0;
      }
      
      .intelliblock-motivation {
        text-align: center;
        font-size: 16px;
        color: #9ca3af;
        font-style: italic;
      }
      
      .intelliblock-actions {
        display: flex;
        gap: 12px;
        flex-direction: column;
        margin-bottom: 20px;
      }
      
      .intelliblock-btn {
        padding: 14px 24px;
        border: none;
        border-radius: 8px;
        font-size: 16px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s;
      }
      
      .intelliblock-btn-primary {
        background: #3b82f6;
        color: white;
      }
      
      .intelliblock-btn-primary:hover {
        background: #2563eb;
        transform: translateY(-1px);
      }
      
      .intelliblock-btn-secondary {
        background: #4b5563;
        color: white;
      }
      
      .intelliblock-btn-secondary:hover {
        background: #6b7280;
      }
      
      .intelliblock-footer {
        text-align: center;
        color: #6b7280;
      }
      
      .intelliblock-footer a {
        color: #3b82f6;
        text-decoration: none;
      }
      
      .intelliblock-footer a:hover {
        text-decoration: underline;
      }
    `;

    document.head.appendChild(styles);
    document.body.appendChild(overlay);

    // Event listeners
    document.getElementById('intelliblock-go-back')?.addEventListener('click', () => {
      window.history.back();
    });

    document.getElementById('intelliblock-allow-once')?.addEventListener('click', () => {
      overlay.remove();
    });

    document.getElementById('intelliblock-settings')?.addEventListener('click', (e) => {
      e.preventDefault();
      chrome.runtime.openOptionsPage();
    });
  }

  // Observe URL changes (Instagram is SPA)
  let lastUrl = location.href;
  console.log('🎯 Initial URL:', lastUrl);
  
  new MutationObserver(() => {
    const url = location.href;
    if (url !== lastUrl) {
      console.log('🔄 URL changed:', url);
      lastUrl = url;
      lastAnalyzedUrl = null;
      
      setTimeout(() => {
        console.log('⏰ Checking if should analyze:', url);
        if (url.includes('/p/') || url.includes('/reel/') || url.includes('/reels/') || url.includes('/stories/')) {
          console.log('✅ URL matches, starting analysis');
          analyzeContent();
        } else {
          console.log('⏭️ URL does not match, skipping');
        }
      }, 1500);
    }
  }).observe(document, { subtree: true, childList: true });

  // Initial check
  console.log('⏰ Setting up initial check...');
  setTimeout(() => {
    const url = location.href;
    console.log('🔍 Initial check for URL:', url);
    if (url.includes('/p/') || url.includes('/reel/') || url.includes('/reels/') || url.includes('/stories/')) {
      console.log('✅ Initial URL matches, starting analysis');
      analyzeContent();
    } else {
      console.log('⏭️ Initial URL does not match pattern');
    }
  }, 2000);

})();
