/**
 * Background service worker for Halleys Prompt Manager
 */

import type {
  ExtensionMessage,
  MessageResponse,
  CapturedPrompt,
  Platform,
} from '@/types';
import { logger } from '@/utils/logger';
import { savePrompt, getRecentPrompts, getStorageStats, deletePrompt, clearAllPrompts } from '@/storage/database';
import { detectPlatform, getPlatformConfig } from '@/platform/platform-detector';
import { withErrorBoundary } from '@/utils/error-boundary';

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

// Log when service worker starts
logger.info('Background service worker started');
