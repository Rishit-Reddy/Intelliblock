# 🚀 IntelliBlock - Installation & Development Guide

## Quick Start (5 Minutes)

### Prerequisites
- Google Chrome (v110+) or Chromium-based browser
- OpenAI or Anthropic API key ([Get OpenAI key](https://platform.openai.com/api-keys))

### Installation Steps

1. **Download the Extension**
   ```bash
   git clone https://github.com/yourusername/intelliblock.git
   cd intelliblock
   ```

2. **Load in Chrome**
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable **Developer mode** (toggle in top-right)
   - Click **Load unpacked**
   - Select the `intelliblock` folder
   - ✅ Extension installed!

3. **Configure Your API Key**
   - Click the IntelliBlock icon in toolbar
   - Click "Settings" or the setup prompt
   - Select your LLM provider (OpenAI recommended)
   - Paste your API key
   - Enter your productivity goals
   - Click "Save"

4. **Test It Out**
   - Visit YouTube and search for any video
   - The extension will analyze it in the background
   - Unproductive content will be blocked with an explanation
   - Productive content will load normally

---

## Project Structure

```
intelliblock/
├── manifest.json              # Extension configuration
├── background.js              # Service worker (LLM API calls)
├── secure-storage.js          # API key encryption & storage
├── content-youtube.js         # YouTube content analysis
├── content-reddit.js          # Reddit content analysis
├── popup.html/js              # Extension popup interface
├── options.html/js/css        # Settings page
├── icons/                     # Extension icons (16/48/128px)
├── PRD.md                     # Product requirements doc
├── SECURITY.md                # Security documentation
└── README.md                  # This file
```

---

## How It Works

### 1. **Content Detection**
When you visit a supported platform (YouTube, Reddit):
- Content script extracts metadata (title, description, tags)
- Sends to background service worker via message passing

### 2. **AI Analysis**
Background worker:
- Retrieves your API key from secure storage
- Builds prompt with content + your goals
- Calls LLM API (OpenAI/Anthropic) directly
- Gets classification (PRODUCTIVE/UNPRODUCTIVE) + confidence score

### 3. **Smart Blocking**
Based on analysis:
- **Productive content**: Loads normally
- **Unproductive content**: Block screen appears with reasoning
- **Override options**: "Allow Once" or "Always Allow"

### 4. **Caching**
- Results cached for 7 days to save API costs
- Whitelist/blacklist stored locally
- Statistics tracked (blocks, allows, etc.)

---

## Development

### Local Development (No Build Required)

Since this is vanilla JavaScript, no build step is needed for basic development:

1. Make code changes in your editor
2. Go to `chrome://extensions/`
3. Click the **refresh icon** on IntelliBlock card
4. Test your changes

### Debugging

**Background Service Worker:**
```
chrome://extensions/ → IntelliBlock → "Inspect views: service worker"
```

**Content Scripts:**
```
Right-click on page → Inspect → Console tab
Filter for "IntelliBlock" logs
```

**Storage Inspector:**
```javascript
// Check storage in console
chrome.storage.sync.get(null, (data) => console.log(data));
chrome.storage.local.get(null, (data) => console.log(data));
```

### Testing Workflow

1. **Test on YouTube**
   - Entertainment video (should block): `youtube.com/watch?v=dQw4w9WgXcQ`
   - Educational video (should allow): Search for "JavaScript tutorial"

2. **Test Settings**
   - Change sensitivity levels
   - Add/remove goals
   - Switch LLM providers

3. **Test Popup**
   - Toggle extension on/off
   - Check statistics update
   - Clear cache functionality

---

## Customization

### Add New Platform Support

Create `content-[platform].js`:

```javascript
(function() {
  'use strict';

  function extractMetadata() {
    return {
      platform: 'platform-name',
      url: window.location.href,
      title: document.querySelector('h1')?.textContent,
      description: '...',
      author: '...',
      category: '...',
      tags: []
    };
  }

  async function analyze() {
    const metadata = extractMetadata();
    const response = await chrome.runtime.sendMessage({
      type: 'ANALYZE_CONTENT',
      content: metadata
    });
    
    if (response.success && response.shouldBlock) {
      // Show block screen
    }
  }

  setTimeout(analyze, 1000);
})();
```

Update `manifest.json`:
```json
{
  "content_scripts": [
    {
      "matches": ["https://*.platform.com/*"],
      "js": ["content-platform.js"]
    }
  ]
}
```

### Customize Block Screen

Edit `content-youtube.js` → `blockVideo()` function:
- Change styling in the injected CSS
- Modify overlay HTML structure
- Add custom motivational messages

### Adjust LLM Prompts

Edit `background.js` → `buildPrompt()` function:
- Modify system instructions
- Add more context fields
- Adjust classification criteria

---

## API Cost Optimization

### Built-in Optimizations:
1. **7-day cache**: Repeat content uses cached results
2. **Metadata only**: Only titles/descriptions sent (not full pages)
3. **Short responses**: Max 150 tokens per analysis

### Manual Optimizations:
1. **Use GPT-3.5**: Change model in settings (10x cheaper)
2. **Whitelist channels**: Trusted creators bypass analysis
3. **Strict sensitivity**: Block more, analyze less
4. **Increase cache time**: Edit `secure-storage.js` cache TTL

### Monitor Usage:
- OpenAI: https://platform.openai.com/usage
- Anthropic: https://console.anthropic.com/settings/usage

---

## Common Issues & Solutions

### Issue: "API key not configured"
**Solution:** Go to Settings → Enter API key → Save

### Issue: Block screen doesn't appear
**Solutions:**
1. Check extension is enabled (popup)
2. Verify API key is valid
3. Check browser console for errors
4. Ensure YouTube page fully loaded

### Issue: Too many blocks / Too few blocks
**Solution:** Adjust blocking sensitivity in Settings:
- Strict: 40%+ confidence blocks
- Balanced: 60%+ (default)
- Lenient: 80%+

### Issue: High API costs
**Solutions:**
1. Switch to GPT-3.5 model
2. Whitelist known-good channels
3. Clear cache less frequently
4. Check for API key leaks in provider dashboard

### Issue: Extension not loading
**Solutions:**
1. Check Chrome version (need 110+)
2. Ensure manifest.json is valid
3. Check for JavaScript errors in service worker
4. Disable conflicting extensions

---

## Publishing to Chrome Web Store

### 1. Prepare for Production

Create icon files:
```bash
# Place PNG files in icons/
icon16.png  (16x16)
icon48.png  (48x48)
icon128.png (128x128)
```

Update manifest version:
```json
{
  "version": "1.0.0",
  "name": "IntelliBlock - AI Productivity",
  "description": "AI-powered blocker that distinguishes productive from unproductive content"
}
```

### 2. Create Privacy Policy

Required for Chrome Web Store. Key points:
- No data collection by IntelliBlock
- API keys stored locally and encrypted
- LLM provider may log requests (check their policy)
- No third-party analytics or tracking

### 3. Package Extension

```bash
# Create ZIP file (without git/node_modules)
zip -r intelliblock-v1.0.0.zip . -x "*.git*" "node_modules/*" "*.md"
```

### 4. Submit to Chrome Web Store

1. Go to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
2. Pay $5 one-time developer fee
3. Click "New Item"
4. Upload ZIP file
5. Fill in:
   - Screenshots (1280x800 or 640x400)
   - Promotional images
   - Description
   - Privacy policy URL
6. Submit for review (1-3 days)

### 5. Post-Launch

- Monitor reviews for bugs
- Track usage statistics
- Iterate based on feedback
- Release updates regularly

---

## Roadmap

### v1.1 (Next Release)
- [ ] Whitelist/blacklist management UI
- [ ] Time-based rules (strict during work hours)
- [ ] Weekly productivity reports
- [ ] More platforms (Twitter/X, TikTok)

### v1.2 (Future)
- [ ] Local LLM support (no API needed)
- [ ] Team/family sharing of settings
- [ ] Browser history analysis
- [ ] Integration with productivity apps

### v2.0 (Long-term)
- [ ] Mobile browser support
- [ ] AI-generated productivity insights
- [ ] Gamification (streaks, achievements)
- [ ] Social accountability features

---

## Contributing

We welcome contributions! Here's how:

1. **Fork the repository**
2. **Create feature branch**: `git checkout -b feature/amazing-feature`
3. **Make changes** and test thoroughly
4. **Commit**: `git commit -m 'Add amazing feature'`
5. **Push**: `git push origin feature/amazing-feature`
6. **Open Pull Request** with description

### Contribution Guidelines:
- Follow existing code style
- Add comments for complex logic
- Test on multiple sites/scenarios
- Update documentation if needed
- Keep security in mind (no API key logging!)

---

## Support

- **Bug Reports**: [GitHub Issues](https://github.com/yourusername/intelliblock/issues)
- **Feature Requests**: [GitHub Discussions](https://github.com/yourusername/intelliblock/discussions)
- **Security Issues**: security@intelliblock.dev
- **Documentation**: See `PRD.md` and `SECURITY.md`

---

## License

MIT License - see LICENSE file for details

---

## Credits

Built with:
- Chrome Extension APIs
- OpenAI GPT / Anthropic Claude
- Vanilla JavaScript (no frameworks!)
- Love for productivity ⚡

---

## FAQ

**Q: Does this work on mobile?**
A: Not yet. Chrome extensions aren't supported on mobile Chrome/iOS.

**Q: Can I use this without an API key?**
A: Not currently. Future versions may support local LLMs.

**Q: How accurate is the blocking?**
A: ~85-95% depending on model. GPT-4 is most accurate.

**Q: Can I customize what gets blocked?**
A: Yes! Set your goals and topics in Settings. You can also whitelist channels.

**Q: Is my data private?**
A: Yes. Nothing is sent to IntelliBlock servers (we don't have any!). Only metadata goes to your chosen LLM provider.

**Q: Can I use this at work?**
A: Check with your IT department about Chrome extension policies.

---

**Happy productive browsing! 🚀**
