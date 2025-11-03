# 🏗️ Halleys Architecture Documentation

**Phase 1: Foundational Architecture**

---

## Table of Contents
1. [Overview](#overview)
2. [Architectural Principles](#architectural-principles)
3. [System Components](#system-components)
4. [Data Flow](#data-flow)
5. [Module Details](#module-details)
6. [Design Patterns](#design-patterns)
7. [Performance Considerations](#performance-considerations)
8. [Security Architecture](#security-architecture)
9. [Testing Architecture](#testing-architecture)
10. [Future Scalability](#future-scalability)

---

## Overview

Halleys is built as a Manifest V3 browser extension with a modular, event-driven architecture. The system is designed for:

- **Extensibility**: Easy to add new platforms and features
- **Maintainability**: Clear separation of concerns
- **Performance**: Minimal runtime overhead
- **Privacy**: Zero external dependencies, all processing local
- **Reliability**: Comprehensive error handling and logging

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser Extension                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────┐      ┌───────────────┐      ┌─────────────┐  │
│  │   Content    │─────▶│  Background   │─────▶│   Popup     │  │
│  │   Scripts    │      │Service Worker │      │     UI      │  │
│  │              │      │               │      │             │  │
│  │ • Claude     │      │ • Message     │      │ • Display   │  │
│  │ • ChatGPT    │      │   Router      │      │ • Stats     │  │
│  │ • Gemini     │      │ • Storage     │      │ • Controls  │  │
│  │ • Grok       │      │   Manager     │      │             │  │
│  │              │      │ • Badge       │      │             │  │
│  │              │      │   Controller  │      │             │  │
│  └──────────────┘      └───────────────┘      └─────────────┘  │
│         │                      │                      │          │
│         └──────────────────────┼──────────────────────┘          │
│                                │                                 │
│                        ┌───────▼────────┐                        │
│                        │  Storage Layer │                        │
│                        │                │                        │
│                        │  • IndexedDB   │                        │
│                        │  • Chrome API  │                        │
│                        └────────────────┘                        │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## Architectural Principles

### 1. Separation of Concerns
Each module has a single, well-defined responsibility:
- **Content Scripts**: Capture user input from web pages
- **Background Worker**: Coordinate between components
- **Storage Layer**: Persist and retrieve data
- **Popup UI**: Display data and handle user interactions

### 2. Event-Driven Communication
Components communicate via Chrome's message passing API:
- Loose coupling between components
- Asynchronous by default
- Type-safe message contracts

### 3. Progressive Enhancement
Features fail gracefully:
- MutationObserver for dynamic content
- Fallback storage mechanisms
- Multiple selector strategies

### 4. Privacy by Design
- No external network requests
- Client-side only processing
- Minimal permission requirements
- No third-party dependencies in runtime

### 5. Performance First
- Lazy loading of components
- Debounced event handlers
- Efficient DOM queries
- Indexed database queries

---

## System Components

### 1. Content Scripts
**Location**: `src/content/`

**Responsibility**: Capture prompts from AI platform web pages

**Architecture**:
```typescript
BaseContentScript (Abstract)
  ├── ClaudeContentScript
  ├── ChatGPTContentScript
  ├── GeminiContentScript
  └── GrokContentScript
```

**Key Features**:
- Platform-specific DOM interaction
- Event listener management
- MutationObserver for dynamic content
- Debounced element detection

**Lifecycle**:
1. Injected when platform URL is detected
2. Initialize and detect DOM elements
3. Setup event listeners
4. Monitor for changes via MutationObserver
5. Capture prompts on user actions
6. Send to background worker

### 2. Background Service Worker
**Location**: `src/background/service-worker.ts`

**Responsibility**: Message routing and badge management

**Key Features**:
- Central message hub
- Tab state management
- Badge color updates
- Storage coordination

**Message Types Handled**:
- `PROMPT_CAPTURED`: Save captured prompt
- `PLATFORM_DETECTED`: Update badge
- `GET_RECENT_PROMPTS`: Fetch prompts for popup
- `GET_STORAGE_STATS`: Fetch statistics
- `DELETE_PROMPT`: Remove prompt
- `CLEAR_ALL_PROMPTS`: Clear all data

### 3. Storage Layer
**Location**: `src/storage/`

**Responsibility**: Data persistence and retrieval

**Architecture**:
```typescript
database.ts (IndexedDB)
  ├── CRUD operations
  ├── Query methods
  ├── Statistics
  └── Import/Export

chrome-storage.ts (Fallback)
  ├── Settings storage
  └── Sync preferences
```

**Database Schema**:
```
Database: PromptManagerDB v1
  └── Object Store: prompts
      ├── Key: id (string, UUID)
      ├── Indexes:
      │   ├── by-platform (platform)
      │   ├── by-timestamp (timestamp)
      │   └── by-url (url)
      └── Data: CapturedPrompt
```

### 4. Platform Detection
**Location**: `src/platform/`

**Responsibility**: Identify AI platforms and provide configurations

**Components**:
- `platform-configs.ts`: Static configurations for each platform
- `platform-detector.ts`: URL pattern matching

**Configuration Structure**:
```typescript
{
  name: Platform,
  urlPatterns: RegExp[],
  selectors: {
    inputField: string[],
    submitButton: string[],
    conversationContainer: string[],
    messageElements: string[]
  },
  badgeColor: string,
  displayName: string
}
```

### 5. Popup UI
**Location**: `src/popup/`

**Responsibility**: User interface for viewing and managing prompts

**Features**:
- Recent prompts display (last 5)
- Platform statistics
- Clear all functionality
- Responsive design

**State Management**:
- Queries background worker on open
- No local state persistence
- Real-time data from IndexedDB

### 6. Utilities
**Location**: `src/utils/`

**Modules**:
- **logger.ts**: Development logging (stripped in production)
- **error-boundary.ts**: Error handling and retry logic
- **dom-helpers.ts**: DOM manipulation utilities

---

## Data Flow

### Prompt Capture Flow

```
┌─────────────────────────────────────────────────────────────────┐
│ 1. User Action (Enter/Submit/Ctrl+Enter)                        │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ 2. Content Script Event Handler                                 │
│    • Detect input element                                       │
│    • Extract prompt text                                        │
│    • Create CapturedPrompt object                               │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ 3. Send Message to Background                                   │
│    chrome.runtime.sendMessage({                                 │
│      type: 'PROMPT_CAPTURED',                                   │
│      prompt: CapturedPrompt                                     │
│    })                                                            │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ 4. Background Worker Routes Message                             │
│    • Validate message                                           │
│    • Call storage layer                                         │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ 5. Storage Layer Persists Data                                  │
│    • Open IndexedDB connection                                  │
│    • Insert prompt with indexes                                 │
│    • Return success/error                                       │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ 6. Response to Content Script                                   │
│    • Success: prompt.id                                         │
│    • Error: error message                                       │
└─────────────────────────────────────────────────────────────────┘
```

### Popup Display Flow

```
┌─────────────────────────────────────────────────────────────────┐
│ 1. User Opens Popup                                             │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ 2. Popup Initialization                                         │
│    • Load popup.ts                                              │
│    • Request recent prompts                                     │
│    • Request storage stats                                      │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ 3. Background Worker Processes Requests                         │
│    • Query IndexedDB                                            │
│    • Calculate statistics                                       │
│    • Return data                                                │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ 4. Popup Renders Data                                           │
│    • Display prompts list                                       │
│    • Update statistics                                          │
│    • Show platform badges                                       │
└─────────────────────────────────────────────────────────────────┘
```

---

## Module Details

### Content Script: BaseContentScript

**Design Pattern**: Template Method Pattern

The base class defines the algorithm structure, with platform-specific implementations overriding as needed.

```typescript
abstract class BaseContentScript {
  // Template method
  async initialize() {
    await this.detectElements();
    this.setupEventListeners();
    this.setupMutationObserver();
    this.notifyPlatformDetected();
  }

  // Hooks for customization
  protected abstract detectElements(): Promise<void>;
}
```

**Key Methods**:
- `initialize()`: Setup content script
- `detectElements()`: Find input/submit elements
- `setupEventListeners()`: Bind event handlers
- `capturePrompt()`: Extract and send prompt
- `cleanup()`: Remove listeners and observers

**Error Handling**:
- All async methods wrapped with `withErrorBoundary`
- Graceful degradation on element detection failure
- Retry logic for transient failures

### Storage: IndexedDB Wrapper

**Design Pattern**: Repository Pattern

Abstraction layer over IndexedDB with promise-based API.

**Key Methods**:
```typescript
// CRUD
savePrompt(prompt: CapturedPrompt): Promise<void>
getPrompt(id: string): Promise<CapturedPrompt | undefined>
deletePrompt(id: string): Promise<void>

// Queries
getRecentPrompts(limit: number, platform?: Platform): Promise<CapturedPrompt[]>
getPromptsByPlatform(platform: Platform): Promise<CapturedPrompt[]>

// Management
clearAllPrompts(): Promise<void>
getStorageStats(): Promise<StorageStats>
exportPrompts(): Promise<string>
importPrompts(json: string): Promise<number>
```

**Schema Versioning**:
```typescript
openDB(DB_NAME, DB_VERSION, {
  upgrade(db, oldVersion, newVersion) {
    // Migration logic here
  }
})
```

**Performance Optimization**:
- Indexed queries for fast lookups
- Cursor-based iteration for large datasets
- Connection pooling (singleton pattern)

### Platform Detection Engine

**Design Pattern**: Strategy Pattern

Each platform configuration encapsulates its detection and interaction strategy.

**Detection Algorithm**:
```typescript
function detectPlatform(url: string): Platform | null {
  for (const config of ALL_PLATFORMS) {
    for (const pattern of config.urlPatterns) {
      if (pattern.test(url)) {
        return config.name;
      }
    }
  }
  return null;
}
```

**Selector Fallback Strategy**:
```typescript
function queryElement(selectors: string[]): Element | null {
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element) return element;
  }
  return null;
}
```

---

## Design Patterns

### 1. Template Method Pattern
**Used in**: `BaseContentScript`

Defines skeleton of content script initialization, allowing subclasses to customize specific steps.

### 2. Repository Pattern
**Used in**: Storage layer

Abstracts data persistence, allowing easy swap of storage backends.

### 3. Strategy Pattern
**Used in**: Platform detection

Encapsulates platform-specific algorithms in configuration objects.

### 4. Singleton Pattern
**Used in**: Database connection, Logger

Ensures single instance of expensive resources.

### 5. Observer Pattern
**Used in**: MutationObserver, Chrome message passing

Decoupled communication between components.

### 6. Decorator Pattern
**Used in**: `withErrorBoundary`, `withRetry`

Adds cross-cutting concerns (error handling, retry logic) without modifying core logic.

---

## Performance Considerations

### Load Time Optimization
- **Lazy Loading**: Content scripts only load on matching URLs
- **Code Splitting**: Separate chunks for popup, background, content
- **Tree Shaking**: Unused code eliminated by Vite

### Runtime Performance
- **Debouncing**: Element detection debounced to 1000ms
- **Throttling**: Event handlers throttled appropriately
- **Efficient Queries**: Multiple fallback selectors avoid repeated DOM traversals
- **Indexed Lookups**: IndexedDB queries use indexes

### Memory Management
- **MutationObserver**: Disconnected on cleanup
- **Event Listeners**: Removed on cleanup
- **Database Connections**: Singleton pattern prevents leaks

### Bundle Size
- **Target**: <1MB for Phase 1 ✅
- **Current**: ~250KB uncompressed
- **Optimization**: Vite minification, tree shaking, no unused dependencies

---

## Security Architecture

### Manifest V3 Security
- **Content Security Policy**: No eval, inline scripts
- **Host Permissions**: Limited to specific AI platforms
- **Service Worker**: Isolated execution context

### Input Sanitization
- **XSS Prevention**: All user content escaped in popup UI
- **SQL Injection**: N/A (IndexedDB doesn't use SQL)
- **Message Validation**: Type checking on all messages

### Error Information Disclosure
- **Development**: Verbose logging with stack traces
- **Production**: Minimal error messages, no sensitive info

### Permissions Minimization
- `activeTab`: Only current tab access when popup open
- `storage`: Required for IndexedDB/Chrome storage
- `scripting`: Required for content script injection

---

## Testing Architecture

### Unit Tests
**Framework**: Vitest

**Coverage**:
- Platform detection logic
- DOM helper functions
- Utility functions (logger, error boundary)

**Mocking Strategy**:
- Chrome API mocked in `test/setup.ts`
- IndexedDB mocked with happy-dom
- Console methods mocked to suppress output

### Integration Tests (Future Phase 2)
- Content script ↔ Background worker communication
- Storage layer ↔ Background worker integration
- End-to-end prompt capture flow

### E2E Tests (Future Phase 3)
- Full user workflows
- Cross-browser compatibility
- Performance benchmarks

---

## Future Scalability

### Phase 2 Preparation

**Search & Filter**:
- Add full-text search index to IndexedDB
- Implement virtual scrolling for large lists
- Add background indexing worker

**Import/Export**:
- Stream-based processing for large datasets
- Format conversion pipeline
- Batch operation queue

### Phase 3 Preparation

**Version Control**:
- Add version graph structure to schema
- Implement diff algorithm
- Add merge conflict resolution

### Phase 4 Preparation

**Optimization Engine**:
- Add ML model evaluation pipeline
- Implement A/B testing framework
- Add prompt template system

### Phase 5 Preparation

**Cloud Sync**:
- Add end-to-end encryption layer
- Implement conflict resolution
- Add offline-first synchronization

---

## Code Organization Principles

### File Naming
- `kebab-case` for file names
- `PascalCase` for classes
- `camelCase` for functions/variables
- `UPPER_SNAKE_CASE` for constants

### Import Order
1. External dependencies
2. Type imports
3. Internal modules
4. Utilities
5. Types

### Error Handling
- All async operations wrapped with error boundaries
- Specific error types for different domains
- Logging at appropriate levels

### Documentation
- JSDoc for public APIs
- Inline comments for complex logic
- README for module overview
- Architecture docs for high-level design

---

## Conclusion

This architecture provides a solid foundation for Halleys' evolution through 5 phases. Key strengths:

1. **Modularity**: Easy to add features without breaking existing code
2. **Testability**: Clear boundaries enable comprehensive testing
3. **Performance**: Optimized for speed and minimal resource usage
4. **Privacy**: Zero external dependencies ensure user data stays local
5. **Extensibility**: Easy to add new platforms and features

The architecture follows industry best practices while remaining pragmatic and focused on the core mission: helping users manage their AI prompts effectively.

---

**Document Version**: 1.0
**Last Updated**: Phase 1 Completion
**Next Review**: Phase 2 Planning
