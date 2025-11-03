/**
 * CSV export functionality
 * Exports flattened view of latest versions only
 */

import type { VersionedPrompt } from '@/types/phase2';
import { logger } from '@/utils/logger';
import { getLatestVersion } from '@/version-control/version-manager';

/**
 * CSV column headers
 */
const CSV_HEADERS = [
  'id',
  'title',
  'content',
  'platform',
  'version',
  'category',
  'tags',
  'favorite',
  'archived',
  'created',
  'updated',
  'total_versions',
];

/**
 * Export prompts to CSV format (latest versions only)
 */
export function exportToCSV(prompts: VersionedPrompt[]): Blob {
  try {
    const rows: string[] = [];

    // Add header
    rows.push(CSV_HEADERS.join(','));

    // Add data rows
    for (const prompt of prompts) {
      const latest = getLatestVersion(prompt.versions);
      if (!latest) continue;

      const row = [
        escapeCSV(prompt.promptId),
        escapeCSV(prompt.metadata.title),
        escapeCSV(latest.content),
        escapeCSV(latest.platform),
        escapeCSV(prompt.currentVersion),
        escapeCSV(prompt.metadata.category),
        escapeCSV(prompt.metadata.tags.join('; ')),
        prompt.metadata.isFavorite ? 'true' : 'false',
        prompt.metadata.isArchived ? 'true' : 'false',
        escapeCSV(prompt.createdAt),
        escapeCSV(prompt.updatedAt),
        prompt.versions.length.toString(),
      ];

      rows.push(row.join(','));
    }

    const csv = rows.join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });

    logger.info(`Exported ${prompts.length} prompts to CSV`);
    return blob;
  } catch (error) {
    logger.error('Error exporting to CSV:', error);
    throw error;
  }
}

/**
 * Escape CSV field (handle quotes and commas)
 */
function escapeCSV(value: string): string {
  if (!value) return '';

  // If value contains comma, quote, or newline, wrap in quotes and escape quotes
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }

  return value;
}

/**
 * Download CSV export as file
 */
export function downloadCSV(blob: Blob, filename = 'halleys-prompts.csv'): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

logger.debug('CSV exporter initialized');
