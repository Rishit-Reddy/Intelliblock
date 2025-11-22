/**
 * Content Script for Twitter/X
 * Analyzes tweets and blocks distracting content
 */

(function() {
  'use strict';

  console.log('IntelliBlock Twitter/X content script loaded');

  let lastAnalyzedUrl = null;
  let analysisInProgress = false;

  function extractMetadata() {
    const url = window.location.href;
    
    // Extract from Open Graph meta tags
    const ogTitle = document.querySelector('meta[property="og:title"]')?.content || '';
    const ogDescription = document.querySelector('meta[property="og:description"]')?.content || '';
    
    // Fallback to page elements
    let tweetText = ogDescription || ogTitle;
    if (!tweetText) {
      const tweetElement = document.querySelector('[data-testid="tweetText"]') ||
                          document.querySelector('div[lang]');
      if (tweetElement) {
        tweetText = tweetElement.textContent?.trim().substring(0, 500) || '';
      }
    }

    // Get author
    let author = '';
    if (ogTitle && ogTitle.includes(' on X:')) {
      author = ogTitle.split(' on X:')[0].trim();
    } else {
      const authorElement = document.querySelector('[data-testid="User-Name"] a') ||
                           document.querySelector('a[role="link"]');
      if (authorElement) {
        author = authorElement.textContent?.trim() || 'Unknown';
      }
    }

    return {
      platform: 'twitter',
      url: url,
      title: ogTitle || `Tweet by ${author}`,
      description: tweetText || 'Twitter content',
      author: author || 'Unknown',
      category: 'social-media',
      tags: ['twitter', 'social-media']
    };
  }

  async function analyzeContent() {
    const url = window.location.href;
    
    if (lastAnalyzedUrl === url || analysisInProgress) return;
    if (url === 'https://twitter.com/' || url === 'https://x.com/') return;
    if (!url.includes('/status/')) return;

    lastAnalyzedUrl = url;
    analysisInProgress = true;

    try {
      const metadata = extractMetadata();
      const response = await chrome.runtime.sendMessage({
        type: 'ANALYZE_CONTENT',
        content: metadata
      });

      if (response.success && response.shouldBlock) {
        blockContent(response.analysis);
      }
    } catch (error) {
      console.error('Failed to analyze Twitter content:', error);
    } finally {
      analysisInProgress = false;
    }
  }

  function blockContent(analysis) {
    if (document.getElementById('intelliblock-overlay')) return;

    const overlay = document.createElement('div');
    overlay.id = 'intelliblock-overlay';
    overlay.innerHTML = `
      <div class="intelliblock-modal">
        <div class="intelliblock-header">
          <div class="intelliblock-icon">🚫</div>
          <h2>Content Blocked - Stay Focused</h2>
        </div>
        <div class="intelliblock-body">
          <p class="intelliblock-reason"><strong>Why:</strong> ${analysis.reasoning}</p>
          <div class="intelliblock-details">
            <span class="intelliblock-badge">Confidence: ${analysis.confidence}%</span>
          </div>
          <p class="intelliblock-motivation">💡 <em>Stay focused on your goals.</em></p>
        </div>
        <div class="intelliblock-actions">
          <button id="intelliblock-go-back" class="intelliblock-btn intelliblock-btn-primary">← Go Back</button>
          <button id="intelliblock-allow-once" class="intelliblock-btn intelliblock-btn-secondary">Allow Once</button>
        </div>
      </div>
    `;

    const styles = document.createElement('style');
    styles.textContent = `
      #intelliblock-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.95); z-index: 999999; display: flex; align-items: center; justify-content: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
      .intelliblock-modal { background: #1e1e1e; border-radius: 16px; padding: 40px; max-width: 600px; width: 90%; color: #fff; }
      .intelliblock-header { text-align: center; margin-bottom: 30px; }
      .intelliblock-icon { font-size: 64px; margin-bottom: 20px; }
      .intelliblock-header h2 { margin: 0; font-size: 28px; }
      .intelliblock-reason { background: #2a2a2a; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
      .intelliblock-details { display: flex; gap: 10px; margin-bottom: 20px; }
      .intelliblock-badge { background: #3a3a3a; padding: 6px 12px; border-radius: 20px; font-size: 14px; }
      .intelliblock-motivation { text-align: center; font-style: italic; color: #9ca3af; }
      .intelliblock-actions { display: flex; gap: 12px; flex-direction: column; }
      .intelliblock-btn { padding: 14px 24px; border: none; border-radius: 8px; font-size: 16px; cursor: pointer; }
      .intelliblock-btn-primary { background: #3b82f6; color: white; }
      .intelliblock-btn-secondary { background: #4b5563; color: white; }
    `;

    document.head.appendChild(styles);
    document.body.appendChild(overlay);

    document.getElementById('intelliblock-go-back')?.addEventListener('click', () => window.history.back());
    document.getElementById('intelliblock-allow-once')?.addEventListener('click', () => overlay.remove());
  }

  let lastUrl = location.href;
  new MutationObserver(() => {
    const url = location.href;
    if (url !== lastUrl) {
      lastUrl = url;
      lastAnalyzedUrl = null;
      setTimeout(() => {
        if (url.includes('/status/')) analyzeContent();
      }, 1500);
    }
  }).observe(document, { subtree: true, childList: true });

  setTimeout(() => {
    if (location.href.includes('/status/')) analyzeContent();
  }, 2000);
})();
