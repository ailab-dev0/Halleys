/**
 * Phase 2 type definitions for Version Control and Advanced Storage
 */

import type { Platform, CaptureMethod } from './index';

/**
 * Change type for versioning
 */
export type ChangeType = 'major' | 'minor' | 'patch';

/**
 * Prompt category types
 */
export type PromptCategory =
  | 'coding'
  | 'writing'
  | 'analysis'
  | 'conversation'
  | 'creative'
  | 'technical'
  | 'academic'
  | 'business'
  | 'other';

/**
 * Prompt version metadata
 */
export interface PromptVersionMetadata {
  modelVersion?: string;           // Detected AI model (e.g., "GPT-4", "Claude 2")
  conversationId?: string;         // Platform conversation ID
  responseReceived: boolean;       // Track if response came back
  userRating?: 1 | 2 | 3 | 4 | 5;  // User effectiveness rating
  successMetrics?: {
    effectiveness: number;         // 0-100
    clarity: number;              // 0-100
  };
}

/**
 * Single version in prompt history
 */
export interface PromptVersion {
  version: string;                 // Semantic version (e.g., "1.2.3")
  content: string;                 // Prompt text
  platform: Platform;              // Platform where captured
  timestamp: string;               // ISO-8601 format
  parentVersion?: string;          // Parent version for branching
  changeType: ChangeType;          // Type of change from parent
  metadata: PromptVersionMetadata;
  hash: string;                    // SHA-256 of content
  diffStats?: {
    additions: number;
    deletions: number;
    changes: number;
  };
  captureMethod: CaptureMethod;
}

/**
 * Prompt metadata
 */
export interface PromptMetadata {
  title: string;                   // Auto-generated or user-defined
  description?: string;            // Optional description
  tags: string[];                  // User-defined tags
  category: PromptCategory;        // Auto-detected or manual
  isFavorite: boolean;
  isArchived: boolean;
}

/**
 * Versioned prompt (main storage structure)
 */
export interface VersionedPrompt {
  promptId: string;                // UUID - unique across versions
  currentVersion: string;          // Current semantic version
  metadata: PromptMetadata;
  versions: PromptVersion[];       // Complete version history
  createdAt: string;               // ISO-8601 format
  updatedAt: string;               // ISO-8601 format
}

/**
 * Diff operation types
 */
export type DiffOperation = 'add' | 'remove' | 'equal';

/**
 * Single diff chunk
 */
export interface DiffChunk {
  operation: DiffOperation;
  text: string;
  position: number;
}

/**
 * Result of comparing two versions
 */
export interface DiffResult {
  promptId: string;
  version1: string;
  version2: string;
  chunks: DiffChunk[];
  stats: {
    additions: number;
    deletions: number;
    changes: number;
    similarity: number;            // 0-100 percentage
  };
  timestamp: string;
}

/**
 * Search query structure
 */
export interface SearchQuery {
  text?: string;                   // Full-text search
  platforms?: Platform[];          // Filter by platforms
  tags?: string[];                 // Filter by tags
  category?: PromptCategory;       // Filter by category
  dateRange?: {
    start: string;                 // ISO-8601
    end: string;                   // ISO-8601
  };
  favoriteOnly?: boolean;
  excludeArchived?: boolean;
  minSimilarity?: number;          // For similarity search (0-100)
  limit?: number;
  offset?: number;
  sortBy?: 'timestamp' | 'title' | 'category' | 'platform';
  sortOrder?: 'asc' | 'desc';
}

/**
 * Search result
 */
export interface SearchResult {
  prompts: VersionedPrompt[];
  total: number;
  hasMore: boolean;
  query: SearchQuery;
}

/**
 * Export options
 */
export type ExportFormat = 'json' | 'csv' | 'markdown';

export interface ExportOptions {
  format: ExportFormat;
  includeVersions: boolean;
  includeMetadata: boolean;
  query?: SearchQuery;             // Filter what to export
}

/**
 * Import result
 */
export interface ImportResult {
  success: boolean;
  imported: number;
  skipped: number;
  errors: string[];
  duplicates: number;
  merged: number;
}

/**
 * Enhanced storage statistics
 */
export interface EnhancedStorageStats {
  totalPrompts: number;
  totalVersions: number;
  promptsByPlatform: Record<Platform, number>;
  promptsByCategory: Record<PromptCategory, number>;
  oldestPrompt: string | undefined;
  newestPrompt: string | undefined;
  storageSize: number;
  averageVersionsPerPrompt: number;
  favoriteCount: number;
  archivedCount: number;
  tagCloud: Array<{ tag: string; count: number }>;
}

/**
 * Similarity match
 */
export interface SimilarityMatch {
  promptId: string;
  version: string;
  similarity: number;              // 0-100
  matchedPrompt: VersionedPrompt;
}

/**
 * Auto-tag suggestion
 */
export interface TagSuggestion {
  tag: string;
  confidence: number;              // 0-100
  reason: string;
}

/**
 * Metadata extraction result
 */
export interface ExtractedMetadata {
  suggestedTitle: string;
  suggestedCategory: PromptCategory;
  suggestedTags: TagSuggestion[];
  detectedModel?: string;
  detectedLanguages?: string[];    // For code prompts
  promptType: 'question' | 'instruction' | 'conversation' | 'other';
  keywords: string[];
}

/**
 * Version comparison request
 */
export interface CompareVersionsRequest {
  promptId: string;
  version1: string;
  version2: string;
}

/**
 * Rollback request
 */
export interface RollbackRequest {
  promptId: string;
  targetVersion: string;
}

/**
 * Merge request for combining similar prompts
 */
export interface MergeRequest {
  sourcePromptId: string;
  targetPromptId: string;
  strategy: 'append' | 'merge' | 'replace';
}

/**
 * Version error types
 */
export class VersionError extends Error {
  constructor(message: string, public cause?: Error) {
    super(message);
    this.name = 'VersionError';
  }
}

export class DuplicateError extends Error {
  constructor(message: string, public existing: VersionedPrompt) {
    super(message);
    this.name = 'DuplicateError';
  }
}

export class MigrationError extends Error {
  constructor(message: string, public cause?: Error) {
    super(message);
    this.name = 'MigrationError';
  }
}

/**
 * Database migration
 */
export interface Migration {
  version: number;
  name: string;
  up: (db: IDBDatabase, transaction: IDBTransaction) => void | Promise<void>;
  down?: (db: IDBDatabase, transaction: IDBTransaction) => void | Promise<void>;
}

/**
 * Cache entry
 */
export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;                     // Time to live in ms
}
