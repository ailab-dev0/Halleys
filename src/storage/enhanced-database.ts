/**
 * Enhanced Storage Layer for Phase 2
 * Supports versioned prompts, advanced queries, and migrations
 */

import { openDB, IDBPDatabase, DBSchema } from 'idb';
import type {
  VersionedPrompt,
  PromptVersion,
  SearchQuery,
  SearchResult,
  EnhancedStorageStats,
  SimilarityMatch,
  DiffResult,
  Migration,
} from '@/types/phase2';
import type { Platform } from '@/types';
import { StorageError, MigrationError } from '@/types/phase2';
import { logger } from '@/utils/logger';
import { withRetry } from '@/utils/error-boundary';
import { calculateSimilarity, compareTexts } from '@/utils/diff';
import {
  createInitialVersion,
  createNewVersion,
  getLatestVersion,
  compareVersionsInPrompt,
} from '@/version-control/version-manager';

/**
 * Enhanced database schema with version support
 */
interface EnhancedPromptDB extends DBSchema {
  prompts: {
    key: string;
    value: VersionedPrompt;
    indexes: {
      'by-platform': Platform;
      'by-timestamp': string;
      'by-category': string;
      'by-tag': string;
      'by-favorite': number;
      'by-updated': string;
    };
  };
  // Cache for frequently accessed data
  cache: {
    key: string;
    value: {
      data: unknown;
      timestamp: number;
      ttl: number;
    };
  };
}

const DB_NAME = 'PromptManagerDB';
const DB_VERSION = 2; // Phase 2 version
const PROMPTS_STORE = 'prompts';
const CACHE_STORE = 'cache';
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * Database migrations
 */
const migrations: Migration[] = [
  {
    version: 2,
    name: 'add-version-support',
    up: async (db, transaction) => {
      logger.info('Running migration: add-version-support');

      // Get existing prompts store
      const store = transaction.objectStore(PROMPTS_STORE);

      // Add new indexes
      if (!store.indexNames.contains('by-category')) {
        store.createIndex('by-category', 'metadata.category', { unique: false });
      }
      if (!store.indexNames.contains('by-tag')) {
        store.createIndex('by-tag', 'metadata.tags', { multiEntry: true, unique: false });
      }
      if (!store.indexNames.contains('by-favorite')) {
        store.createIndex('by-favorite', 'metadata.isFavorite', { unique: false });
      }
      if (!store.indexNames.contains('by-updated')) {
        store.createIndex('by-updated', 'updatedAt', { unique: false });
      }

      // Create cache store
      if (!db.objectStoreNames.contains(CACHE_STORE)) {
        db.createObjectStore(CACHE_STORE);
      }

      logger.info('Migration add-version-support completed');
    },
  },
];

/**
 * Database singleton
 */
let dbInstance: IDBPDatabase<EnhancedPromptDB> | null = null;

/**
 * Get database instance with migration support
 */
async function getDatabase(): Promise<IDBPDatabase<EnhancedPromptDB>> {
  if (dbInstance) {
    return dbInstance;
  }

  try {
    dbInstance = await openDB<EnhancedPromptDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion, newVersion, transaction) {
        logger.info(`Upgrading database from version ${oldVersion} to ${newVersion}`);

        // Create initial stores if they don't exist
        if (!db.objectStoreNames.contains(PROMPTS_STORE)) {
          const store = db.createObjectStore(PROMPTS_STORE, { keyPath: 'promptId' });
          store.createIndex('by-platform', 'currentVersion', { unique: false });
          store.createIndex('by-timestamp', 'createdAt', { unique: false });
        }

        // Run migrations
        for (const migration of migrations) {
          if (migration.version > oldVersion && migration.version <= (newVersion || DB_VERSION)) {
            try {
              migration.up(db, transaction);
            } catch (error) {
              throw new MigrationError(
                `Migration ${migration.name} (v${migration.version}) failed`,
                error as Error
              );
            }
          }
        }
      },
      blocked() {
        logger.warn('Database upgrade blocked by other tabs');
      },
      blocking() {
        logger.warn('This connection is blocking a database upgrade');
      },
      terminated() {
        logger.error('Database connection terminated unexpectedly');
        dbInstance = null;
      },
    });

    logger.info('Enhanced database initialized successfully');
    return dbInstance;
  } catch (error) {
    logger.error('Failed to initialize enhanced database:', error);
    throw new StorageError('Failed to initialize database', error as Error);
  }
}

/**
 * Save or update versioned prompt
 */
export async function saveVersionedPrompt(
  prompt: VersionedPrompt
): Promise<void> {
  try {
    const db = await withRetry(() => getDatabase());
    if (!db) throw new StorageError('Database not available');

    await db.put(PROMPTS_STORE, prompt);
    logger.info(`Saved versioned prompt ${prompt.promptId} v${prompt.currentVersion}`);

    // Invalidate cache
    await invalidateCache(`prompt-${prompt.promptId}`);
  } catch (error) {
    logger.error('Failed to save versioned prompt:', error);
    throw new StorageError('Failed to save versioned prompt', error as Error);
  }
}

/**
 * Get versioned prompt by ID (with caching)
 */
export async function getVersionedPrompt(
  promptId: string
): Promise<VersionedPrompt | undefined> {
  try {
    const cacheKey = `prompt-${promptId}`;

    // Check cache first
    const cached = await getFromCache<VersionedPrompt>(cacheKey);
    if (cached) {
      logger.debug(`Cache hit for prompt ${promptId}`);
      return cached;
    }

    const db = await getDatabase();
    const prompt = await db.get(PROMPTS_STORE, promptId);

    // Cache result
    if (prompt) {
      await setInCache(cacheKey, prompt, CACHE_TTL);
    }

    return prompt;
  } catch (error) {
    logger.error('Failed to get versioned prompt:', error);
    throw new StorageError('Failed to get versioned prompt', error as Error);
  }
}

/**
 * Search prompts with advanced filtering
 */
export async function searchPrompts(query: SearchQuery): Promise<SearchResult> {
  try {
    const db = await getDatabase();
    const tx = db.transaction(PROMPTS_STORE, 'readonly');
    const store = tx.objectStore(PROMPTS_STORE);

    let prompts: VersionedPrompt[] = [];

    // Apply filters
    if (query.platforms && query.platforms.length > 0) {
      // Filter by platform
      for (const platform of query.platforms) {
        const results = await store.index('by-platform').getAll(platform);
        prompts.push(...results);
      }
    } else if (query.category) {
      // Filter by category
      const results = await store.index('by-category').getAll(query.category);
      prompts = results;
    } else if (query.tags && query.tags.length > 0) {
      // Filter by tags
      const allPrompts = await store.getAll();
      prompts = allPrompts.filter(p =>
        query.tags!.some(tag => p.metadata.tags.includes(tag))
      );
    } else {
      // Get all
      prompts = await store.getAll();
    }

    // Apply additional filters
    if (query.favoriteOnly) {
      prompts = prompts.filter(p => p.metadata.isFavorite);
    }

    if (query.excludeArchived) {
      prompts = prompts.filter(p => !p.metadata.isArchived);
    }

    if (query.dateRange) {
      const start = new Date(query.dateRange.start).getTime();
      const end = new Date(query.dateRange.end).getTime();
      prompts = prompts.filter(p => {
        const created = new Date(p.createdAt).getTime();
        return created >= start && created <= end;
      });
    }

    // Text search
    if (query.text) {
      const searchText = query.text.toLowerCase();
      prompts = prompts.filter(p => {
        const latest = getLatestVersion(p.versions);
        return (
          p.metadata.title.toLowerCase().includes(searchText) ||
          (latest && latest.content.toLowerCase().includes(searchText)) ||
          p.metadata.tags.some(tag => tag.toLowerCase().includes(searchText))
        );
      });
    }

    // Sort
    const sortBy = query.sortBy || 'timestamp';
    const sortOrder = query.sortOrder || 'desc';

    prompts.sort((a, b) => {
      let comparison = 0;

      switch (sortBy) {
        case 'timestamp':
          comparison = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
          break;
        case 'title':
          comparison = a.metadata.title.localeCompare(b.metadata.title);
          break;
        case 'category':
          comparison = a.metadata.category.localeCompare(b.metadata.category);
          break;
        default:
          comparison = 0;
      }

      return sortOrder === 'desc' ? -comparison : comparison;
    });

    // Pagination
    const total = prompts.length;
    const offset = query.offset || 0;
    const limit = query.limit || 50;

    const paginatedPrompts = prompts.slice(offset, offset + limit);
    const hasMore = offset + limit < total;

    return {
      prompts: paginatedPrompts,
      total,
      hasMore,
      query,
    };
  } catch (error) {
    logger.error('Failed to search prompts:', error);
    throw new StorageError('Failed to search prompts', error as Error);
  }
}

/**
 * Find similar prompts by content
 */
export async function findSimilarPrompts(
  content: string,
  threshold = 90,
  excludePromptId?: string
): Promise<SimilarityMatch[]> {
  try {
    const db = await getDatabase();
    const allPrompts = await db.getAll(PROMPTS_STORE);

    const matches: SimilarityMatch[] = [];

    for (const prompt of allPrompts) {
      if (excludePromptId && prompt.promptId === excludePromptId) {
        continue;
      }

      const latest = getLatestVersion(prompt.versions);
      if (!latest) continue;

      const similarity = calculateSimilarity(content, latest.content);

      if (similarity >= threshold) {
        matches.push({
          promptId: prompt.promptId,
          version: latest.version,
          similarity,
          matchedPrompt: prompt,
        });
      }
    }

    // Sort by similarity (highest first)
    matches.sort((a, b) => b.similarity - a.similarity);

    return matches;
  } catch (error) {
    logger.error('Failed to find similar prompts:', error);
    throw new StorageError('Failed to find similar prompts', error as Error);
  }
}

/**
 * Delete versioned prompt
 */
export async function deleteVersionedPrompt(promptId: string): Promise<void> {
  try {
    const db = await getDatabase();
    await db.delete(PROMPTS_STORE, promptId);
    await invalidateCache(`prompt-${promptId}`);
    logger.info(`Deleted prompt ${promptId}`);
  } catch (error) {
    logger.error('Failed to delete prompt:', error);
    throw new StorageError('Failed to delete prompt', error as Error);
  }
}

/**
 * Get enhanced storage statistics
 */
export async function getEnhancedStorageStats(): Promise<EnhancedStorageStats> {
  try {
    const db = await getDatabase();
    const allPrompts = await db.getAll(PROMPTS_STORE);

    const promptsByPlatform: Record<Platform, number> = {
      claude: 0,
      chatgpt: 0,
      gemini: 0,
      grok: 0,
    };

    const promptsByCategory: Record<string, number> = {};
    const tagCounts: Map<string, number> = new Map();

    let totalVersions = 0;
    let favoriteCount = 0;
    let archivedCount = 0;
    let oldestTimestamp: string | undefined;
    let newestTimestamp: string | undefined;

    for (const prompt of allPrompts) {
      // Count versions
      totalVersions += prompt.versions.length;

      // Count by platform (from latest version)
      const latest = getLatestVersion(prompt.versions);
      if (latest) {
        promptsByPlatform[latest.platform]++;
      }

      // Count by category
      const category = prompt.metadata.category;
      promptsByCategory[category] = (promptsByCategory[category] || 0) + 1;

      // Count tags
      for (const tag of prompt.metadata.tags) {
        tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
      }

      // Count favorites and archived
      if (prompt.metadata.isFavorite) favoriteCount++;
      if (prompt.metadata.isArchived) archivedCount++;

      // Track oldest/newest
      if (!oldestTimestamp || prompt.createdAt < oldestTimestamp) {
        oldestTimestamp = prompt.createdAt;
      }
      if (!newestTimestamp || prompt.updatedAt > newestTimestamp) {
        newestTimestamp = prompt.updatedAt;
      }
    }

    // Create tag cloud
    const tagCloud = Array.from(tagCounts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 20); // Top 20 tags

    // Calculate storage size (rough estimate)
    const storageSize = allPrompts.reduce(
      (total, prompt) => total + JSON.stringify(prompt).length,
      0
    );

    return {
      totalPrompts: allPrompts.length,
      totalVersions,
      promptsByPlatform,
      promptsByCategory: promptsByCategory as Record<string, number>,
      oldestPrompt: oldestTimestamp,
      newestPrompt: newestTimestamp,
      storageSize,
      averageVersionsPerPrompt: allPrompts.length > 0 ? totalVersions / allPrompts.length : 0,
      favoriteCount,
      archivedCount,
      tagCloud,
    };
  } catch (error) {
    logger.error('Failed to get enhanced storage stats:', error);
    throw new StorageError('Failed to get storage stats', error as Error);
  }
}

/**
 * Cache helpers
 */
async function getFromCache<T>(key: string): Promise<T | null> {
  try {
    const db = await getDatabase();
    const entry = await db.get(CACHE_STORE, key);

    if (!entry) return null;

    const now = Date.now();
    if (now - entry.timestamp > entry.ttl) {
      // Expired
      await db.delete(CACHE_STORE, key);
      return null;
    }

    return entry.data as T;
  } catch (error) {
    logger.warn('Cache read error:', error);
    return null;
  }
}

async function setInCache(key: string, data: unknown, ttl: number): Promise<void> {
  try {
    const db = await getDatabase();
    await db.put(CACHE_STORE, {
      data,
      timestamp: Date.now(),
      ttl,
    }, key);
  } catch (error) {
    logger.warn('Cache write error:', error);
  }
}

async function invalidateCache(key: string): Promise<void> {
  try {
    const db = await getDatabase();
    await db.delete(CACHE_STORE, key);
  } catch (error) {
    logger.warn('Cache invalidation error:', error);
  }
}

/**
 * Clear all prompts
 */
export async function clearAllVersionedPrompts(): Promise<void> {
  try {
    const db = await getDatabase();
    await db.clear(PROMPTS_STORE);
    await db.clear(CACHE_STORE);
    logger.info('Cleared all versioned prompts');
  } catch (error) {
    logger.error('Failed to clear prompts:', error);
    throw new StorageError('Failed to clear prompts', error as Error);
  }
}

logger.debug('Enhanced storage layer initialized');
