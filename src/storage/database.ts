/**
 * IndexedDB storage layer with idb wrapper
 */

import { openDB, IDBPDatabase, DBSchema } from 'idb';
import type { CapturedPrompt, Platform, StorageStats } from '@/types';
import { StorageError } from '@/types';
import { logger } from '@/utils/logger';
import { withRetry } from '@/utils/error-boundary';

/**
 * Database schema definition
 */
interface PromptManagerDB extends DBSchema {
  prompts: {
    key: string;
    value: CapturedPrompt;
    indexes: {
      'by-platform': Platform;
      'by-timestamp': string;
      'by-url': string;
    };
  };
}

const DB_NAME = 'PromptManagerDB';
const DB_VERSION = 1;
const STORE_NAME = 'prompts';

/**
 * Database singleton instance
 */
let dbInstance: IDBPDatabase<PromptManagerDB> | null = null;

/**
 * Initialize and return database instance
 */
async function getDatabase(): Promise<IDBPDatabase<PromptManagerDB>> {
  if (dbInstance) {
    return dbInstance;
  }

  try {
    dbInstance = await openDB<PromptManagerDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion, newVersion, _transaction) {
        logger.info(`Upgrading database from version ${oldVersion} to ${newVersion}`);

        // Create object store if it doesn't exist
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, {
            keyPath: 'id',
          });

          // Create indexes
          store.createIndex('by-platform', 'platform', { unique: false });
          store.createIndex('by-timestamp', 'timestamp', { unique: false });
          store.createIndex('by-url', 'url', { unique: false });

          logger.info('Created prompts object store with indexes');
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

    logger.info('Database initialized successfully');
    return dbInstance;
  } catch (error) {
    logger.error('Failed to initialize database:', error);
    throw new StorageError('Failed to initialize database', error as Error);
  }
}

/**
 * Save a prompt to the database
 */
export async function savePrompt(prompt: CapturedPrompt): Promise<void> {
  try {
    const db = await withRetry(() => getDatabase());
    if (!db) {
      throw new StorageError('Database not available');
    }

    await db.add(STORE_NAME, prompt);
    logger.info(`Saved prompt ${prompt.id} for platform ${prompt.platform}`);
  } catch (error) {
    logger.error('Failed to save prompt:', error);
    throw new StorageError('Failed to save prompt', error as Error);
  }
}

/**
 * Get a prompt by ID
 */
export async function getPrompt(id: string): Promise<CapturedPrompt | undefined> {
  try {
    const db = await getDatabase();
    return await db.get(STORE_NAME, id);
  } catch (error) {
    logger.error('Failed to get prompt:', error);
    throw new StorageError('Failed to get prompt', error as Error);
  }
}

/**
 * Get recent prompts with optional platform filter
 */
export async function getRecentPrompts(
  limit = 5,
  platform?: Platform
): Promise<CapturedPrompt[]> {
  try {
    const db = await getDatabase();
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);

    let prompts: CapturedPrompt[];

    if (platform) {
      const index = store.index('by-platform');
      prompts = await index.getAll(platform);
    } else {
      prompts = await store.getAll();
    }

    // Sort by timestamp (newest first) and limit
    return prompts
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  } catch (error) {
    logger.error('Failed to get recent prompts:', error);
    throw new StorageError('Failed to get recent prompts', error as Error);
  }
}

/**
 * Get all prompts for a specific platform
 */
export async function getPromptsByPlatform(platform: Platform): Promise<CapturedPrompt[]> {
  try {
    const db = await getDatabase();
    const index = db.transaction(STORE_NAME).store.index('by-platform');
    return await index.getAll(platform);
  } catch (error) {
    logger.error('Failed to get prompts by platform:', error);
    throw new StorageError('Failed to get prompts by platform', error as Error);
  }
}

/**
 * Delete a prompt by ID
 */
export async function deletePrompt(id: string): Promise<void> {
  try {
    const db = await getDatabase();
    await db.delete(STORE_NAME, id);
    logger.info(`Deleted prompt ${id}`);
  } catch (error) {
    logger.error('Failed to delete prompt:', error);
    throw new StorageError('Failed to delete prompt', error as Error);
  }
}

/**
 * Clear all prompts
 */
export async function clearAllPrompts(): Promise<void> {
  try {
    const db = await getDatabase();
    await db.clear(STORE_NAME);
    logger.info('Cleared all prompts');
  } catch (error) {
    logger.error('Failed to clear prompts:', error);
    throw new StorageError('Failed to clear prompts', error as Error);
  }
}

/**
 * Get storage statistics
 */
export async function getStorageStats(): Promise<StorageStats> {
  try {
    const db = await getDatabase();
    const allPrompts = await db.getAll(STORE_NAME);

    const promptsByPlatform: Record<Platform, number> = {
      claude: 0,
      chatgpt: 0,
      gemini: 0,
      grok: 0,
    };

    let oldestTimestamp: string | undefined;
    let newestTimestamp: string | undefined;

    for (const prompt of allPrompts) {
      promptsByPlatform[prompt.platform]++;

      if (!oldestTimestamp || prompt.timestamp < oldestTimestamp) {
        oldestTimestamp = prompt.timestamp;
      }
      if (!newestTimestamp || prompt.timestamp > newestTimestamp) {
        newestTimestamp = prompt.timestamp;
      }
    }

    // Estimate storage size (rough calculation)
    const storageSize = allPrompts.reduce(
      (total, prompt) => total + JSON.stringify(prompt).length,
      0
    );

    return {
      totalPrompts: allPrompts.length,
      promptsByPlatform,
      oldestPrompt: oldestTimestamp,
      newestPrompt: newestTimestamp,
      storageSize,
    };
  } catch (error) {
    logger.error('Failed to get storage stats:', error);
    throw new StorageError('Failed to get storage stats', error as Error);
  }
}

/**
 * Export all prompts as JSON
 */
export async function exportPrompts(): Promise<string> {
  try {
    const db = await getDatabase();
    const allPrompts = await db.getAll(STORE_NAME);
    return JSON.stringify(allPrompts, null, 2);
  } catch (error) {
    logger.error('Failed to export prompts:', error);
    throw new StorageError('Failed to export prompts', error as Error);
  }
}

/**
 * Import prompts from JSON
 */
export async function importPrompts(jsonData: string): Promise<number> {
  try {
    const prompts = JSON.parse(jsonData) as CapturedPrompt[];

    if (!Array.isArray(prompts)) {
      throw new Error('Invalid import data: expected array');
    }

    const db = await getDatabase();
    const tx = db.transaction(STORE_NAME, 'readwrite');

    let importedCount = 0;
    for (const prompt of prompts) {
      try {
        await tx.store.add(prompt);
        importedCount++;
      } catch (error) {
        logger.warn(`Failed to import prompt ${prompt.id}:`, error);
      }
    }

    await tx.done;
    logger.info(`Imported ${importedCount} prompts`);

    return importedCount;
  } catch (error) {
    logger.error('Failed to import prompts:', error);
    throw new StorageError('Failed to import prompts', error as Error);
  }
}
