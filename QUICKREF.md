# 🚀 IntelliBlock - Quick Reference Card

## 📦 Installation (30 seconds)
```bash
1. Open chrome://extensions/
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select intelliblock folder
```

## ⚙️ Setup (2 minutes)
```bash
1. Click extension icon → Settings
2. Get API key: https://platform.openai.com/api-keys
3. Paste key, set goals, save
4. Test on YouTube!
```

## 🔐 Security TL;DR
- ✅ API key encrypted by Chrome (AES-256)
- ✅ Additional obfuscation layer
- ✅ No IntelliBlock servers (nothing to hack)
- ✅ Key goes ONLY to OpenAI/Anthropic
- ✅ Open source & auditable

## 📁 File Structure
```
manifest.json          → Extension config
background.js          → LLM API handler
secure-storage.js      → Encrypted key storage
content-youtube.js     → YouTube analyzer
content-reddit.js      → Reddit analyzer
popup.html/js          → Extension popup
options.html/js/css    → Settings page
```

## 🔧 Key Functions

### Analyze Content
```javascript
// In content script
const metadata = {
  platform: 'youtube',
  title: 'Video Title',
  description: 'Description...',
  author: 'Channel Name',
  tags: ['tag1', 'tag2']
};

const response = await chrome.runtime.sendMessage({
  type: 'ANALYZE_CONTENT',
  content: metadata
});

if (response.shouldBlock) {
  // Show block screen
}
```

### Store API Key (Secure)
```javascript
// In secure-storage.js
await secureStorage.storeApiKey(apiKey, 'openai');
// Auto-encrypts and stores securely
```

### Get Preferences
```javascript
const prefs = await secureStorage.getPreferences();
// Returns: goals, productiveTopics, sensitivity, etc.
```

## 💰 Cost Estimates
| Model | Per Analysis | 100/day | Monthly |
|-------|--------------|---------|---------|
| GPT-3.5 | $0.001 | $0.10 | $3 |
| GPT-4 Turbo | $0.01 | $1.00 | $30 |
| Claude | $0.008 | $0.80 | $24 |

## 🐛 Debug Commands
```javascript
// Console commands for debugging

// Check storage
chrome.storage.sync.get(null, console.log);
chrome.storage.local.get(null, console.log);

// Test API key exists
chrome.storage.sync.get(['api_key_openai_set'], console.log);

// Check preferences
chrome.storage.sync.get(['user_preferences'], console.log);

// View cache
chrome.storage.local.get(['analysis_cache'], console.log);

// Clear everything (careful!)
chrome.storage.sync.clear();
chrome.storage.local.clear();
```

## 🎯 Blocking Logic
```
Content analyzed → LLM returns:
{
  classification: "PRODUCTIVE" or "UNPRODUCTIVE",
  confidence: 0-100
}

Block if:
- Strict: confidence >= 40%
- Balanced: confidence >= 60%
- Lenient: confidence >= 80%
```

## ⚡ Quick Fixes

### Extension not working?
```bash
1. chrome://extensions/ → Refresh icon
2. Check console for errors
3. Verify API key in settings
4. Test with simple YouTube video
```

### High costs?
```bash
1. Settings → Model → Switch to GPT-3.5
2. Reduce browsing of new content
3. Whitelist known-good channels (v1.1)
4. Check OpenAI usage dashboard
```

### Block screen not showing?
```bash
1. Wait 2-3 seconds after page load
2. Check browser console (F12)
3. Verify extension is enabled (popup)
4. Try refreshing the page
```

## 📚 Documentation Links

- **Full Install Guide**: INSTALL.md
- **Security Details**: SECURITY.md
- **Product Spec**: PRD.md
- **Complete Summary**: SUMMARY.md

## 🔗 Useful URLs

- **OpenAI Keys**: https://platform.openai.com/api-keys
- **OpenAI Usage**: https://platform.openai.com/usage
- **Anthropic Keys**: https://console.anthropic.com/
- **Chrome Extensions**: chrome://extensions/
- **Extension Docs**: https://developer.chrome.com/docs/extensions/

## 🎨 Customization Quick Tips

### Change Block Screen Message
```javascript
// content-youtube.js → blockVideo() function
<p class="intelliblock-motivation">
  💡 Your custom message here!
</p>
```

### Adjust Prompt
```javascript
// background.js → buildPrompt() function
return `You are a productivity assistant...
[Modify instructions here]`;
```

### Add Platform
```javascript
// Create content-platform.js
1. Extract metadata
2. Send to background
3. Handle block response
4. Update manifest.json
```

## 🚀 Keyboard Shortcuts (Future Feature)
```
Coming in v1.1:
Ctrl+Shift+B → Toggle blocking
Ctrl+Shift+S → Open settings
Ctrl+Shift+W → Whitelist current page
```

## 📊 Statistics Tracking
```javascript
// Automatically tracked:
- Total blocked
- Total allowed
- Blocked today
- Last updated timestamp

// Access via:
const stats = await secureStorage.getStats();
```

## 🎓 Learning Resources

### Chrome Extension Docs
- Manifest V3: https://developer.chrome.com/docs/extensions/mv3/
- Storage API: https://developer.chrome.com/docs/extensions/reference/storage/
- Content Scripts: https://developer.chrome.com/docs/extensions/mv3/content_scripts/

### LLM APIs
- OpenAI: https://platform.openai.com/docs
- Anthropic: https://docs.anthropic.com/

## ⚠️ Important Notes

1. **API Key Safety**
   - Never share your API key
   - Use separate keys per app
   - Set spending limits
   - Rotate monthly

2. **Privacy**
   - No data sent to IntelliBlock
   - LLM providers may log requests
   - Read their privacy policies

3. **Cost Management**
   - Monitor usage weekly
   - Start with GPT-3.5
   - Use cache (don't clear often)
   - Whitelist trusted sources

4. **Development**
   - No build step needed
   - Just edit & reload
   - Check console for errors
   - Test on multiple sites

## 🆘 Support

- **Issues**: GitHub Issues
- **Questions**: GitHub Discussions  
- **Security**: security@intelliblock.dev
- **Docs**: Read INSTALL.md & SECURITY.md

---

**Keep this handy for quick reference!** 📌
