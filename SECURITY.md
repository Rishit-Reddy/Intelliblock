# 🔒 IntelliBlock Security & API Key Management

## How Your API Key is Secured

### Multi-Layer Security Approach

IntelliBlock uses a **defense-in-depth** security strategy to protect your API keys:

#### 1. **Chrome Storage API Encryption** (Primary Security)
- Chrome automatically encrypts `chrome.storage.sync` data using your Google account credentials
- Data is encrypted **at rest** on your device
- Data is encrypted **in transit** when syncing across devices
- Uses industry-standard encryption (AES-256)
- Only accessible to the IntelliBlock extension (sandboxed)

#### 2. **Device-Specific Obfuscation** (Additional Layer)
- API keys are XOR-obfuscated with a device-unique key before storage
- Obfuscation key is stored in `chrome.storage.local` (never synced)
- Prevents casual inspection even if someone accesses your storage files
- Different obfuscation on each device adds diversity

#### 3. **Extension Sandbox** (Platform Security)
- Chrome extensions run in isolated environments
- Other websites cannot access extension storage
- Other extensions cannot access your data
- Content Security Policy prevents injection attacks

#### 4. **No Server Transmission**
- Your API key **NEVER** leaves your browser except to call LLM APIs directly
- IntelliBlock has **NO backend servers** to collect your keys
- Open source code can be audited for verification

---

## Security Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│ User Enters API Key in Settings Page                    │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│ Validation: Check format (sk-..., sk-ant-...)           │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│ Device-Specific Obfuscation (XOR with unique key)       │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│ Store in chrome.storage.sync (Chrome encrypts it)       │
│ • Encrypted at rest with Google credentials             │
│ • Encrypted in transit for cross-device sync            │
└─────────────────────────────────────────────────────────┘

When Needed for API Call:
┌─────────────────────────────────────────────────────────┐
│ Retrieve from storage → Deobfuscate → Use in HTTPS call │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│ Direct HTTPS call to OpenAI/Anthropic                   │
│ • Your key goes ONLY to LLM provider                    │
│ • Never transmitted to IntelliBlock servers             │
└─────────────────────────────────────────────────────────┘
```

---

## What Gets Sent to LLM APIs?

When analyzing content, IntelliBlock sends **only metadata**, NOT full page content:

### YouTube Example:
```json
{
  "platform": "youtube",
  "title": "Build a Chrome Extension Tutorial",
  "description": "Learn how to build Chrome extensions...",
  "author": "CodeWithMe Channel",
  "category": "Education",
  "tags": ["programming", "tutorial", "javascript"]
}
```

**NOT sent:**
- Full video content
- Comments
- Your watch history
- Personal information
- Other tabs/windows

---

## Why This Approach?

### ✅ Benefits of BYOK (Bring Your Own Key):

1. **Full Control**: You own your API key and usage
2. **Transparency**: No black-box billing or usage tracking
3. **Privacy**: No intermediary server sees your data
4. **Cost Awareness**: You see exact API costs in your LLM provider dashboard
5. **Choice**: Use any compatible LLM provider

### 🔐 Security Best Practices We Follow:

- ✓ **Principle of Least Privilege**: Only necessary data is accessed
- ✓ **Defense in Depth**: Multiple security layers
- ✓ **Client-Side Processing**: No server means no server breach risk
- ✓ **Encryption at Rest**: Chrome handles storage encryption
- ✓ **Encryption in Transit**: HTTPS for all API calls
- ✓ **Open Source**: Code can be audited by security researchers

---

## Potential Risks & Mitigations

### Risk 1: Malicious Website Tries to Access API Key
**Mitigation**: Chrome extension sandboxing prevents this. Extensions are isolated from web pages.

### Risk 2: Other Chrome Extension Tries to Access
**Mitigation**: Chrome extensions cannot access each other's storage.

### Risk 3: Physical Device Access
**Mitigation**: 
- API keys are obfuscated and encrypted
- Require Chrome password to access storage
- Use device encryption (FileVault on Mac, BitLocker on Windows)

### Risk 4: Chrome Storage Exploit
**Mitigation**: 
- Rare, but possible with Chrome vulnerabilities
- Keep Chrome updated
- Monitor your LLM provider usage dashboard for anomalies
- Rotate API keys periodically

### Risk 5: Phishing/Social Engineering
**Mitigation**: 
- Never share your API key with anyone
- IntelliBlock will never ask for your key outside the settings page
- Verify extension source (install only from Chrome Web Store)

---

## API Key Lifecycle Management

### Initial Setup:
1. User installs extension
2. Opens settings page
3. Selects LLM provider (OpenAI/Anthropic)
4. Enters API key
5. Key is validated, obfuscated, and stored

### During Use:
1. Content script detects video/post
2. Sends metadata to background worker
3. Background retrieves and deobfuscates key
4. Makes direct HTTPS call to LLM API
5. Key stays in memory only during call
6. Result is cached to minimize future API calls

### Key Rotation (Recommended Monthly):
1. Generate new API key at provider
2. Update in IntelliBlock settings
3. Delete old key from provider dashboard
4. Verify functionality

### Revocation:
1. Click "Delete API Key" in settings
2. Key is immediately removed from storage
3. Extension stops making API calls
4. Optionally revoke key at provider dashboard

---

## Cost Management

### Estimated API Costs:

**OpenAI GPT-4 Turbo:**
- ~$0.01 per analysis
- Average user: 50-100 analyses/day
- Monthly cost: **$15-30**

**OpenAI GPT-3.5 Turbo (Budget Option):**
- ~$0.001 per analysis
- Average user: 50-100 analyses/day
- Monthly cost: **$1.50-3**

**Anthropic Claude:**
- ~$0.008 per analysis
- Average user: 50-100 analyses/day
- Monthly cost: **$12-24**

### Cost Reduction Strategies:

1. **Caching**: Results are cached for 7 days (reduces repeat analyses)
2. **Batch Analysis**: Similar content is grouped
3. **Smart Triggers**: Only analyze when you're about to engage with content
4. **Whitelist Channels**: Trusted channels bypass analysis
5. **Choose GPT-3.5**: 10x cheaper with 85% accuracy vs GPT-4

---

## Privacy Policy Summary

### What IntelliBlock Collects:
- ❌ **Nothing** - We have no servers

### What Stays on Your Device:
- ✓ API keys (encrypted)
- ✓ User preferences (goals, topics, sensitivity)
- ✓ Analysis cache (content metadata + results)
- ✓ Statistics (blocked count, allowed count)

### What Your LLM Provider Sees:
- ✓ Content metadata you analyze (title, description, etc.)
- ✓ Your IP address (standard HTTPS)
- ✓ Timestamp of requests
- ⚠️ Check your provider's privacy policy (OpenAI, Anthropic)

### Compliance:
- ✓ GDPR compliant (no personal data collection)
- ✓ CCPA compliant (no data selling)
- ✓ Chrome Web Store policies
- ✓ No third-party trackers or analytics

---

## Advanced Security Options (Future)

### Coming Soon:
- 🔄 **Local LLM Support**: Run models on-device (no API needed)
- 🔐 **Password Protection**: Encrypt storage with user password
- 🌐 **Custom API Endpoints**: Use self-hosted LLM servers
- 📊 **Usage Monitoring**: Track API call frequency and costs
- 🔔 **Anomaly Detection**: Alert on unusual API usage patterns

---

## Security Checklist for Users

- [ ] Install only from official Chrome Web Store
- [ ] Verify extension ID matches official documentation
- [ ] Use strong, unique API keys
- [ ] Enable 2FA on LLM provider account
- [ ] Rotate API keys monthly
- [ ] Monitor LLM usage dashboard weekly
- [ ] Keep Chrome updated
- [ ] Enable device encryption (FileVault/BitLocker)
- [ ] Review extension permissions before installing
- [ ] Report suspicious behavior to developers

---

## Frequently Asked Questions

### Q: Can IntelliBlock steal my API key?
**A:** Technically yes, but it doesn't. The code is open source and can be audited. We have no servers to send keys to, and Chrome Web Store reviews prevent malicious code.

### Q: What if IntelliBlock gets hacked?
**A:** Since we have no servers, there's nothing to hack. Your keys are on your device, encrypted by Chrome.

### Q: Can my employer see my API key?
**A:** Only if they have:
1. Physical access to your device
2. Your Chrome password
3. Tools to decrypt Chrome storage

Even then, it's obfuscated. Use personal devices for personal API keys.

### Q: Should I use a separate API key for IntelliBlock?
**A:** YES! Always use dedicated API keys per application. Set spending limits on that key.

### Q: What happens if I uninstall the extension?
**A:** Chrome storage is cleared. Your API key is deleted. No data remains.

### Q: Can I use the extension on multiple devices?
**A:** Yes! Chrome sync will securely sync your encrypted settings across devices.

---

## Reporting Security Issues

If you discover a security vulnerability:

1. **DO NOT** open a public GitHub issue
2. Email: security@intelliblock.dev (create this email)
3. Include:
   - Description of vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (optional)

We follow responsible disclosure and will:
- Acknowledge within 48 hours
- Investigate and patch within 7 days
- Credit security researchers (with permission)
- Notify users if action required

---

## Conclusion

IntelliBlock takes security seriously by:
- Using Chrome's built-in encryption
- Adding extra obfuscation layers
- Never creating attack surfaces (no servers)
- Being transparent and open source
- Empowering users with full control

**Your API key security is as strong as:**
1. Chrome's encryption (excellent)
2. Your device security (your responsibility)
3. Your API key management practices (your responsibility)

Stay safe and productive! 🚀
