/**
 * Content Script for Reddit
 * Analyzes Reddit posts and blocks time-wasting content
 */

(function() {
  'use strict';

  console.log('IntelliBlock Reddit content script loaded');

  /**
   * Extract Reddit post metadata
   */
  function extractPostMetadata() {
    const subreddit = window.location.pathname.split('/')[2] || 'frontpage';
    const postTitle = document.querySelector('h1')?.textContent?.trim() || document.title;
    const postFlair = document.querySelector('[data-test-id="post-flair"]')?.textContent?.trim() || '';
    
    return {
      platform: 'reddit',
      url: window.location.href,
      title: postTitle,
      description: `Post in r/${subreddit}`,
      author: subreddit,
      category: postFlair || 'general',
      tags: [subreddit, postFlair].filter(t => t)
    };
  }

  /**
   * Analyze current post
   */
  async function analyzeCurrentPost() {
    // Only analyze on post pages
    if (!window.location.pathname.includes('/comments/')) {
      return;
    }

    const metadata = extractPostMetadata();
    
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'ANALYZE_CONTENT',
        content: metadata
      });

      if (response.success && response.shouldBlock) {
        console.log('❌ Reddit post blocked:', response.analysis.reasoning);
        // Could implement blocking UI similar to YouTube
      }
    } catch (error) {
      console.error('Failed to analyze Reddit post:', error);
    }
  }

  // Analyze on page load
  setTimeout(analyzeCurrentPost, 1000);

})();
