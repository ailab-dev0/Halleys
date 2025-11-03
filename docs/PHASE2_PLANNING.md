# 📋 Phase 2 Planning Notes

Preparation notes for Phase 2 development based on Phase 1 learnings.

---

## Phase 1 Learnings & Feedback

### What Went Well ✅
- Clean separation of concerns makes code maintainable
- Platform detection works reliably across URL variations
- IndexedDB provides fast, reliable storage
- Modular architecture easy to extend
- TypeScript caught many potential bugs

### Areas for Improvement 🔧
- DOM selectors may need periodic updates as platforms change
- MutationObserver could be more selective (performance)
- Popup could show more metadata (response pairs, token counts)
- No way to manually trigger capture (auto-only currently)
- Limited to text prompts (no image/file attachments)

### Known Issues 🐛
1. Content scripts may not detect elements on very slow page loads
2. No handling of multi-turn conversations (context)
3. Badge doesn't update immediately on SPA navigation
4. No duplicate detection (same prompt captured multiple times)

---

## Phase 2 Requirements

### 1. Advanced Search & Filter

**User Stories**:
- As a user, I want to search prompts by keywords
- As a user, I want to filter by platform, date, or tags
- As a user, I want to sort by date, length, or relevance

**Technical Requirements**:
- Full-text search index in IndexedDB
- Search query parser
- Filter state management
- Sort algorithms
- Virtual scrolling for large result sets

**Implementation Notes**:
```typescript
// Add search index to database schema
interface PromptManagerDB extends DBSchema {
  prompts: {
    indexes: {
      'by-platform': Platform;
      'by-timestamp': string;
      'by-url': string;
      'by-content': string; // NEW: Full-text index
    };
  };
  search_index: { // NEW: Separate search index table
    key: string;
    value: {
      promptId: string;
      tokens: string[];
      vector: number[];
    };
  };
}
```

**UI Components**:
- Search input with autocomplete
- Filter chips (platform, date range)
- Sort dropdown
- Result count indicator
- Clear filters button

---

### 2. Import/Export UI

**User Stories**:
- As a user, I want to export my prompts to JSON
- As a user, I want to export to CSV for analysis
- As a user, I want to export to Markdown for documentation
- As a user, I want to import prompts from backup

**Export Formats**:

**JSON**:
```json
{
  "version": "1.0",
  "exported": "2024-01-15T10:30:00Z",
  "prompts": [...]
}
```

**CSV**:
```csv
id,content,platform,timestamp,url,captureMethod
abc123,"Hello AI",claude,2024-01-15T10:30:00Z,https://...,submit
```

**Markdown**:
```markdown
# Halleys Prompt Export

## Claude Prompts

### 2024-01-15 10:30
Hello AI
```

**Implementation**:
- Format converter service
- File download handler
- Import validation
- Duplicate resolution UI

---

### 3. Prompt Organization

**Features**:
- **Tags**: User-defined labels for prompts
- **Categories**: Hierarchical organization
- **Favorites**: Star important prompts
- **Collections**: Group related prompts

**Database Schema Changes**:
```typescript
interface CapturedPrompt {
  // ... existing fields
  tags: string[];
  category?: string;
  isFavorite: boolean;
  collectionIds: string[];
}

interface Collection {
  id: string;
  name: string;
  description: string;
  promptIds: string[];
  createdAt: string;
}
```

**UI Components**:
- Tag editor
- Category tree
- Collection manager
- Favorite toggle

---

### 4. Better Capture

**Manual Capture Mode**:
- Toggle auto-capture on/off per platform
- Manual capture button in popup
- Capture selection (highlight text)
- Capture with custom notes

**Response Capture**:
- Capture AI responses paired with prompts
- Store as conversation threads
- Link prompt → response → follow-up

**Draft Auto-Save**:
- Monitor input field changes
- Auto-save drafts every 30 seconds
- Recover unsent prompts after crash

**Schema Changes**:
```typescript
interface CapturedPrompt {
  // ... existing fields
  response?: string;
  conversationId?: string;
  parentPromptId?: string;
  isDraft: boolean;
  notes?: string;
}

interface Conversation {
  id: string;
  platform: Platform;
  startedAt: string;
  promptIds: string[];
  title?: string;
}
```

---

### 5. Settings & Customization

**Settings Structure**:
```typescript
interface Settings {
  general: {
    autoCapture: boolean;
    captureResponses: boolean;
    showNotifications: boolean;
  };
  platforms: Record<Platform, {
    enabled: boolean;
    autoCapture: boolean;
    customSelectors?: Partial<PlatformSelectors>;
  }>;
  storage: {
    maxPrompts: number;
    autoCleanup: boolean;
    cleanupAfterDays: number;
  };
  keyboard: {
    shortcuts: Record<string, string>;
  };
  ui: {
    theme: 'light' | 'dark' | 'auto';
    promptsPerPage: number;
    defaultSort: 'date' | 'platform' | 'length';
  };
}
```

**Settings UI**:
- Tabbed settings page
- Per-platform toggles
- Keyboard shortcut editor
- Storage usage meter
- Theme picker

---

## Technical Improvements

### Performance
1. **Lazy Loading**: Only load visible prompts
2. **Virtual Scrolling**: Handle 10,000+ prompts
3. **Background Indexing**: Index prompts in background
4. **Query Optimization**: Use compound indexes
5. **Caching**: Cache recent queries

### Code Quality
1. **More Tests**: Increase coverage to 85%+
2. **Integration Tests**: Test cross-component communication
3. **E2E Tests**: Playwright or Puppeteer tests
4. **Documentation**: JSDoc for all public APIs
5. **Code Review**: Establish review process

### Architecture
1. **State Management**: Consider Zustand or Jotai for popup
2. **Component Library**: Extract reusable UI components
3. **API Layer**: Formalize message passing interface
4. **Error Tracking**: Better error reporting system
5. **Migration System**: Automated data migrations

---

## Database Schema V2

```typescript
interface PromptManagerDB extends DBSchema {
  // Version 2 schema
  prompts: {
    key: string;
    value: CapturedPrompt & {
      tags: string[];
      category?: string;
      isFavorite: boolean;
      collectionIds: string[];
      response?: string;
      conversationId?: string;
      isDraft: boolean;
      notes?: string;
    };
    indexes: {
      'by-platform': Platform;
      'by-timestamp': string;
      'by-url': string;
      'by-content': string;
      'by-tag': string;
      'by-category': string;
      'by-favorite': boolean;
      'by-conversation': string;
    };
  };
  conversations: {
    key: string;
    value: Conversation;
    indexes: {
      'by-platform': Platform;
      'by-date': string;
    };
  };
  collections: {
    key: string;
    value: Collection;
  };
  settings: {
    key: string;
    value: Settings;
  };
  search_index: {
    key: string;
    value: SearchIndexEntry;
  };
}
```

---

## UI Mockups (Text)

### Enhanced Popup
```
┌─────────────────────────────────────┐
│ ☄️ Halleys          [Settings] [⋮] │
├─────────────────────────────────────┤
│ [Search prompts...]          [🔍]   │
├─────────────────────────────────────┤
│ Filters: [All] [Claude] [⭐Favs]    │
├─────────────────────────────────────┤
│ Collections ▾                       │
│ • Work (23)                         │
│ • Personal (15)                     │
├─────────────────────────────────────┤
│ Recent Prompts                      │
│ ┌─────────────────────────────────┐ │
│ │ 🤖 Claude • 2m ago           ⭐ │ │
│ │ Help me write a function...    │ │
│ │ #coding #typescript            │ │
│ └─────────────────────────────────┘ │
│ ┌─────────────────────────────────┐ │
│ │ 💬 ChatGPT • 1h ago             │ │
│ │ Explain quantum computing...   │ │
│ │ #learning                      │ │
│ └─────────────────────────────────┘ │
├─────────────────────────────────────┤
│ Total: 150 • Storage: 2.3 MB      │
└─────────────────────────────────────┘
```

### Settings Page
```
┌─────────────────────────────────────┐
│ Settings                      [✕]   │
├─────────────────────────────────────┤
│ [General] [Platforms] [Storage] [UI]│
├─────────────────────────────────────┤
│ General Settings                    │
│ ☑ Auto-capture prompts              │
│ ☑ Capture AI responses              │
│ ☐ Show notifications                │
│                                     │
│ Platform Settings                   │
│ Claude       [Enabled] [Configure]  │
│ ChatGPT      [Enabled] [Configure]  │
│ Gemini       [Enabled] [Configure]  │
│ Grok         [Enabled] [Configure]  │
│                                     │
│ [Save] [Reset to Defaults]          │
└─────────────────────────────────────┘
```

---

## Migration Plan

### From Phase 1 to Phase 2

1. **Database Migration**:
```typescript
// In upgrade handler
if (oldVersion < 2) {
  // Add new indexes
  const promptStore = transaction.objectStore('prompts');
  promptStore.createIndex('by-tag', 'tags', { multiEntry: true });
  promptStore.createIndex('by-category', 'category');
  promptStore.createIndex('by-favorite', 'isFavorite');

  // Create new stores
  db.createObjectStore('conversations', { keyPath: 'id' });
  db.createObjectStore('collections', { keyPath: 'id' });
  db.createObjectStore('settings', { keyPath: 'key' });

  // Migrate existing data
  const cursor = promptStore.openCursor();
  cursor.onsuccess = (event) => {
    const cursor = event.target.result;
    if (cursor) {
      const prompt = cursor.value;
      prompt.tags = [];
      prompt.isFavorite = false;
      prompt.collectionIds = [];
      prompt.isDraft = false;
      cursor.update(prompt);
      cursor.continue();
    }
  };
}
```

2. **Code Migration**:
- Keep Phase 1 code in `v1/` folder for reference
- Gradually refactor to new architecture
- Maintain backward compatibility for 1 release

3. **User Migration**:
- Automatic migration on first Phase 2 launch
- Export backup before migration
- Show migration progress UI
- Rollback option if migration fails

---

## Testing Strategy for Phase 2

### New Test Types

1. **Search Tests**:
```typescript
describe('Search', () => {
  it('should find prompts by keyword');
  it('should handle fuzzy matching');
  it('should rank results by relevance');
  it('should handle special characters');
});
```

2. **Filter Tests**:
```typescript
describe('Filters', () => {
  it('should filter by platform');
  it('should filter by date range');
  it('should filter by tags');
  it('should combine multiple filters');
});
```

3. **Import/Export Tests**:
```typescript
describe('Export', () => {
  it('should export to JSON');
  it('should export to CSV');
  it('should export to Markdown');
  it('should handle large datasets');
});
```

---

## Bundle Size Budget

Phase 2 target: **<2MB** (up from <1MB in Phase 1)

Breakdown:
- Core functionality: 400KB
- Search/filter: 300KB
- Organization features: 200KB
- Import/export: 200KB
- Settings UI: 300KB
- UI enhancements: 400KB
- Buffer: 200KB

**Optimization Strategies**:
- Code splitting by feature
- Lazy load settings page
- Tree shake unused libraries
- Compress assets

---

## Phase 2 Timeline Estimate

**Assuming 1 developer, part-time**:

1. Week 1-2: Search & Filter (40h)
2. Week 3: Import/Export (20h)
3. Week 4-5: Organization (40h)
4. Week 6: Better Capture (20h)
5. Week 7-8: Settings & Polish (40h)
6. Week 9: Testing & Documentation (20h)
7. Week 10: Beta testing & fixes (20h)

**Total**: ~200 hours (~2.5 months part-time)

---

## Success Metrics for Phase 2

1. **User Engagement**:
   - Average prompts per user: >50
   - Active usage days per week: >3
   - Feature adoption rate: >60%

2. **Performance**:
   - Search latency: <100ms
   - Popup load time: <200ms
   - Memory usage: <20MB

3. **Quality**:
   - Test coverage: >85%
   - Bug reports: <10/month
   - Crash rate: <0.1%

---

## Open Questions for Phase 2

1. Should we support prompt templates?
2. Do users want prompt sharing/export links?
3. Should we add AI-powered prompt suggestions?
4. Is offline mode important?
5. Should we support browser sync across devices?

---

**Phase 2 will make Halleys truly useful for power users!**

Continue refining based on Phase 1 user feedback.
