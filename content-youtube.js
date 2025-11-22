/**
 * Content Script for YouTube
 * Extracts video metadata and communicates with background worker
 */

(function() {
  'use strict';

  console.log('IntelliBlock YouTube content script loaded');

  let currentVideoId = null;
  let analysisInProgress = false;

  /**
   * Extract video metadata from YouTube page
   */
  function extractVideoMetadata() {
    const url = window.location.href;
    
    // Check if it's a Shorts video
    const isShorts = url.includes('/shorts/');
    let videoId = null;
    
    if (isShorts) {
      // Extract video ID from /shorts/ URL
      const shortsMatch = url.match(/\/shorts\/([a-zA-Z0-9_-]+)/);
      videoId = shortsMatch ? shortsMatch[1] : null;
    } else {
      // Get video ID from URL params for regular videos
      const urlParams = new URLSearchParams(window.location.search);
      videoId = urlParams.get('v');
    }
    
    if (!videoId) {
      return null;
    }

    // For Shorts, use Open Graph tags (more reliable)
    if (isShorts) {
      const ogTitle = document.querySelector('meta[property="og:title"]')?.content;
      const ogDescription = document.querySelector('meta[property="og:description"]')?.content || '';
      const ogImage = document.querySelector('meta[property="og:image"]')?.content;
      
      // Extract author from title pattern "Author - Title" or from page
      let author = 'Unknown Creator';
      if (ogTitle && ogTitle.includes(' - ')) {
        author = ogTitle.split(' - ')[0].trim();
      }
      
      // Try to get channel name from page elements
      const channelLink = document.querySelector('ytd-reel-player-overlay-renderer #channel-name a')?.textContent?.trim();
      if (channelLink) {
        author = channelLink;
      }
      
      return {
        platform: 'youtube',
        type: 'shorts',
        id: videoId,
        url: window.location.href,
        title: ogTitle || 'YouTube Short',
        description: ogDescription.substring(0, 500),
        author: author,
        category: 'shorts',
        tags: []
      };
    }

    // Extract metadata from page for regular videos
    const title = document.querySelector('h1.ytd-watch-metadata yt-formatted-string')?.textContent?.trim() ||
                  document.querySelector('h1.title')?.textContent?.trim() ||
                  document.title;

    const channel = document.querySelector('ytd-channel-name a')?.textContent?.trim() ||
                    document.querySelector('#owner-name a')?.textContent?.trim();

    // Description (may be in expandable section)
    const description = document.querySelector('ytd-text-inline-expander span')?.textContent?.trim() ||
                        document.querySelector('#description')?.textContent?.trim() ||
                        '';

    // Category and tags (from meta tags)
    const category = document.querySelector('meta[property="og:video:tag"]')?.content ||
                     document.querySelector('meta[itemprop="genre"]')?.content ||
                     '';

    // Extract tags from keywords meta tag
    const keywords = document.querySelector('meta[name="keywords"]')?.content || '';
    const tags = keywords ? keywords.split(',').map(t => t.trim()).filter(t => t) : [];

    return {
      platform: 'youtube',
      type: 'video',
      id: videoId,
      url: window.location.href,
      title: title || 'Unknown Video',
      description: description.substring(0, 500), // Limit description length
      author: channel || 'Unknown Channel',
      category: category,
      tags: tags.slice(0, 10) // Limit to first 10 tags
    };
  }

  /**
   * Send content to background for analysis
   */
  async function analyzeCurrentVideo() {
    console.log('🔍 analyzeCurrentVideo() called');
    
    if (analysisInProgress) {
      console.log('⏸️ Analysis already in progress');
      return;
    }

    const metadata = extractVideoMetadata();
    console.log('📊 Extracted metadata:', metadata);
    
    if (!metadata) {
      console.log('❌ No video metadata found');
      return;
    }

    // Check if we already analyzed this video
    if (currentVideoId === metadata.id) {
      console.log('✅ Video already analyzed:', metadata.id);
      return;
    }

    currentVideoId = metadata.id;
    analysisInProgress = true;

    console.log('🚀 Starting analysis for video:', metadata.title, 'ID:', metadata.id);

    try {
      // Send to background worker
      const response = await chrome.runtime.sendMessage({
        type: 'ANALYZE_CONTENT',
        content: metadata
      });

      if (response.success && response.shouldBlock) {
        console.log('❌ Content should be blocked:', response.analysis.reasoning);
        blockVideo(response.analysis);
      } else if (response.success) {
        console.log('✓ Content is productive:', response.analysis.reasoning);
      } else {
        console.error('Analysis failed:', response.error);
        showError(response.error);
      }
    } catch (error) {
      console.error('Failed to analyze content:', error);
    } finally {
      analysisInProgress = false;
    }
  }

  /**
   * Block the video by showing overlay
   */
  function blockVideo(analysis) {
    // Check if block screen already exists
    if (document.getElementById('intelliblock-overlay')) {
      return;
    }

    // Create block screen overlay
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
            💡 <em>Remember: Your goals are more important than temporary distractions.</em>
          </p>
        </div>
        
        <div class="intelliblock-actions">
          <button id="intelliblock-go-back" class="intelliblock-btn intelliblock-btn-primary">
            ← Go Back
          </button>
          <button id="intelliblock-allow-once" class="intelliblock-btn intelliblock-btn-secondary">
            Allow Once
          </button>
          <button id="intelliblock-whitelist" class="intelliblock-btn intelliblock-btn-text">
            Always Allow This Channel
          </button>
        </div>
        
        <div class="intelliblock-footer">
          <small>IntelliBlock • <a href="#" id="intelliblock-settings">Settings</a></small>
        </div>
      </div>
    `;

    // Add styles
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
      
      .intelliblock-btn-text {
        background: transparent;
        color: #9ca3af;
        text-decoration: underline;
      }
      
      .intelliblock-btn-text:hover {
        color: #d1d5db;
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

    // Pause video
    const video = document.querySelector('video');
    if (video) {
      video.pause();
    }

    // Add event listeners
    document.getElementById('intelliblock-go-back')?.addEventListener('click', () => {
      window.history.back();
    });

    document.getElementById('intelliblock-allow-once')?.addEventListener('click', () => {
      overlay.remove();
      // Optionally resume video
      if (video) {
        video.play();
      }
    });

    document.getElementById('intelliblock-whitelist')?.addEventListener('click', async () => {
      // TODO: Add to whitelist
      alert('Channel whitelisting feature coming soon!');
      overlay.remove();
    });

    document.getElementById('intelliblock-settings')?.addEventListener('click', (e) => {
      e.preventDefault();
      chrome.runtime.openOptionsPage();
    });
  }

  /**
   * Show error message
   */
  function showError(errorMessage) {
    // Show subtle notification
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #dc2626;
      color: white;
      padding: 16px 24px;
      border-radius: 8px;
      z-index: 999999;
      font-family: sans-serif;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    `;
    notification.textContent = `IntelliBlock: ${errorMessage}`;
    document.body.appendChild(notification);

    setTimeout(() => {
      notification.remove();
    }, 5000);
  }

  /**
   * Observe URL changes (YouTube is SPA)
   */
  let lastUrl = location.href;
  console.log('🎯 Initial YouTube URL:', lastUrl);
  
  new MutationObserver(() => {
    const url = location.href;
    if (url !== lastUrl) {
      console.log('🔄 YouTube URL changed:', url);
      lastUrl = url;
      currentVideoId = null; // Reset current video
      
      // Wait for page to load
      setTimeout(() => {
        console.log('⏰ Checking if should analyze YouTube content:', url);
        if (url.includes('/watch?v=') || url.includes('/shorts/')) {
          console.log('✅ YouTube video/short detected, starting analysis');
          analyzeCurrentVideo();
        } else {
          console.log('⏭️ Not a YouTube video/short page');
        }
      }, 1000);
    }
  }).observe(document, { subtree: true, childList: true });

  // Initial check
  console.log('⏰ Setting up initial YouTube check...');
  if (location.href.includes('/watch?v=') || location.href.includes('/shorts/')) {
    console.log('✅ Initial page is YouTube video/short, scheduling analysis');
    // Wait for page elements to load
    setTimeout(() => {
      console.log('🚀 Running initial YouTube analysis');
      analyzeCurrentVideo();
    }, 2000);
  } else {
    console.log('⏭️ Initial page is not a YouTube video/short');
  }

})();
