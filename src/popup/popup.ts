/**
 * Popup script for Halleys Prompt Manager
 */

import type { CapturedPrompt, StorageStats, MessageResponse } from '@/types';
import { logger } from '@/utils/logger';

/**
 * DOM element references
 */
const elements = {
  promptList: document.getElementById('promptList') as HTMLDivElement,
  emptyState: document.getElementById('emptyState') as HTMLDivElement,
  totalPrompts: document.getElementById('totalPrompts') as HTMLSpanElement,
  claudeCount: document.getElementById('claudeCount') as HTMLSpanElement,
  chatgptCount: document.getElementById('chatgptCount') as HTMLSpanElement,
  geminiCount: document.getElementById('geminiCount') as HTMLSpanElement,
  grokCount: document.getElementById('grokCount') as HTMLSpanElement,
  clearBtn: document.getElementById('clearBtn') as HTMLButtonElement,
};

/**
 * Initialize popup
 */
async function initialize(): Promise<void> {
  logger.info('Initializing popup');

  // Load initial data
  await Promise.all([loadRecentPrompts(), loadStorageStats()]);

  // Setup event listeners
  setupEventListeners();

  logger.info('Popup initialized');
}

/**
 * Setup event listeners
 */
function setupEventListeners(): void {
  elements.clearBtn.addEventListener('click', handleClearAll);
}

/**
 * Load recent prompts
 */
async function loadRecentPrompts(): Promise<void> {
  try {
    const response = (await chrome.runtime.sendMessage({
      type: 'GET_RECENT_PROMPTS',
      limit: 5,
      timestamp: new Date().toISOString(),
    })) as MessageResponse<{ prompts: CapturedPrompt[] }>;

    if (response.success && response.data) {
      renderPrompts(response.data.prompts);
    } else {
      logger.error('Failed to load prompts:', response.error);
      showEmptyState();
    }
  } catch (error) {
    logger.error('Failed to load prompts:', error);
    showEmptyState();
  }
}

/**
 * Load storage statistics
 */
async function loadStorageStats(): Promise<void> {
  try {
    const response = (await chrome.runtime.sendMessage({
      type: 'GET_STORAGE_STATS',
      timestamp: new Date().toISOString(),
    })) as MessageResponse<{ stats: StorageStats }>;

    if (response.success && response.data) {
      renderStats(response.data.stats);
    } else {
      logger.error('Failed to load stats:', response.error);
    }
  } catch (error) {
    logger.error('Failed to load stats:', error);
  }
}

/**
 * Render prompts in the list
 */
function renderPrompts(prompts: CapturedPrompt[]): void {
  if (prompts.length === 0) {
    showEmptyState();
    return;
  }

  hideEmptyState();

  elements.promptList.innerHTML = prompts
    .map((prompt) => createPromptElement(prompt))
    .join('');
}

/**
 * Create HTML for a single prompt
 */
function createPromptElement(prompt: CapturedPrompt): string {
  const timeAgo = getTimeAgo(prompt.timestamp);
  const contentPreview = prompt.content.substring(0, 150);

  return `
    <div class="prompt-item" data-id="${prompt.id}">
      <div class="prompt-header">
        <span class="prompt-platform" data-platform="${prompt.platform}">
          ${getPlatformIcon(prompt.platform)} ${getPlatformName(prompt.platform)}
        </span>
        <span class="prompt-time">${timeAgo}</span>
      </div>
      <div class="prompt-content">${escapeHtml(contentPreview)}</div>
      <div class="prompt-meta">
        <span class="meta-item">📝 ${prompt.captureMethod}</span>
        <span class="meta-item">🔗 ${getHostname(prompt.url)}</span>
      </div>
    </div>
  `;
}

/**
 * Render storage statistics
 */
function renderStats(stats: StorageStats): void {
  elements.totalPrompts.textContent = `${stats.totalPrompts} prompt${stats.totalPrompts !== 1 ? 's' : ''}`;
  elements.claudeCount.textContent = stats.promptsByPlatform.claude.toString();
  elements.chatgptCount.textContent = stats.promptsByPlatform.chatgpt.toString();
  elements.geminiCount.textContent = stats.promptsByPlatform.gemini.toString();
  elements.grokCount.textContent = stats.promptsByPlatform.grok.toString();
}

/**
 * Handle clear all button click
 */
async function handleClearAll(): Promise<void> {
  if (!confirm('Are you sure you want to clear all prompts? This cannot be undone.')) {
    return;
  }

  try {
    const response = (await chrome.runtime.sendMessage({
      type: 'CLEAR_ALL_PROMPTS',
      timestamp: new Date().toISOString(),
    })) as MessageResponse;

    if (response.success) {
      logger.info('All prompts cleared');
      await initialize(); // Reload data
    } else {
      logger.error('Failed to clear prompts:', response.error);
      alert('Failed to clear prompts. Please try again.');
    }
  } catch (error) {
    logger.error('Failed to clear prompts:', error);
    alert('Failed to clear prompts. Please try again.');
  }
}

/**
 * Show empty state
 */
function showEmptyState(): void {
  elements.promptList.style.display = 'none';
  elements.emptyState.classList.add('visible');
}

/**
 * Hide empty state
 */
function hideEmptyState(): void {
  elements.promptList.style.display = 'flex';
  elements.emptyState.classList.remove('visible');
}

/**
 * Get platform icon
 */
function getPlatformIcon(platform: string): string {
  const icons: Record<string, string> = {
    claude: '🤖',
    chatgpt: '💬',
    gemini: '✨',
    grok: '🚀',
  };
  return icons[platform] || '📝';
}

/**
 * Get platform display name
 */
function getPlatformName(platform: string): string {
  const names: Record<string, string> = {
    claude: 'Claude',
    chatgpt: 'ChatGPT',
    gemini: 'Gemini',
    grok: 'Grok',
  };
  return names[platform] || platform;
}

/**
 * Get time ago string
 */
function getTimeAgo(timestamp: string): string {
  const now = new Date();
  const then = new Date(timestamp);
  const diffMs = now.getTime() - then.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
}

/**
 * Get hostname from URL
 */
function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace('www.', '');
  } catch {
    return 'Unknown';
  }
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => void initialize());
} else {
  void initialize();
}
