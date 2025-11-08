/**
 * Popup script for Halleys Prompt Manager - Phase 2
 */

import type { MessageResponse } from '@/types';
import type { VersionedPrompt, SearchQuery } from '@/types/phase2';
import { logger } from '@/utils/logger';

/**
 * DOM element references
 */
const elements = {
  // Lists and states
  promptList: document.getElementById('promptList') as HTMLDivElement,
  emptyState: document.getElementById('emptyState') as HTMLDivElement,
  promptCount: document.getElementById('promptCount') as HTMLSpanElement,

  // Stats
  totalPrompts: document.getElementById('totalPrompts') as HTMLSpanElement,
  claudeCount: document.getElementById('claudeCount') as HTMLSpanElement,
  chatgptCount: document.getElementById('chatgptCount') as HTMLSpanElement,
  geminiCount: document.getElementById('geminiCount') as HTMLSpanElement,
  grokCount: document.getElementById('grokCount') as HTMLSpanElement,

  // Search and filters
  searchInput: document.getElementById('searchInput') as HTMLInputElement,
  filterBtn: document.getElementById('filterBtn') as HTMLButtonElement,
  filtersPanel: document.getElementById('filtersPanel') as HTMLDivElement,
  platformFilter: document.getElementById('platformFilter') as HTMLSelectElement,
  categoryFilter: document.getElementById('categoryFilter') as HTMLSelectElement,
  favoritesOnlyFilter: document.getElementById('favoritesOnlyFilter') as HTMLInputElement,
  applyFiltersBtn: document.getElementById('applyFiltersBtn') as HTMLButtonElement,
  clearFiltersBtn: document.getElementById('clearFiltersBtn') as HTMLButtonElement,

  // Actions
  exportBtn: document.getElementById('exportBtn') as HTMLButtonElement,
  importBtn: document.getElementById('importBtn') as HTMLButtonElement,
  clearBtn: document.getElementById('clearBtn') as HTMLButtonElement,

  // Export modal
  exportModal: document.getElementById('exportModal') as HTMLDivElement,
  exportModalClose: document.getElementById('exportModalClose') as HTMLButtonElement,
  exportFormat: document.getElementById('exportFormat') as HTMLSelectElement,
  exportIncludeVersions: document.getElementById('exportIncludeVersions') as HTMLInputElement,
  exportCancelBtn: document.getElementById('exportCancelBtn') as HTMLButtonElement,
  exportConfirmBtn: document.getElementById('exportConfirmBtn') as HTMLButtonElement,

  // Import modal
  importModal: document.getElementById('importModal') as HTMLDivElement,
  importModalClose: document.getElementById('importModalClose') as HTMLButtonElement,
  importFile: document.getElementById('importFile') as HTMLInputElement,
  importSkipDuplicates: document.getElementById('importSkipDuplicates') as HTMLInputElement,
  importMergeVersions: document.getElementById('importMergeVersions') as HTMLInputElement,
  importCancelBtn: document.getElementById('importCancelBtn') as HTMLButtonElement,
  importConfirmBtn: document.getElementById('importConfirmBtn') as HTMLButtonElement,
};

/**
 * Current search query
 */
let currentQuery: SearchQuery = {
  limit: 50,
  offset: 0,
};

/**
 * Search debounce timer
 */
let searchDebounceTimer: number | undefined;

/**
 * Initialize popup
 */
async function initialize(): Promise<void> {
  logger.info('Initializing Phase 2 popup');

  // Load initial data
  await loadPrompts();

  // Setup event listeners
  setupEventListeners();

  logger.info('Phase 2 popup initialized');
}

/**
 * Setup event listeners
 */
function setupEventListeners(): void {
  // Search
  elements.searchInput.addEventListener('input', handleSearch);

  // Filters
  elements.filterBtn.addEventListener('click', toggleFiltersPanel);
  elements.applyFiltersBtn.addEventListener('click', handleApplyFilters);
  elements.clearFiltersBtn.addEventListener('click', handleClearFilters);

  // Actions
  elements.exportBtn.addEventListener('click', () => showModal('export'));
  elements.importBtn.addEventListener('click', () => showModal('import'));
  elements.clearBtn.addEventListener('click', handleClearAll);

  // Export modal
  elements.exportModalClose.addEventListener('click', () => hideModal('export'));
  elements.exportCancelBtn.addEventListener('click', () => hideModal('export'));
  elements.exportConfirmBtn.addEventListener('click', handleExport);

  // Import modal
  elements.importModalClose.addEventListener('click', () => hideModal('import'));
  elements.importCancelBtn.addEventListener('click', () => hideModal('import'));
  elements.importConfirmBtn.addEventListener('click', handleImport);
}

/**
 * Handle search input with debouncing
 */
function handleSearch(): void {
  if (searchDebounceTimer) {
    clearTimeout(searchDebounceTimer);
  }

  searchDebounceTimer = window.setTimeout(() => {
    const searchText = elements.searchInput.value.trim();
    if (searchText) {
      currentQuery.text = searchText;
    } else {
      delete currentQuery.text;
    }
    currentQuery.offset = 0; // Reset to first page
    void loadPrompts();
  }, 300);
}

/**
 * Toggle filters panel
 */
function toggleFiltersPanel(): void {
  const isVisible = elements.filtersPanel.style.display !== 'none';
  elements.filtersPanel.style.display = isVisible ? 'none' : 'block';
}

/**
 * Handle apply filters
 */
function handleApplyFilters(): void {
  const platform = elements.platformFilter.value;
  if (platform) {
    currentQuery.platforms = [platform as 'claude' | 'chatgpt' | 'gemini' | 'grok'];
  } else {
    delete currentQuery.platforms;
  }

  const category = elements.categoryFilter.value;
  if (category) {
    currentQuery.category = category as any;
  } else {
    delete currentQuery.category;
  }

  if (elements.favoritesOnlyFilter.checked) {
    currentQuery.favoriteOnly = true;
  } else {
    delete currentQuery.favoriteOnly;
  }

  currentQuery.offset = 0; // Reset to first page

  void loadPrompts();
  toggleFiltersPanel();
}

/**
 * Handle clear filters
 */
function handleClearFilters(): void {
  elements.platformFilter.value = '';
  elements.categoryFilter.value = '';
  elements.favoritesOnlyFilter.checked = false;

  currentQuery = {
    limit: 50,
    offset: 0,
  };

  void loadPrompts();
  toggleFiltersPanel();
}

/**
 * Load prompts using Phase 2 search
 */
async function loadPrompts(): Promise<void> {
  try {
    const response = (await chrome.runtime.sendMessage({
      type: 'SEARCH_PROMPTS',
      query: currentQuery,
      timestamp: new Date().toISOString(),
    })) as MessageResponse<{ result: { prompts: VersionedPrompt[]; total: number } }>;

    if (response.success && response.data) {
      renderPrompts(response.data.result.prompts);
      updatePromptCount(response.data.result.total);
      await updateStats(response.data.result.prompts);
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
 * Update prompt count display
 */
function updatePromptCount(total: number): void {
  elements.promptCount.textContent = `${total} found`;
}

/**
 * Update stats from loaded prompts
 */
async function updateStats(prompts: VersionedPrompt[]): Promise<void> {
  const stats = {
    total: prompts.length,
    claude: prompts.filter(p => p.versions.some(v => v.platform === 'claude')).length,
    chatgpt: prompts.filter(p => p.versions.some(v => v.platform === 'chatgpt')).length,
    gemini: prompts.filter(p => p.versions.some(v => v.platform === 'gemini')).length,
    grok: prompts.filter(p => p.versions.some(v => v.platform === 'grok')).length,
  };

  elements.totalPrompts.textContent = `${stats.total} prompt${stats.total !== 1 ? 's' : ''}`;
  elements.claudeCount.textContent = stats.claude.toString();
  elements.chatgptCount.textContent = stats.chatgpt.toString();
  elements.geminiCount.textContent = stats.gemini.toString();
  elements.grokCount.textContent = stats.grok.toString();
}

/**
 * Render prompts in the list
 */
function renderPrompts(prompts: VersionedPrompt[]): void {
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
function createPromptElement(prompt: VersionedPrompt): string {
  const latestVersion = prompt.versions[prompt.versions.length - 1];
  const timeAgo = getTimeAgo(prompt.updatedAt);
  const contentPreview = latestVersion?.content.substring(0, 150) || '';
  const category = prompt.metadata.category;
  const versionCount = prompt.versions.length;

  return `
    <div class="prompt-item" data-id="${prompt.promptId}">
      <div class="prompt-header">
        <span class="prompt-platform" data-platform="${latestVersion?.platform || 'unknown'}">
          ${getPlatformIcon(latestVersion?.platform || 'unknown')} ${getPlatformName(latestVersion?.platform || 'unknown')}
        </span>
        <span class="prompt-time">${timeAgo}</span>
      </div>
      <div class="prompt-title">${escapeHtml(prompt.metadata.title)}</div>
      <div class="prompt-content">${escapeHtml(contentPreview)}</div>
      <div class="prompt-meta">
        <span class="meta-item">📂 ${category}</span>
        <span class="meta-item">🔄 v${prompt.currentVersion} (${versionCount} version${versionCount !== 1 ? 's' : ''})</span>
        ${prompt.metadata.isFavorite ? '<span class="meta-item">⭐ Favorite</span>' : ''}
      </div>
    </div>
  `;
}

/**
 * Handle export
 */
async function handleExport(): Promise<void> {
  try {
    const format = elements.exportFormat.value as 'json' | 'csv' | 'markdown';
    const includeVersions = elements.exportIncludeVersions.checked;

    const response = (await chrome.runtime.sendMessage({
      type: 'EXPORT_DATA',
      format,
      options: {
        format,
        includeVersions,
        includeMetadata: true,
      },
      timestamp: new Date().toISOString(),
    })) as MessageResponse<{ dataUrl: string; filename: string; count: number }>;

    if (response.success && response.data) {
      // Download file
      const link = document.createElement('a');
      link.href = response.data.dataUrl;
      link.download = response.data.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      logger.info(`Exported ${response.data.count} prompts as ${format}`);
      hideModal('export');
    } else {
      logger.error('Failed to export:', response.error);
      alert('Failed to export prompts. Please try again.');
    }
  } catch (error) {
    logger.error('Failed to export:', error);
    alert('Failed to export prompts. Please try again.');
  }
}

/**
 * Handle import
 */
async function handleImport(): Promise<void> {
  try {
    const file = elements.importFile.files?.[0];
    if (!file) {
      alert('Please select a file to import');
      return;
    }

    const fileContent = await file.text();
    const skipDuplicates = elements.importSkipDuplicates.checked;
    const mergeVersions = elements.importMergeVersions.checked;

    const response = (await chrome.runtime.sendMessage({
      type: 'IMPORT_DATA',
      data: fileContent,
      format: 'json',
      options: {
        skipDuplicates,
        mergeVersions,
      },
      timestamp: new Date().toISOString(),
    })) as MessageResponse<{ result: { success: boolean; imported: number; skipped: number } }>;

    if (response.success && response.data) {
      const { imported, skipped } = response.data.result;
      logger.info(`Imported ${imported} prompts, skipped ${skipped}`);
      alert(`Successfully imported ${imported} prompts${skipped > 0 ? `, skipped ${skipped} duplicates` : ''}`);

      hideModal('import');
      await loadPrompts(); // Reload prompts
    } else {
      logger.error('Failed to import:', response.error);
      alert('Failed to import prompts. Please try again.');
    }
  } catch (error) {
    logger.error('Failed to import:', error);
    alert('Failed to import prompts. Please check the file format.');
  }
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
      await loadPrompts(); // Reload data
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
 * Show modal
 */
function showModal(type: 'export' | 'import'): void {
  if (type === 'export') {
    elements.exportModal.style.display = 'flex';
  } else {
    elements.importModal.style.display = 'flex';
  }
}

/**
 * Hide modal
 */
function hideModal(type: 'export' | 'import'): void {
  if (type === 'export') {
    elements.exportModal.style.display = 'none';
  } else {
    elements.importModal.style.display = 'none';
    elements.importFile.value = ''; // Reset file input
  }
}

/**
 * Show empty state
 */
function showEmptyState(): void {
  elements.promptList.style.display = 'none';
  elements.emptyState.classList.add('visible');
  updatePromptCount(0);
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
