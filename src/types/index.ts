/**
 * Core type definitions for Halleys Prompt Manager
 */

/**
 * Supported AI platforms
 */
export type Platform = 'claude' | 'chatgpt' | 'gemini' | 'grok';

/**
 * Methods by which a prompt can be captured
 */
export type CaptureMethod = 'submit' | 'shortcut' | 'auto';

/**
 * Captured prompt data structure
 */
export interface CapturedPrompt {
  id: string;           // UUID v4
  content: string;      // Raw prompt text
  platform: Platform;   // AI platform where prompt was captured
  timestamp: string;    // ISO-8601 format
  url: string;          // Current page URL
  captureMethod: CaptureMethod;
}

/**
 * Platform configuration for detection and DOM interaction
 */
export interface PlatformConfig {
  name: Platform;
  urlPatterns: RegExp[];
  selectors: PlatformSelectors;
  badgeColor: string;
  displayName: string;
}

/**
 * Platform-specific DOM selectors
 */
export interface PlatformSelectors {
  inputField: string[];        // Selectors for prompt input fields
  submitButton: string[];      // Selectors for submit buttons
  conversationContainer: string[]; // Selectors for conversation area
  messageElements: string[];   // Selectors for individual messages
}

/**
 * Storage statistics and metadata
 */
export interface StorageStats {
  totalPrompts: number;
  promptsByPlatform: Record<Platform, number>;
  oldestPrompt: string | undefined;
  newestPrompt: string | undefined;
  storageSize: number;
}

/**
 * Logger levels
 */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

/**
 * Logger interface
 */
export interface Logger {
  debug(message: string, ...args: unknown[]): void;
  info(message: string, ...args: unknown[]): void;
  warn(message: string, ...args: unknown[]): void;
  error(message: string, ...args: unknown[]): void;
}

/**
 * Message types for extension communication
 */
export type MessageType =
  | 'PROMPT_CAPTURED'
  | 'PLATFORM_DETECTED'
  | 'GET_RECENT_PROMPTS'
  | 'GET_STORAGE_STATS'
  | 'DELETE_PROMPT'
  | 'CLEAR_ALL_PROMPTS'
  // Phase 2 message types
  | 'SEARCH_PROMPTS'
  | 'FIND_SIMILAR'
  | 'CHECK_DUPLICATES'
  | 'EXTRACT_METADATA'
  | 'EXPORT_DATA'
  | 'IMPORT_DATA';

/**
 * Base message structure
 */
export interface BaseMessage {
  type: MessageType;
  timestamp: string;
}

/**
 * Prompt captured message
 */
export interface PromptCapturedMessage extends BaseMessage {
  type: 'PROMPT_CAPTURED';
  prompt: CapturedPrompt;
}

/**
 * Platform detected message
 */
export interface PlatformDetectedMessage extends BaseMessage {
  type: 'PLATFORM_DETECTED';
  platform: Platform;
  url: string;
}

/**
 * Get recent prompts message
 */
export interface GetRecentPromptsMessage extends BaseMessage {
  type: 'GET_RECENT_PROMPTS';
  limit?: number;
}

/**
 * Get storage stats message
 */
export interface GetStorageStatsMessage extends BaseMessage {
  type: 'GET_STORAGE_STATS';
}

/**
 * Delete prompt message
 */
export interface DeletePromptMessage extends BaseMessage {
  type: 'DELETE_PROMPT';
  promptId: string;
}

/**
 * Clear all prompts message
 */
export interface ClearAllPromptsMessage extends BaseMessage {
  type: 'CLEAR_ALL_PROMPTS';
}

/**
 * Phase 2: Search prompts message
 */
export interface SearchPromptsMessage extends BaseMessage {
  type: 'SEARCH_PROMPTS';
  query: Record<string, unknown>; // SearchQuery
}

/**
 * Phase 2: Find similar prompts message
 */
export interface FindSimilarMessage extends BaseMessage {
  type: 'FIND_SIMILAR';
  content: string;
  threshold?: number;
  excludeId?: string;
}

/**
 * Phase 2: Check duplicates message
 */
export interface CheckDuplicatesMessage extends BaseMessage {
  type: 'CHECK_DUPLICATES';
  content: string;
  threshold?: number;
}

/**
 * Phase 2: Extract metadata message
 */
export interface ExtractMetadataMessage extends BaseMessage {
  type: 'EXTRACT_METADATA';
  content: string;
  platform: Platform;
  url?: string;
}

/**
 * Phase 2: Export data message
 */
export interface ExportDataMessage extends BaseMessage {
  type: 'EXPORT_DATA';
  format: 'json' | 'csv' | 'markdown';
  promptIds?: string[];
  options?: {
    format?: 'json' | 'csv' | 'markdown';
    includeVersions?: boolean;
    includeMetadata?: boolean;
  };
}

/**
 * Phase 2: Import data message
 */
export interface ImportDataMessage extends BaseMessage {
  type: 'IMPORT_DATA';
  data: string;
  format: 'json';
  options?: Record<string, unknown>; // Import options
}

/**
 * Union type of all message types
 */
export type ExtensionMessage =
  | PromptCapturedMessage
  | PlatformDetectedMessage
  | GetRecentPromptsMessage
  | GetStorageStatsMessage
  | DeletePromptMessage
  | ClearAllPromptsMessage
  // Phase 2 messages
  | SearchPromptsMessage
  | FindSimilarMessage
  | CheckDuplicatesMessage
  | ExtractMetadataMessage
  | ExportDataMessage
  | ImportDataMessage;

/**
 * Response wrapper for message handlers
 */
export interface MessageResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Content script context
 */
export interface ContentScriptContext {
  platform: Platform;
  config: PlatformConfig;
  logger: Logger;
}

/**
 * Error types
 */
export class PromptCaptureError extends Error {
  constructor(message: string, public cause?: Error) {
    super(message);
    this.name = 'PromptCaptureError';
  }
}

export class StorageError extends Error {
  constructor(message: string, public cause?: Error) {
    super(message);
    this.name = 'StorageError';
  }
}

export class PlatformDetectionError extends Error {
  constructor(message: string, public cause?: Error) {
    super(message);
    this.name = 'PlatformDetectionError';
  }
}
