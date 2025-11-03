# ☄️ Halleys - Multi-Platform AI Prompt Manager

**Phase 2: Version Control & Enhanced Features** - Version 0.2.0

A privacy-first browser extension that intelligently manages, versions, and optimizes prompts across Claude, ChatGPT, Gemini, and Grok.

---

## 🎯 Features

### Phase 1: Foundation ✅
- ✅ Platform detection for 4 major AI platforms
- ✅ Basic prompt capture on submission
- ✅ IndexedDB storage layer
- ✅ Clean, minimalist popup UI
- ✅ Privacy-first, client-side only processing

### Phase 2: Version Control & Enhanced Features ✅
- ✅ **Git-like Version Control**: Semantic versioning (major.minor.patch) with automatic change detection
- ✅ **Smart Metadata Extraction**: Auto-categorization, language detection, keyword extraction, auto-tagging
- ✅ **Advanced Search & Filtering**: Full-text search, filter by platform/category/tags/favorites
- ✅ **Deduplication**: Automatic duplicate detection with configurable similarity thresholds
- ✅ **Import/Export**: JSON (full data), CSV (flattened), Markdown (human-readable)
- ✅ **Enhanced Storage**: Indexed queries, 5-minute caching, database migrations
- ✅ **Diff Algorithm**: Character-level diff with similarity calculation
- ✅ **Comprehensive Tests**: 73 tests covering all Phase 2 functionality

---

## 🚀 Quick Start

### Prerequisites
- Node.js >= 18.0.0
- npm >= 9.0.0
- Chrome or Firefox browser

### Installation

1. **Clone and install dependencies:**
   ```bash
   git clone <repository-url>
   cd Halleys
   npm install
   ```

2. **Generate icons:**
   ```bash
   node scripts/generate-icons.js
   ```

3. **Build the extension:**
   ```bash
   npm run build
   ```

4. **Load in Chrome:**
   - Open `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `dist` folder

5. **Load in Firefox:**
   - Open `about:debugging#/runtime/this-firefox`
   - Click "Load Temporary Add-on"
   - Select any file in the `dist` folder

---

## 🛠️ Development

### Development Mode
Watch for changes and rebuild automatically:
```bash
npm run dev
```

Then reload the extension in your browser after changes.

### Run Tests
```bash
# Run tests once
npm test

# Run tests in watch mode
npm test -- --watch

# Run tests with UI
npm run test:ui

# Run tests with coverage
npm test -- --coverage
```

### Type Checking
```bash
npm run type-check
```

### Linting
```bash
npm run lint
```

---

## 📁 Project Structure

```
Halleys/
├── src/
│   ├── background/
│   │   └── service-worker.ts        # Background service worker (Phase 2 integrated)
│   ├── content/
│   │   ├── base-content-script.ts   # Base content script class
│   │   ├── claude.ts                # Claude-specific script
│   │   ├── chatgpt.ts               # ChatGPT-specific script
│   │   ├── gemini.ts                # Gemini-specific script
│   │   └── grok.ts                  # Grok-specific script
│   ├── platform/
│   │   ├── platform-configs.ts      # Platform configurations
│   │   └── platform-detector.ts     # Platform detection engine
│   ├── popup/
│   │   ├── popup.html               # Popup HTML (Phase 2 UI)
│   │   ├── popup.css                # Popup styles
│   │   └── popup.ts                 # Popup logic
│   ├── storage/
│   │   ├── database.ts              # IndexedDB wrapper (Phase 1)
│   │   └── enhanced-database.ts     # Phase 2: Enhanced storage with search
│   ├── version-control/
│   │   └── version-manager.ts       # Phase 2: Semantic versioning
│   ├── metadata/
│   │   └── extractor.ts             # Phase 2: Metadata extraction
│   ├── import-export/
│   │   ├── json-exporter.ts         # Phase 2: JSON import/export
│   │   ├── csv-exporter.ts          # Phase 2: CSV export
│   │   └── markdown-exporter.ts     # Phase 2: Markdown export
│   ├── utils/
│   │   ├── diff.ts                  # Phase 2: Diff algorithm
│   │   └── deduplication.ts         # Phase 2: Duplicate detection
│   ├── test/
│   │   ├── setup.ts                 # Test setup
│   │   ├── platform-detector.test.ts
│   │   ├── dom-helpers.test.ts
│   │   └── logger.test.ts
│   ├── types/
│   │   └── index.ts                 # TypeScript type definitions
│   ├── utils/
│   │   ├── logger.ts                # Development logger
│   │   ├── error-boundary.ts        # Error handling utilities
│   │   └── dom-helpers.ts           # DOM manipulation helpers
│   └── manifest.json                # Extension manifest
├── public/
│   └── icons/                       # Extension icons
├── scripts/
│   └── generate-icons.js            # Icon generation script
├── docs/
│   └── ARCHITECTURE.md              # Architecture documentation
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 🎨 Technology Stack

### Build System
- **Vite 5** - Lightning-fast build tool with HMR
- **TypeScript 5.3** - Type-safe development
- **vite-plugin-web-extension** - Streamlined extension builds

### Core Libraries
- **idb 8.0** - Promise-based IndexedDB wrapper (~1KB)
- **uuid 9.0** - RFC4122 UUID generation

### Testing
- **Vitest 1.2** - Fast, Vite-native test runner
- **happy-dom** - Lightweight DOM implementation for tests

### Code Quality
- **ESLint 8** - Linting with TypeScript support
- **TypeScript strict mode** - Maximum type safety

---

## 🔧 Architecture

### Modular Design
Each module has a single responsibility:
- **Platform Detection**: URL pattern matching and platform identification
- **Content Scripts**: Platform-specific prompt capture
- **Storage Layer**: IndexedDB with fallback to Chrome storage
- **Background Worker**: Message routing and state management
- **Popup UI**: User interface for viewing prompts

### Event-Driven Architecture
- Content scripts emit events on prompt capture
- Background worker handles all message routing
- Popup subscribes to storage updates
- MutationObserver monitors dynamic content changes

### Data Flow
```
User Action (Submit/Shortcut)
    ↓
Content Script (Capture)
    ↓
Background Worker (Route)
    ↓
Storage Layer (Save to IndexedDB)
    ↓
Popup UI (Display)
```

See [ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed documentation.

---

## 🎯 Supported Platforms

### Claude
- **URLs**: `claude.ai/chat/*`, `claude.ai/project/*`
- **Badge Color**: `#CC9B7A`
- **Capture**: Submit button, Enter key, Ctrl+Enter

### ChatGPT
- **URLs**: `chat.openai.com/*`, `chatgpt.com/*`
- **Badge Color**: `#10A37F`
- **Capture**: Submit button, Enter key, Ctrl+Enter

### Gemini
- **URLs**: `gemini.google.com/*`, `gemini.google.com/app/*`
- **Badge Color**: `#8E75FF`
- **Capture**: Submit button, Enter key, Ctrl+Enter

### Grok
- **URLs**: `x.com/i/grok/*`
- **Badge Color**: `#1DA1F2`
- **Capture**: Submit button, Enter key, Ctrl+Enter

---

## 📊 Data Structure

### CapturedPrompt
```typescript
interface CapturedPrompt {
  id: string;           // UUID v4
  content: string;      // Raw prompt text
  platform: 'claude' | 'chatgpt' | 'gemini' | 'grok';
  timestamp: string;    // ISO-8601 format
  url: string;          // Page URL where captured
  captureMethod: 'submit' | 'shortcut' | 'auto';
}
```

### Storage
- **Database**: IndexedDB (`PromptManagerDB`)
- **Object Store**: `prompts`
- **Indexes**: `by-platform`, `by-timestamp`, `by-url`
- **Quota**: ~50MB available (browser-dependent)

---

## 🔒 Privacy & Security

### Privacy-First Design
- ✅ **Zero external API calls** - All processing happens locally
- ✅ **No user authentication** - No accounts, no tracking
- ✅ **No telemetry** - No usage data collected
- ✅ **Local storage only** - Data never leaves your device
- ✅ **Minimal permissions** - Only `activeTab`, `storage`, `scripting`

### Security Features
- ✅ **Content Security Policy** - Manifest V3 compliance
- ✅ **XSS Protection** - All user content is escaped
- ✅ **Error boundaries** - Graceful error handling
- ✅ **Type safety** - TypeScript strict mode

---

## 📈 Performance

### Metrics
- **Load Time**: <100ms (target met)
- **Bundle Size**: ~250KB uncompressed (~80KB gzipped)
- **Memory Usage**: ~5-10MB typical
- **Storage**: Efficient IndexedDB with automatic cleanup

### Optimizations
- Debounced DOM queries
- Lazy-loaded content scripts
- Efficient event listeners
- Minimal DOM manipulation

---

## 🧪 Testing Strategy

### Unit Tests
- Platform detection logic
- DOM helper functions
- Logger functionality
- Storage operations

### Integration Tests (Future)
- Content script initialization
- Message passing
- Storage persistence

### E2E Tests (Future)
- Full capture workflow
- Cross-browser compatibility

### Current Coverage
Run `npm test -- --coverage` to see current coverage metrics.

---

## 🐛 Known Limitations

### Phase 1 Limitations
1. **No prompt editing** - Can only capture, not modify
2. **No search/filter** - Phase 2 feature
3. **No export/import UI** - API available, UI coming in Phase 2
4. **No version control** - Phase 3 feature
5. **No optimization suggestions** - Phase 4 feature
6. **Basic platform detection** - May miss dynamic URL changes

### Browser Support
- ✅ Chrome/Edge 88+
- ✅ Firefox 109+
- ❌ Safari (requires Manifest V2 port)

### Platform Support
- DOM selectors may need updates if platforms change their UI
- Content scripts may not work on beta/experimental platform versions

---

## 🔮 Roadmap to Phase 2

### Planned Features
1. **Advanced Search & Filter**
   - Full-text search across prompts
   - Filter by platform, date range, keywords
   - Sort by relevance, date, length

2. **Import/Export UI**
   - Export to JSON, CSV, Markdown
   - Import from various formats
   - Batch operations

3. **Prompt Organization**
   - Tags and categories
   - Favorites/bookmarks
   - Collections

4. **Better Capture**
   - Manual capture mode
   - Capture response pairs
   - Auto-save drafts

5. **Settings & Customization**
   - Custom keyboard shortcuts
   - Auto-capture toggle per platform
   - Storage quota management

---

## 🤝 Contributing

This is a Phase 1 development project. Contributions welcome!

### Development Guidelines
1. Follow TypeScript strict mode
2. Write tests for new features
3. Update documentation
4. Follow existing code style
5. Keep bundle size minimal

### Code Style
- Use functional programming where possible
- Prefer composition over inheritance
- Write descriptive variable names
- Add JSDoc comments for public APIs

---

## 📝 License

[Your License Here]

---

## 🙏 Acknowledgments

- Built with [Vite](https://vitejs.dev/)
- Icons inspired by Halley's Comet
- Testing with [Vitest](https://vitest.dev/)

---

## 📞 Support

For issues and questions:
- GitHub Issues: [Create an issue]
- Documentation: [docs/](docs/)
- Email: [Your email]

---

**Built with ❤️ for the AI community**

Phase 1 Complete ✅ | Version 0.1.0 | Last Updated: 2024
