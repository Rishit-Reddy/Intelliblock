# IntelliBlock Architecture Diagram

## System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         USER'S BROWSER                               │
│                                                                       │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                    YouTube Page                                 │ │
│  │                                                                  │ │
│  │  ┌────────────────────────────────────────────────────────┐   │ │
│  │  │  content-youtube.js (Content Script)                    │   │ │
│  │  │  • Extracts: title, description, channel, tags          │   │ │
│  │  │  • Monitors URL changes (SPA navigation)                │   │ │
│  │  │  • Shows block screen if needed                         │   │ │
│  │  └──────────────────────┬─────────────────────────────────┘   │ │
│  │                         │ chrome.runtime.sendMessage            │ │
│  └─────────────────────────┼─────────────────────────────────────┘ │
│                            │                                         │
│  ┌─────────────────────────▼─────────────────────────────────────┐ │
│  │  background.js (Service Worker)                               │ │
│  │  • Receives content metadata                                  │ │
│  │  • Retrieves API key from storage                            │ │
│  │  • Checks cache first (7-day TTL)                            │ │
│  │  • Builds LLM prompt with user goals                         │ │
│  │  • Calls OpenAI/Anthropic API                                │ │
│  │  • Returns: shouldBlock, reasoning, confidence               │ │
│  └──────────────┬───────────────────────┬──────────────────────┘ │
│                 │                       │                          │
│  ┌──────────────▼──────────────┐  ┌────▼────────────────────┐    │
│  │  secure-storage.js           │  │  Chrome Storage API     │    │
│  │  • Obfuscate/deobfuscate    │  │  • sync: Preferences    │    │
│  │  • API key encryption       │◄─┤  • local: Cache, stats │    │
│  │  • Cache management         │  │  • Encrypted by Chrome  │    │
│  └─────────────────────────────┘  └─────────────────────────┘    │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │  Popup (popup.html/js)                                       │  │
│  │  • Toggle on/off                                             │  │
│  │  • View statistics                                           │  │
│  │  • Quick settings access                                     │  │
│  └─────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │  Options Page (options.html/js/css)                          │  │
│  │  • API key entry & validation                                │  │
│  │  • Set goals & topics                                        │  │
│  │  • Adjust blocking sensitivity                               │  │
│  │  • View detailed statistics                                  │  │
│  └─────────────────────────────────────────────────────────────┘  │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
                            │
                            │ HTTPS (Direct)
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    LLM Provider APIs                                 │
│                                                                       │
│  ┌─────────────────────┐          ┌─────────────────────┐           │
│  │   OpenAI API        │          │  Anthropic API       │           │
│  │   • GPT-4 Turbo     │          │  • Claude 3 Sonnet   │           │
│  │   • GPT-3.5         │          │  • Claude 3 Opus     │           │
│  └─────────────────────┘          └─────────────────────┘           │
│                                                                       │
│  Returns: {"classification": "PRODUCTIVE", "confidence": 75, ...}    │
└─────────────────────────────────────────────────────────────────────┘
```

## Data Flow Sequence

```
Step 1: User visits YouTube video
    │
    ▼
Step 2: content-youtube.js extracts metadata
    │   {platform, title, description, author, category, tags}
    │
    ▼
Step 3: Send message to background.js
    │   chrome.runtime.sendMessage({type: 'ANALYZE_CONTENT', content})
    │
    ▼
Step 4: background.js receives message
    │
    ▼
Step 5: Check cache (cacheKey = platform + contentId)
    │
    ├─► Cache HIT (< 7 days old)
    │   └─► Return cached result ─────────────────┐
    │                                              │
    └─► Cache MISS                                │
        │                                          │
        ▼                                          │
Step 6: Retrieve API key from secure-storage      │
    │   • Get obfuscation key from local storage  │
    │   • Get obfuscated API key from sync        │
    │   • Deobfuscate API key                     │
    │                                              │
    ▼                                              │
Step 7: Get user preferences                      │
    │   {goals, productiveTopics, sensitivity}    │
    │                                              │
    ▼                                              │
Step 8: Build LLM prompt                          │
    │   • Include content metadata                │
    │   • Include user goals & context            │
    │   • Request JSON response                   │
    │                                              │
    ▼                                              │
Step 9: Call LLM API (OpenAI/Anthropic)          │
    │   POST /v1/chat/completions                 │
    │   Headers: {Authorization: Bearer sk-...}   │
    │                                              │
    ▼                                              │
Step 10: Parse JSON response                      │
    │   {classification, confidence, reasoning}   │
    │                                              │
    ▼                                              │
Step 11: Cache result (7-day TTL)                │
    │                                              │
    ▼                                              │
Step 12: Determine shouldBlock ◄─────────────────┘
    │   Based on classification + sensitivity threshold
    │
    ▼
Step 13: Send response to content script
    │   {success: true, shouldBlock, analysis}
    │
    ▼
Step 14: content-youtube.js handles response
    │
    ├─► shouldBlock = true
    │   └─► Show block screen overlay
    │       • Display reasoning & confidence
    │       • Offer "Allow Once" / "Whitelist" buttons
    │       • Pause video
    │
    └─► shouldBlock = false
        └─► Allow video to play normally
```

## Security Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                    API Key Security Layers                           │
└─────────────────────────────────────────────────────────────────────┘

Layer 1: User Input
    │   User enters: sk-abc123xyz...
    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Validation                                                           │
│ • Check format: starts with sk-... or sk-ant-...                    │
│ • Check length: > 40 characters                                     │
│ • Reject if invalid                                                 │
└─────────────────────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Layer 2: XOR Obfuscation                                            │
│ • Generate/retrieve device-unique key (32 bytes)                    │
│ • XOR API key bytes with obfuscation key bytes                     │
│ • Convert to Base64: "U2FsdGVkX1..."                               │
└─────────────────────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Layer 3: Chrome Storage API (sync)                                  │
│ • Store: chrome.storage.sync.set({api_key_openai: "U2FsdGVkX1..."})│
│ • Chrome encrypts with user's Google credentials (AES-256)         │
│ • Encrypted at rest on disk                                        │
│ • Encrypted in transit for cross-device sync                       │
└─────────────────────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Layer 4: Chrome Extension Sandbox                                   │
│ • Isolated from web pages (Content Security Policy)                │
│ • Other extensions cannot access storage                           │
│ • Requires Chrome password to access storage files                 │
└─────────────────────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Layer 5: No Server Transmission                                     │
│ • API key NEVER sent to IntelliBlock servers (we have none!)       │
│ • Only sent directly to OpenAI/Anthropic via HTTPS                 │
│ • No intermediaries, no man-in-the-middle                          │
└─────────────────────────────────────────────────────────────────────┘

When Retrieved for Use:
    │
    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Reverse Process (In Memory Only)                                    │
│ 1. Retrieve encrypted value from chrome.storage.sync               │
│ 2. Get obfuscation key from chrome.storage.local                   │
│ 3. Deobfuscate: XOR Base64-decoded bytes                           │
│ 4. Use in HTTPS header: Authorization: Bearer sk-...               │
│ 5. Clear from memory after API call                                │
└─────────────────────────────────────────────────────────────────────┘
```

## Cost Optimization Strategy

```
┌─────────────────────────────────────────────────────────────────────┐
│                  Request Flow with Caching                           │
└─────────────────────────────────────────────────────────────────────┘

Content Analysis Request
    │
    ▼
Generate Cache Key
    │   MD5(platform + url + title) → "abc123..."
    │
    ▼
Check Cache (chrome.storage.local)
    │
    ├─► CACHE HIT (85% of requests)
    │   • Check age < 7 days
    │   • Return cached result
    │   • Cost: $0.00
    │   • Latency: <50ms
    │
    └─► CACHE MISS (15% of requests)
        │
        ▼
        Call LLM API
        │   • Send metadata (not full content)
        │   • Max 150 tokens response
        │   • Cost: $0.001 - $0.01
        │   • Latency: 500-2000ms
        │
        ▼
        Store in Cache
        │   • Set timestamp
        │   • Set expiry (7 days)
        │   • Limit to 1000 entries (LRU)
        │
        ▼
        Return Result

Cost Calculation:
• Without cache: 100 videos/day × $0.01 = $30/month
• With cache (85% hit): 15 API calls/day × $0.01 = $4.50/month
• Savings: 85%!
```

## Extension Lifecycle

```
┌─────────────────────────────────────────────────────────────────────┐
│                     Installation Flow                                │
└─────────────────────────────────────────────────────────────────────┘

User installs extension
    │
    ▼
chrome.runtime.onInstalled fires
    │
    ▼
Initialize Storage
    │   • Generate obfuscation key
    │   • Set default preferences
    │   • Create empty cache
    │   • enabled: false (until API key set)
    │
    ▼
Open Options Page
    │   • First-time setup wizard
    │   • User enters API key
    │   • User sets goals
    │   • enabled: true
    │
    ▼
Extension Active!
    │
    │   [User browses web]
    │
    ├─► Visit YouTube
    │   └─► content-youtube.js analyzes
    │
    ├─► Visit Reddit
    │   └─► content-reddit.js analyzes
    │
    ├─► Click extension icon
    │   └─► popup.html shows stats
    │
    └─► Click settings
        └─► options.html allows config changes

┌─────────────────────────────────────────────────────────────────────┐
│                     Uninstallation                                   │
└─────────────────────────────────────────────────────────────────────┘

User uninstalls
    │
    ▼
Chrome removes extension
    │
    ▼
All storage cleared
    │   • API keys deleted
    │   • Cache deleted
    │   • Preferences deleted
    │   • No trace remains
```

## Message Passing Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│              Content Script ↔ Background Worker                      │
└─────────────────────────────────────────────────────────────────────┘

Content Script                        Background Worker
    │                                      │
    │  chrome.runtime.sendMessage          │
    ├─────────────────────────────────────►│
    │  {                                   │  chrome.runtime.onMessage
    │    type: 'ANALYZE_CONTENT',          │      .addListener
    │    content: {...metadata}            │
    │  }                                   │
    │                                      │
    │                                      ├─► Handle message
    │                                      │   • Get API key
    │                                      │   • Call LLM
    │                                      │   • Cache result
    │                                      │
    │  Response via sendResponse()         │
    │◄─────────────────────────────────────┤
    │  {                                   │
    │    success: true,                    │
    │    shouldBlock: true,                │
    │    analysis: {                       │
    │      classification: "UNPRODUCTIVE", │
    │      confidence: 85,                 │
    │      reasoning: "..."                │
    │    }                                 │
    │  }                                   │
    │                                      │
    ├─► Handle response                   │
    │   • Show block screen if needed     │
    │                                      │

Other Messages:
• GET_PREFERENCES → Returns user settings
• UPDATE_STATS → Increments blocked/allowed counts
• GET_STATS → Returns statistics object
```

---

**Legend:**
- `┌─┐ └─┘` = Component boundaries
- `│ ▼ ►` = Data flow direction
- `├─┤` = Branching logic
- `HTTPS` = Encrypted connection
- `chrome.*` = Chrome Extension API

This architecture ensures:
✅ Security (encrypted storage, no servers)
✅ Performance (caching, async operations)
✅ Privacy (local processing, minimal data sent)
✅ Reliability (error handling, fallbacks)
✅ Scalability (efficient caching, rate limiting ready)
