/**
 * Markdown export functionality
 * Exports human-readable format grouped by category
 */

import type { VersionedPrompt, PromptCategory } from '@/types/phase2';
import { logger } from '@/utils/logger';
import { getLatestVersion, getVersionsSorted } from '@/version-control/version-manager';

/**
 * Export prompts to Markdown format
 */
export function exportToMarkdown(prompts: VersionedPrompt[], includeVersions = false): Blob {
  try {
    const lines: string[] = [];

    // Header
    lines.push('# Halleys Prompt Export');
    lines.push('');
    lines.push(`**Exported**: ${new Date().toISOString()}`);
    lines.push(`**Total Prompts**: ${prompts.length}`);
    lines.push('');
    lines.push('---');
    lines.push('');

    // Group by category
    const byCategory = groupByCategory(prompts);

    for (const [category, categoryPrompts] of Object.entries(byCategory)) {
      if (categoryPrompts.length === 0) continue;

      // Category header
      lines.push(`## ${capitalizeFirst(category)} Prompts (${categoryPrompts.length})`);
      lines.push('');

      // Sort by updated date
      const sorted = [...categoryPrompts].sort((a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );

      for (const prompt of sorted) {
        const latest = getLatestVersion(prompt.versions);
        if (!latest) continue;

        // Prompt header
        lines.push(`### ${prompt.metadata.title}`);
        lines.push('');

        // Metadata
        lines.push(`**Platform**: ${latest.platform} | **Version**: ${prompt.currentVersion}`);
        lines.push(`**Created**: ${formatDate(prompt.createdAt)} | **Updated**: ${formatDate(prompt.updatedAt)}`);

        if (prompt.metadata.tags.length > 0) {
          lines.push(`**Tags**: ${prompt.metadata.tags.map(t => `\`${t}\``).join(', ')}`);
        }

        if (prompt.metadata.isFavorite) {
          lines.push('**⭐ Favorite**');
        }

        lines.push('');

        // Content
        lines.push('```');
        lines.push(latest.content);
        lines.push('```');
        lines.push('');

        // Version history if requested
        if (includeVersions && prompt.versions.length > 1) {
          lines.push('**Version History**:');
          lines.push('');

          const versions = getVersionsSorted(prompt, 'desc');
          for (const version of versions) {
            lines.push(`- **${version.version}** (${formatDate(version.timestamp)}) - ${version.changeType} change`);
          }
          lines.push('');
        }

        if (prompt.metadata.description) {
          lines.push(`> ${prompt.metadata.description}`);
          lines.push('');
        }

        lines.push('---');
        lines.push('');
      }
    }

    // Footer
    lines.push('');
    lines.push('---');
    lines.push('');
    lines.push('*Exported by Halleys Prompt Manager*');

    const markdown = lines.join('\n');
    const blob = new Blob([markdown], { type: 'text/markdown' });

    logger.info(`Exported ${prompts.length} prompts to Markdown`);
    return blob;
  } catch (error) {
    logger.error('Error exporting to Markdown:', error);
    throw error;
  }
}

/**
 * Group prompts by category
 */
function groupByCategory(prompts: VersionedPrompt[]): Record<PromptCategory, VersionedPrompt[]> {
  const groups: Record<string, VersionedPrompt[]> = {
    coding: [],
    writing: [],
    analysis: [],
    conversation: [],
    creative: [],
    technical: [],
    academic: [],
    business: [],
    other: [],
  };

  for (const prompt of prompts) {
    const category = prompt.metadata.category;
    if (!groups[category]) {
      groups[category] = [];
    }
    groups[category]!.push(prompt);
  }

  return groups as Record<PromptCategory, VersionedPrompt[]>;
}

/**
 * Format date for display
 */
function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Capitalize first letter
 */
function capitalizeFirst(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Download Markdown export as file
 */
export function downloadMarkdown(blob: Blob, filename = 'halleys-prompts.md'): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

logger.debug('Markdown exporter initialized');
