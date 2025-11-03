/**
 * Chrome storage API wrapper (fallback/sync storage)
 */

import { logger } from '@/utils/logger';

export interface StorageData {
  [key: string]: unknown;
}

/**
 * Get data from Chrome storage
 */
export async function getFromStorage<T>(key: string): Promise<T | null> {
  try {
    const result = await chrome.storage.local.get(key);
    return (result[key] as T) || null;
  } catch (error) {
    logger.error(`Failed to get ${key} from storage:`, error);
    return null;
  }
}

/**
 * Set data in Chrome storage
 */
export async function setInStorage(key: string, value: unknown): Promise<void> {
  try {
    await chrome.storage.local.set({ [key]: value });
    logger.debug(`Saved ${key} to storage`);
  } catch (error) {
    logger.error(`Failed to set ${key} in storage:`, error);
    throw error;
  }
}

/**
 * Remove data from Chrome storage
 */
export async function removeFromStorage(key: string): Promise<void> {
  try {
    await chrome.storage.local.remove(key);
    logger.debug(`Removed ${key} from storage`);
  } catch (error) {
    logger.error(`Failed to remove ${key} from storage:`, error);
    throw error;
  }
}

/**
 * Clear all Chrome storage
 */
export async function clearStorage(): Promise<void> {
  try {
    await chrome.storage.local.clear();
    logger.info('Cleared all storage');
  } catch (error) {
    logger.error('Failed to clear storage:', error);
    throw error;
  }
}

/**
 * Get storage usage information
 */
export async function getStorageUsage(): Promise<{ bytesInUse: number; quota: number }> {
  try {
    const bytesInUse = await chrome.storage.local.getBytesInUse();
    // Chrome local storage quota is typically 10MB
    const quota = 10 * 1024 * 1024;

    return { bytesInUse, quota };
  } catch (error) {
    logger.error('Failed to get storage usage:', error);
    return { bytesInUse: 0, quota: 0 };
  }
}
