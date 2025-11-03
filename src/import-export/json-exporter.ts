/**
 * JSON export/import functionality
 * Exports complete prompt data with all versions
 */

import type { VersionedPrompt, ExportOptions, ImportResult } from '@/types/phase2';
import { logger } from '@/utils/logger';
import { saveVersionedPrompt } from '@/storage/enhanced-database';
import { checkForDuplicates } from '@/utils/deduplication';

/**
 * Export format version
 */
const EXPORT_VERSION = '2.0';

/**
 * JSON export structure
 */
export interface JSONExport {
  version: string;
  exported: string;
  exportedBy: string;
  totalPrompts: number;
  prompts: VersionedPrompt[];
}

/**
 * Export prompts to JSON format
 */
export async function exportToJSON(
  prompts: VersionedPrompt[],
  options: ExportOptions
): Promise<Blob> {
  try {
    // Filter prompts based on options
    let filtered = prompts;

    if (!options.includeMetadata) {
      // Strip some metadata if not included
      filtered = prompts.map(p => {
        const { description: _description, ...restMetadata } = p.metadata;
        return {
          ...p,
          metadata: restMetadata,
        };
      });
    }

    if (!options.includeVersions) {
      // Keep only latest version
      filtered = prompts.map(p => ({
        ...p,
        versions: [p.versions[p.versions.length - 1]!],
      }));
    }

    const exportData: JSONExport = {
      version: EXPORT_VERSION,
      exported: new Date().toISOString(),
      exportedBy: 'Halleys Prompt Manager',
      totalPrompts: filtered.length,
      prompts: filtered,
    };

    const json = JSON.stringify(exportData, null, 2);
    const blob = new Blob([json], { type: 'application/json' });

    logger.info(`Exported ${filtered.length} prompts to JSON`);
    return blob;
  } catch (error) {
    logger.error('Error exporting to JSON:', error);
    throw error;
  }
}

/**
 * Import prompts from JSON
 */
export async function importFromJSON(
  jsonData: string,
  options: {
    skipDuplicates?: boolean;
    mergeVersions?: boolean;
  } = {}
): Promise<ImportResult> {
  const result: ImportResult = {
    success: false,
    imported: 0,
    skipped: 0,
    errors: [],
    duplicates: 0,
    merged: 0,
  };

  try {
    const data = JSON.parse(jsonData) as JSONExport;

    // Validate export format
    if (!data.version || !data.prompts || !Array.isArray(data.prompts)) {
      result.errors.push('Invalid JSON export format');
      return result;
    }

    logger.info(`Importing ${data.prompts.length} prompts from JSON (version ${data.version})`);

    for (const prompt of data.prompts) {
      try {
        // Validate prompt structure
        if (!prompt.promptId || !prompt.versions || prompt.versions.length === 0) {
          result.errors.push(`Invalid prompt structure: ${prompt.promptId || 'unknown'}`);
          result.skipped++;
          continue;
        }

        // Check for duplicates if requested
        if (options.skipDuplicates) {
          const latestContent = prompt.versions[prompt.versions.length - 1]!.content;
          const duplicates = await checkForDuplicates(latestContent, 95);

          if (duplicates.length > 0) {
            logger.debug(`Skipping duplicate prompt: ${prompt.metadata.title}`);
            result.duplicates++;
            result.skipped++;
            continue;
          }
        }

        // Save prompt
        await saveVersionedPrompt(prompt);
        result.imported++;

        logger.debug(`Imported prompt: ${prompt.metadata.title} (${prompt.versions.length} versions)`);
      } catch (error) {
        const errorMsg = `Error importing prompt ${prompt.promptId}: ${(error as Error).message}`;
        result.errors.push(errorMsg);
        logger.error(errorMsg);
      }
    }

    result.success = result.imported > 0;
    logger.info(`Import complete: ${result.imported} imported, ${result.skipped} skipped, ${result.errors.length} errors`);

    return result;
  } catch (error) {
    result.errors.push(`JSON parse error: ${(error as Error).message}`);
    logger.error('Error importing from JSON:', error);
    return result;
  }
}

/**
 * Download JSON export as file
 */
export function downloadJSON(blob: Blob, filename = 'halleys-prompts.json'): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

logger.debug('JSON exporter initialized');
