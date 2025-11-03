# 🛠️ Development Guide

Complete guide for developers working on Halleys.

---

## Table of Contents
1. [Getting Started](#getting-started)
2. [Development Workflow](#development-workflow)
3. [Project Structure](#project-structure)
4. [Coding Standards](#coding-standards)
5. [Testing](#testing)
6. [Debugging](#debugging)
7. [Building](#building)
8. [Common Tasks](#common-tasks)
9. [Troubleshooting](#troubleshooting)

---

## Getting Started

### Prerequisites
```bash
# Required
node >= 18.0.0
npm >= 9.0.0

# Check versions
node --version
npm --version
```

### Initial Setup
```bash
# 1. Clone repository
git clone <repository-url>
cd Halleys

# 2. Install dependencies
npm install

# 3. Generate icons
node scripts/generate-icons.js

# 4. Build extension
npm run build

# 5. Load in browser (see README)
```

---

## Development Workflow

### Development Mode
```bash
# Watch mode - rebuilds on file changes
npm run dev
```

After starting dev mode:
1. Make code changes
2. Save files
3. Go to `chrome://extensions`
4. Click refresh icon on Halleys extension
5. Test changes

### Hot Module Replacement
Vite provides fast HMR, but browser extensions require manual reload of the extension itself.

### Code-Test-Build Cycle
```bash
# 1. Write code
vim src/...

# 2. Run type check
npm run type-check

# 3. Run tests
npm test

# 4. Lint code
npm run lint

# 5. Build for testing
npm run build
```

---

## Project Structure

### Source Organization
```
src/
├── background/       # Service worker (singleton)
├── content/          # Content scripts (per-platform)
├── platform/         # Platform detection & config
├── popup/            # Extension popup UI
├── storage/          # Data persistence layer
├── test/             # Unit tests
├── types/            # TypeScript definitions
└── utils/            # Shared utilities
```

### File Naming Conventions
- **Components**: `component-name.ts`
- **Tests**: `component-name.test.ts`
- **Types**: `index.ts` (in types folder)
- **Configs**: `*.config.ts`

### Module Dependencies
```
Content Scripts ─┐
                 ├──> Background Worker ──> Storage Layer
Popup UI ────────┘
```

**Rules**:
- Content scripts and popup never communicate directly
- All communication goes through background worker
- Storage layer is only accessed by background worker

---

## Coding Standards

### TypeScript
```typescript
// ✅ Good
async function savePrompt(prompt: CapturedPrompt): Promise<void> {
  // Implementation
}

// ❌ Bad
async function savePrompt(prompt: any) {
  // Implementation
}
```

**Rules**:
- Always use TypeScript strict mode
- Never use `any` (use `unknown` if needed)
- Export interfaces for public APIs
- Use `type` for unions, `interface` for objects

### Error Handling
```typescript
// ✅ Good
import { withErrorBoundary } from '@/utils/error-boundary';

const handleClick = withErrorBoundary(
  async () => {
    await riskyOperation();
  },
  undefined,
  'handleClick'
);

// ❌ Bad
const handleClick = async () => {
  try {
    await riskyOperation();
  } catch (error) {
    console.error(error); // Never use console directly
  }
};
```

**Rules**:
- Wrap all async operations with `withErrorBoundary`
- Use specific error types (`StorageError`, `PlatformDetectionError`)
- Always provide context string for error boundary
- Use `logger` instead of `console`

### Logging
```typescript
// ✅ Good
import { logger } from '@/utils/logger';

logger.info('User action performed', { action, timestamp });
logger.error('Operation failed', error);

// ❌ Bad
console.log('User action performed'); // Stripped in production anyway
```

**Levels**:
- `debug`: Verbose developer information
- `info`: General information flow
- `warn`: Warning conditions
- `error`: Error conditions requiring attention

### Async/Await
```typescript
// ✅ Good
async function loadData() {
  const prompts = await getRecentPrompts();
  const stats = await getStorageStats();
  return { prompts, stats };
}

// ❌ Bad
function loadData() {
  return getRecentPrompts().then(prompts => {
    return getStorageStats().then(stats => {
      return { prompts, stats };
    });
  });
}
```

### DOM Manipulation
```typescript
// ✅ Good
import { queryElement, getInputValue } from '@/utils/dom-helpers';

const input = queryElement(config.selectors.inputField);
if (input) {
  const value = getInputValue(input);
}

// ❌ Bad
const input = document.querySelector('input'); // Not platform-agnostic
const value = input.value; // Doesn't work for contenteditable
```

---

## Testing

### Running Tests
```bash
# Run all tests
npm test

# Watch mode
npm test -- --watch

# Coverage report
npm test -- --coverage

# UI mode
npm run test:ui

# Single test file
npm test -- src/test/platform-detector.test.ts
```

### Writing Tests
```typescript
import { describe, it, expect, beforeEach } from 'vitest';

describe('Platform Detection', () => {
  beforeEach(() => {
    // Setup
  });

  it('should detect Claude platform', () => {
    const result = detectPlatform('https://claude.ai/chat/123');
    expect(result).toBe('claude');
  });

  it('should return null for unknown platforms', () => {
    const result = detectPlatform('https://example.com');
    expect(result).toBeNull();
  });
});
```

### Test Coverage Goals
- **Unit Tests**: >80% coverage
- **Integration Tests**: Critical paths
- **E2E Tests**: Happy path workflows

### Mocking Chrome API
```typescript
// Already setup in test/setup.ts
import { vi } from 'vitest';

// In your test
chrome.runtime.sendMessage = vi.fn().mockResolvedValue({ success: true });
```

---

## Debugging

### Chrome DevTools

**Background Worker**:
1. Go to `chrome://extensions`
2. Find Halleys
3. Click "service worker" link
4. DevTools opens for background context

**Content Script**:
1. Open page (e.g., claude.ai)
2. Open DevTools (F12)
3. Console shows content script logs
4. Sources tab shows injected scripts

**Popup**:
1. Right-click extension icon
2. Select "Inspect popup"
3. DevTools opens for popup

### Debug Logging
```typescript
import { logger } from '@/utils/logger';

// Only logs in development mode
logger.debug('Detailed debug info', { data });
logger.info('General info');
logger.warn('Warning condition', { details });
logger.error('Error occurred', error);
```

### Common Issues

**Content script not loading**:
```bash
# Check manifest.json matches patterns
# Check browser console for errors
# Verify URL matches platform pattern
```

**Storage not persisting**:
```bash
# Check IndexedDB in DevTools > Application > Storage
# Verify database name: PromptManagerDB
# Check for quota errors
```

**Messages not sending**:
```bash
# Verify service worker is active
# Check message type is correct
# Ensure response handler exists
```

---

## Building

### Development Build
```bash
npm run dev
# Creates dist/ with sourcemaps
# Includes debug logging
# Not minified
```

### Production Build
```bash
npm run build
# Creates dist/ without sourcemaps
# Strips debug logging
# Minified
```

### Build Output
```
dist/
├── manifest.json
├── background/
│   └── service-worker.js
├── content/
│   ├── claude.js
│   ├── chatgpt.js
│   ├── gemini.js
│   └── grok.js
├── popup/
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
└── icons/
    ├── icon-16.png
    ├── icon-32.png
    ├── icon-48.png
    └── icon-128.png
```

### Build Optimization
- Vite automatically tree-shakes unused code
- Minification via terser
- CSS minification
- Asset optimization

---

## Common Tasks

### Adding a New Platform

1. **Add configuration**:
```typescript
// src/platform/platform-configs.ts
const newPlatformConfig: PlatformConfig = {
  name: 'newplatform',
  urlPatterns: [/^https:\/\/newplatform\.com\/.*/],
  selectors: {
    inputField: ['textarea.prompt'],
    submitButton: ['button.send'],
    conversationContainer: ['.chat'],
    messageElements: ['.message'],
  },
  badgeColor: '#FF5733',
  displayName: 'NewPlatform',
};

export const PLATFORM_CONFIGS = {
  // ... existing
  newplatform: newPlatformConfig,
};
```

2. **Create content script**:
```typescript
// src/content/newplatform.ts
import { BaseContentScript } from './base-content-script';
import { PLATFORM_CONFIGS } from '@/platform/platform-configs';

class NewPlatformContentScript extends BaseContentScript {
  constructor() {
    super(PLATFORM_CONFIGS.newplatform);
  }
}

const script = new NewPlatformContentScript();
void script.initialize();
```

3. **Update manifest**:
```json
{
  "content_scripts": [
    {
      "matches": ["https://newplatform.com/*"],
      "js": ["content/newplatform.js"]
    }
  ],
  "host_permissions": [
    "https://newplatform.com/*"
  ]
}
```

4. **Write tests**:
```typescript
// src/test/newplatform.test.ts
describe('NewPlatform Detection', () => {
  it('should detect NewPlatform URLs', () => {
    expect(detectPlatform('https://newplatform.com/chat')).toBe('newplatform');
  });
});
```

### Adding a New Message Type

1. **Define type**:
```typescript
// src/types/index.ts
export interface NewActionMessage extends BaseMessage {
  type: 'NEW_ACTION';
  payload: SomeData;
}

export type ExtensionMessage =
  | PromptCapturedMessage
  // ... existing
  | NewActionMessage;
```

2. **Handle in background**:
```typescript
// src/background/service-worker.ts
switch (message.type) {
  case 'NEW_ACTION':
    return await handleNewAction(message.payload);
  // ...
}
```

3. **Send from content/popup**:
```typescript
const response = await chrome.runtime.sendMessage({
  type: 'NEW_ACTION',
  payload: data,
  timestamp: new Date().toISOString(),
});
```

### Updating Database Schema

1. **Increment version**:
```typescript
// src/storage/database.ts
const DB_VERSION = 2; // Was 1
```

2. **Add migration**:
```typescript
upgrade(db, oldVersion, newVersion, transaction) {
  if (oldVersion < 2) {
    // Migration from v1 to v2
    const store = transaction.objectStore('prompts');
    store.createIndex('new-index', 'newField');
  }
}
```

3. **Update types**:
```typescript
// src/types/index.ts
export interface CapturedPrompt {
  // ... existing fields
  newField?: string; // Optional for backward compat
}
```

---

## Troubleshooting

### Build Errors

**Module not found**:
```bash
# Check path alias in tsconfig.json
# Ensure file exists
# Restart TypeScript server
```

**Type errors**:
```bash
# Run type check
npm run type-check

# Fix or add type annotations
# Check imports are correct
```

### Runtime Errors

**Extension not loading**:
```bash
# Check manifest.json syntax
# Verify all files referenced in manifest exist
# Check browser console for errors
```

**Content script not injecting**:
```bash
# Verify URL matches pattern in manifest
# Check host_permissions includes URL
# Reload extension
```

**Storage errors**:
```bash
# Check IndexedDB quota
# Verify database version migration
# Clear IndexedDB in DevTools
```

### Performance Issues

**Slow popup load**:
```bash
# Check query performance in DevTools
# Reduce limit on getRecentPrompts
# Add indexes to common queries
```

**High memory usage**:
```bash
# Check for listener leaks
# Verify MutationObserver is disconnected
# Profile with Chrome DevTools Memory
```

---

## Resources

- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/)
- [Manifest V3 Migration](https://developer.chrome.com/docs/extensions/mv3/intro/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/)
- [Vitest Documentation](https://vitest.dev/)
- [Vite Documentation](https://vitejs.dev/)

---

**Happy Coding!** 🚀
