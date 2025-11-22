# ⚡ IntelliBlock - AI-Powered Productivity Extension

An intelligent Chrome extension that uses LLM (Large Language Models) to distinguish productive content from distractions. Unlike traditional blockers, IntelliBlock understands **context** - allowing educational YouTube videos while blocking entertainment.

## ✨ Features

- 🧠 **AI-Powered Analysis**: Uses GPT-4 or Claude to understand content context
- 🎯 **Smart Blocking**: Blocks entertainment, allows education on the same platform
- 🔒 **Secure**: Your API key encrypted and stored locally (never sent to our servers)
- 📊 **Analytics**: Track blocked content and productivity improvements
- ⚙️ **Customizable**: Set personal goals and blocking sensitivity
- 🚀 **Fast**: Cached results minimize API calls and costs
- 🌐 **Multi-Platform**: YouTube, Reddit (more coming soon)

## 🚀 Quick Start

### Installation (2 minutes)

1. **Clone & Load**
   ```bash
   git clone https://github.com/yourusername/intelliblock.git
   cd intelliblock
   ```

2. **Install in Chrome**
   - Open `chrome://extensions/`
   - Enable "Developer mode" (top-right toggle)
   - Click "Load unpacked"
   - Select the `intelliblock` folder

3. **Configure**
   - Click IntelliBlock icon → Settings
   - Choose LLM provider (OpenAI or Anthropic)
   - Enter your API key ([Get OpenAI key here](https://platform.openai.com/api-keys))
   - Set your productivity goals
   - Click Save!

4. **Test**
   - Visit YouTube
   - Try an entertainment video (should block)
   - Try an educational video (should allow)

## 🔐 Security

Your API key security is our top priority:

- ✅ **Chrome Storage Encryption**: Keys encrypted by Chrome using your Google credentials
- ✅ **Device-Specific Obfuscation**: Additional XOR obfuscation layer
- ✅ **No Servers**: We have NO backend - nothing to hack
- ✅ **Direct API Calls**: Your key goes ONLY to OpenAI/Anthropic
- ✅ **Open Source**: Audit the code yourself
- ✅ **Sandboxed**: Chrome extension isolation prevents access from websites

**Read full security details:** [SECURITY.md](SECURITY.md)

## 📖 Documentation

- **[Installation Guide](INSTALL.md)** - Detailed setup and development guide
- **[Product Requirements](PRD.md)** - Full PRD with features and roadmap
- **[Security Documentation](SECURITY.md)** - Deep dive into API key security

## 💰 Cost

IntelliBlock uses a **BYOK (Bring Your Own Key)** model:

- **You control costs**: Use your own OpenAI/Anthropic API key
- **Transparent pricing**: See exact usage in provider dashboard
- **Budget-friendly options**:
  - GPT-3.5: ~$1.50-3/month
  - GPT-4 Turbo: ~$15-30/month
  - Claude: ~$12-24/month
- **Cost optimization**: 7-day caching, metadata-only analysis

## 🎯 How It Works

1. **You visit YouTube/Reddit**
2. **Content script** extracts title, description, metadata
3. **Background worker** sends to LLM with your goals
4. **AI analyzes**: "Is this productive for this user?"
5. **Smart decision**: Block unproductive, allow productive
6. **You stay focused!** 🎓

## 🛠️ Development

No build step required! Pure vanilla JavaScript.

```bash
# Make changes
code .

# Reload extension
# Go to chrome://extensions/ → Click refresh icon

# View logs
# Background: chrome://extensions/ → IntelliBlock → "service worker"
# Content: Right-click page → Inspect → Console
```

## 🗺️ Roadmap

### ✅ v1.0 (Current)
- YouTube content analysis
- OpenAI & Anthropic support
- Settings & popup UI
- Secure API key storage
- Basic analytics

### 🔜 v1.1 (Next)
- Whitelist/blacklist management
- Time-based rules (strict during work hours)
- Twitter/X and TikTok support
- Weekly productivity reports

### 🚀 v2.0 (Future)
- Local LLM support (no API needed!)
- Browser history analysis
- Team settings sharing
- Mobile browser support

## 🤝 Contributing

Contributions welcome! See [INSTALL.md](INSTALL.md#contributing) for guidelines.

1. Fork the repo
2. Create feature branch: `git checkout -b feature/amazing`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push: `git push origin feature/amazing`
5. Open Pull Request

## 📝 License

MIT License - see [LICENSE](LICENSE) file

## 💬 Support

- 🐛 **Bug Reports**: [GitHub Issues](https://github.com/yourusername/intelliblock/issues)
- 💡 **Feature Requests**: [GitHub Discussions](https://github.com/yourusername/intelliblock/discussions)
- 🔒 **Security Issues**: security@intelliblock.dev

## ⭐ Show Your Support

If IntelliBlock helps you stay productive, give it a star! ⭐

---

**Built with ⚡ by developers who wanted to stay focused**
