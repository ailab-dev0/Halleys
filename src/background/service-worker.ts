/**
 * Background service worker for Halleys Prompt Manager
 */

import type {
  ExtensionMessage,
  MessageResponse,
  CapturedPrompt,
  Platform,
} from '@/types';
import type { SearchQuery, ExportOptions } from '@/types/phase2';
import { logger } from '@/utils/logger';
import { savePrompt, getRecentPrompts, getStorageStats, deletePrompt, clearAllPrompts } from '@/storage/database';
import { searchPrompts, findSimilarPrompts } from '@/storage/enhanced-database';
import { detectPlatform, getPlatformConfig } from '@/platform/platform-detector';
import { withErrorBoundary } from '@/utils/error-boundary';
import { extractMetadata } from '@/metadata/extractor';
import { checkForDuplicates } from '@/utils/deduplication';
import { exportToJSON, importFromJSON } from '@/import-export/json-exporter';
import { exportToCSV } from '@/import-export/csv-exporter';
import { exportToMarkdown } from '@/import-export/markdown-exporter';

/**
 * Handle installation
 */
chrome.runtime.onInstalled.addListener((details) => {
  logger.info(`Extension installed: ${details.reason}`);

  if (details.reason === 'install') {
    // First-time installation
    logger.info('First-time installation');
  } else if (details.reason === 'update') {
    // Extension updated
    logger.info(`Updated to version ${chrome.runtime.getManifest().version}`);
  }
});

/**
 * Handle tab updates to set badge
 */
chrome.tabs.onUpdated.addListener(
  withErrorBoundary(
    async (tabId: number, changeInfo, tab) => {
      if (changeInfo.status === 'complete' && tab.url) {
        const platform = detectPlatform(tab.url);

        if (platform) {
          const config = getPlatformConfig(platform);
          await updateBadge(tabId, platform, config.badgeColor);
        } else {
          await clearBadge(tabId);
        }
      }
    },
    undefined,
    'onTabUpdated'
  )
);

/**
 * Handle tab activation to update badge
 */
chrome.tabs.onActivated.addListener(
  withErrorBoundary(
    async (activeInfo) => {
      const tab = await chrome.tabs.get(activeInfo.tabId);

      if (tab.url) {
        const platform = detectPlatform(tab.url);

        if (platform) {
          const config = getPlatformConfig(platform);
          await updateBadge(activeInfo.tabId, platform, config.badgeColor);
        } else {
          await clearBadge(activeInfo.tabId);
        }
      }
    },
    undefined,
    'onTabActivated'
  )
);

/**
 * Handle messages from content scripts and popup
 */
chrome.runtime.onMessage.addListener((message: ExtensionMessage, sender, sendResponse) => {
  void handleMessage(message, sender).then(sendResponse);
  return true; // Keep channel open for async response
});

/**
 * Main message handler
 */
async function handleMessage(
  message: ExtensionMessage,
  sender: chrome.runtime.MessageSender
): Promise<MessageResponse> {
  logger.debug(`Received message: ${message.type}`, message);

  try {
    switch (message.type) {
      case 'PROMPT_CAPTURED':
        return await handlePromptCaptured(message.prompt);

      case 'PLATFORM_DETECTED':
        return await handlePlatformDetected(message.platform, sender.tab?.id);

      case 'GET_RECENT_PROMPTS':
        return await handleGetRecentPrompts(message.limit);

      case 'GET_STORAGE_STATS':
        return await handleGetStorageStats();

      case 'DELETE_PROMPT':
        return await handleDeletePrompt(message.promptId);

      case 'CLEAR_ALL_PROMPTS':
        return await handleClearAllPrompts();

      // Phase 2: Enhanced search and filtering
      case 'SEARCH_PROMPTS':
        return await handleSearchPrompts(message.query);

      case 'FIND_SIMILAR':
        return await handleFindSimilar(message.content, message.threshold, message.excludeId);

      case 'CHECK_DUPLICATES':
        return await handleCheckDuplicates(message.content, message.threshold);

      // Phase 2: Metadata extraction
      case 'EXTRACT_METADATA':
        return await handleExtractMetadata(message.content, message.platform, message.url);

      // Phase 2: Import/Export
      case 'EXPORT_DATA':
        return await handleExportData(message.format, message.promptIds, message.options as ExportOptions | undefined);

      case 'IMPORT_DATA':
        return await handleImportData(message.data, message.format, message.options);

      default:
        return {
          success: false,
          error: `Unknown message type: ${(message as ExtensionMessage).type}`,
        };
    }
  } catch (error) {
    logger.error('Error handling message:', error);
    return {
      success: false,
      error: (error as Error).message,
    };
  }
}

/**
 * Handle prompt captured message
 */
async function handlePromptCaptured(prompt: CapturedPrompt): Promise<MessageResponse> {
  try {
    await savePrompt(prompt);
    logger.info(`Saved prompt from ${prompt.platform}: ${prompt.id}`);

    return {
      success: true,
      data: { promptId: prompt.id },
    };
  } catch (error) {
    logger.error('Failed to save prompt:', error);
    return {
      success: false,
      error: (error as Error).message,
    };
  }
}

/**
 * Handle platform detected message
 */
async function handlePlatformDetected(
  platform: Platform,
  tabId?: number
): Promise<MessageResponse> {
  try {
    if (tabId) {
      const config = getPlatformConfig(platform);
      await updateBadge(tabId, platform, config.badgeColor);
    }

    return {
      success: true,
      data: { platform },
    };
  } catch (error) {
    logger.error('Failed to handle platform detection:', error);
    return {
      success: false,
      error: (error as Error).message,
    };
  }
}

/**
 * Handle get recent prompts message
 */
async function handleGetRecentPrompts(limit = 5): Promise<MessageResponse> {
  try {
    const prompts = await getRecentPrompts(limit);

    return {
      success: true,
      data: { prompts },
    };
  } catch (error) {
    logger.error('Failed to get recent prompts:', error);
    return {
      success: false,
      error: (error as Error).message,
    };
  }
}

/**
 * Handle get storage stats message
 */
async function handleGetStorageStats(): Promise<MessageResponse> {
  try {
    const stats = await getStorageStats();

    return {
      success: true,
      data: { stats },
    };
  } catch (error) {
    logger.error('Failed to get storage stats:', error);
    return {
      success: false,
      error: (error as Error).message,
    };
  }
}

/**
 * Handle delete prompt message
 */
async function handleDeletePrompt(promptId: string): Promise<MessageResponse> {
  try {
    await deletePrompt(promptId);

    return {
      success: true,
      data: { promptId },
    };
  } catch (error) {
    logger.error('Failed to delete prompt:', error);
    return {
      success: false,
      error: (error as Error).message,
    };
  }
}

/**
 * Handle clear all prompts message
 */
async function handleClearAllPrompts(): Promise<MessageResponse> {
  try {
    await clearAllPrompts();

    return {
      success: true,
    };
  } catch (error) {
    logger.error('Failed to clear all prompts:', error);
    return {
      success: false,
      error: (error as Error).message,
    };
  }
}

/**
 * Update badge for a tab
 */
async function updateBadge(tabId: number, platform: Platform, color: string): Promise<void> {
  try {
    // Set badge text to first letter of platform
    await chrome.action.setBadgeText({
      tabId,
      text: platform.charAt(0).toUpperCase(),
    });

    // Set badge color
    await chrome.action.setBadgeBackgroundColor({
      tabId,
      color,
    });

    logger.debug(`Updated badge for tab ${tabId}: ${platform}`);
  } catch (error) {
    logger.error('Failed to update badge:', error);
  }
}

/**
 * Clear badge for a tab
 */
async function clearBadge(tabId: number): Promise<void> {
  try {
    await chrome.action.setBadgeText({
      tabId,
      text: '',
    });

    logger.debug(`Cleared badge for tab ${tabId}`);
  } catch (error) {
    logger.error('Failed to clear badge:', error);
  }
}

/**
 * Phase 2: Handle search prompts message
 */
async function handleSearchPrompts(query: SearchQuery): Promise<MessageResponse> {
  try {
    const result = await searchPrompts(query);

    return {
      success: true,
      data: { result },
    };
  } catch (error) {
    logger.error('Failed to search prompts:', error);
    return {
      success: false,
      error: (error as Error).message,
    };
  }
}

/**
 * Phase 2: Handle find similar prompts message
 */
async function handleFindSimilar(
  content: string,
  threshold = 90,
  excludeId?: string
): Promise<MessageResponse> {
  try {
    const matches = await findSimilarPrompts(content, threshold, excludeId);

    return {
      success: true,
      data: { matches },
    };
  } catch (error) {
    logger.error('Failed to find similar prompts:', error);
    return {
      success: false,
      error: (error as Error).message,
    };
  }
}

/**
 * Phase 2: Handle check duplicates message
 */
async function handleCheckDuplicates(
  content: string,
  threshold = 95
): Promise<MessageResponse> {
  try {
    const duplicates = await checkForDuplicates(content, threshold);

    return {
      success: true,
      data: { duplicates, hasDuplicates: duplicates.length > 0 },
    };
  } catch (error) {
    logger.error('Failed to check duplicates:', error);
    return {
      success: false,
      error: (error as Error).message,
    };
  }
}

/**
 * Phase 2: Handle extract metadata message
 */
async function handleExtractMetadata(
  content: string,
  platform: Platform,
  url?: string
): Promise<MessageResponse> {
  try {
    const metadata = extractMetadata(content, platform, url);

    return {
      success: true,
      data: { metadata },
    };
  } catch (error) {
    logger.error('Failed to extract metadata:', error);
    return {
      success: false,
      error: (error as Error).message,
    };
  }
}

/**
 * Phase 2: Handle export data message
 */
async function handleExportData(
  format: 'json' | 'csv' | 'markdown',
  promptIds?: string[],
  options?: ExportOptions
): Promise<MessageResponse> {
  try {
    // Get prompts to export (all or filtered by IDs)
    let prompts;
    if (promptIds && promptIds.length > 0) {
      // Get specific prompts by IDs
      const searchResult = await searchPrompts({ limit: 10000 });
      prompts = searchResult.prompts.filter(p => promptIds.includes(p.promptId));
    } else {
      // Get all prompts
      const searchResult = await searchPrompts({ limit: 10000 });
      prompts = searchResult.prompts;
    }

    let blob: Blob;
    let filename: string;
    const timestamp = new Date().toISOString().split('T')[0];

    const exportOptions: ExportOptions = {
      format: options?.format || format,
      includeVersions: options?.includeVersions ?? true,
      includeMetadata: options?.includeMetadata ?? true,
    };

    switch (format) {
      case 'json':
        blob = await exportToJSON(prompts, exportOptions);
        filename = `halleys-prompts-${timestamp}.json`;
        break;

      case 'csv':
        blob = exportToCSV(prompts);
        filename = `halleys-prompts-${timestamp}.csv`;
        break;

      case 'markdown':
        blob = exportToMarkdown(prompts, options?.includeVersions || false);
        filename = `halleys-prompts-${timestamp}.md`;
        break;

      default:
        throw new Error(`Unsupported export format: ${format}`);
    }

    // Convert blob to base64 for message passing
    const reader = new FileReader();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

    return {
      success: true,
      data: {
        dataUrl,
        filename,
        count: prompts.length,
      },
    };
  } catch (error) {
    logger.error('Failed to export data:', error);
    return {
      success: false,
      error: (error as Error).message,
    };
  }
}

/**
 * Phase 2: Handle import data message
 */
async function handleImportData(
  data: string,
  format: 'json',
  options?: { skipDuplicates?: boolean; mergeVersions?: boolean }
): Promise<MessageResponse> {
  try {
    if (format !== 'json') {
      throw new Error('Only JSON import is currently supported');
    }

    const result = await importFromJSON(data, options || {});

    return {
      success: true,
      data: { result },
    };
  } catch (error) {
    logger.error('Failed to import data:', error);
    return {
      success: false,
      error: (error as Error).message,
    };
  }
}

// Log when service worker starts
logger.info('Background service worker started');
