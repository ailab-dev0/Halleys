/**
 * Deduplication utilities
 * Detects duplicate and similar prompts
 */

import type { VersionedPrompt, SimilarityMatch } from '@/types/phase2';
import { DuplicateError } from '@/types/phase2';
import { logger } from '@/utils/logger';
import { calculateSimilarity, generateHash } from '@/utils/diff';
import { getLatestVersion } from '@/version-control/version-manager';
import { findSimilarPrompts, getVersionedPrompt, saveVersionedPrompt } from '@/storage/enhanced-database';

/**
 * Default similarity threshold for duplicate detection
 */
export const DEFAULT_DUPLICATE_THRESHOLD = 95;
export const DEFAULT_SIMILAR_THRESHOLD = 85;

/**
 * Check if content is a duplicate or very similar
 */
export async function checkForDuplicates(
  content: string,
  threshold = DEFAULT_DUPLICATE_THRESHOLD
): Promise<SimilarityMatch[]> {
  try {
    const matches = await findSimilarPrompts(content, threshold);
    return matches;
  } catch (error) {
    logger.error('Error checking for duplicates:', error);
    return [];
  }
}

/**
 * Check if content is an exact duplicate by hash
 */
export async function checkExactDuplicate(
  content: string,
  allPrompts: VersionedPrompt[]
): Promise<VersionedPrompt | null> {
  try {
    const hash = await generateHash(content);

    for (const prompt of allPrompts) {
      for (const version of prompt.versions) {
        if (version.hash === hash) {
          return prompt;
        }
      }
    }

    return null;
  } catch (error) {
    logger.error('Error checking exact duplicate:', error);
    return null;
  }
}

/**
 * Find similar prompts with different similarity levels
 */
export async function findSimilarWithLevels(content: string): Promise<{
  exact: SimilarityMatch[];
  high: SimilarityMatch[];
  medium: SimilarityMatch[];
}> {
  try {
    const allMatches = await findSimilarPrompts(content, 70); // Get all above 70%

    return {
      exact: allMatches.filter(m => m.similarity >= 95),
      high: allMatches.filter(m => m.similarity >= 85 && m.similarity < 95),
      medium: allMatches.filter(m => m.similarity >= 70 && m.similarity < 85),
    };
  } catch (error) {
    logger.error('Error finding similar prompts:', error);
    return { exact: [], high: [], medium: [] };
  }
}

/**
 * Create user-friendly duplicate notification message
 */
export function createDuplicateMessage(matches: SimilarityMatch[]): string {
  if (matches.length === 0) {
    return '';
  }

  const topMatch = matches[0]!;
  const similarity = topMatch.similarity.toFixed(1);

  if (matches.length === 1) {
    return `Found similar prompt "${topMatch.matchedPrompt.metadata.title}" (${similarity}% similar)`;
  }

  return `Found ${matches.length} similar prompts (${similarity}% - ${matches[matches.length - 1]!.similarity.toFixed(1)}% similar)`;
}

/**
 * Duplicate resolution options
 */
export type DuplicateResolution =
  | 'save-new'           // Save as completely new prompt
  | 'add-version'        // Add as new version to existing
  | 'replace'            // Replace existing prompt
  | 'cancel';            // Don't save

/**
 * Handle duplicate based on user resolution
 */
export async function handleDuplicate(
  newContent: string,
  existingMatch: SimilarityMatch,
  resolution: DuplicateResolution,
  newPromptData: Partial<VersionedPrompt>
): Promise<VersionedPrompt | null> {
  const existingPrompt = existingMatch.matchedPrompt;

  try {
    switch (resolution) {
      case 'save-new':
        // Save as completely new prompt (caller handles this)
        return null;

      case 'add-version':
        // Add as new version to existing prompt
        return await addAsNewVersion(existingPrompt.promptId, newContent, newPromptData);

      case 'replace':
        // Replace current version with new content
        return await replaceCurrentVersion(existingPrompt.promptId, newContent, newPromptData);

      case 'cancel':
        // User cancelled, don't save
        return null;

      default:
        logger.warn(`Unknown resolution: ${resolution}`);
        return null;
    }
  } catch (error) {
    logger.error('Error handling duplicate:', error);
    throw error;
  }
}

/**
 * Add new content as version to existing prompt
 */
async function addAsNewVersion(
  promptId: string,
  newContent: string,
  newData: Partial<VersionedPrompt>
): Promise<VersionedPrompt> {
  const existing = await getVersionedPrompt(promptId);
  if (!existing) {
    throw new Error('Existing prompt not found');
  }

  // Import version control functions
  const { createNewVersion } = await import('@/version-control/version-manager');
  const platform = newData.versions?.[0]?.platform || 'claude';
  const captureMethod = newData.versions?.[0]?.captureMethod || 'submit';

  const newVersion = await createNewVersion(
    existing,
    newContent,
    platform,
    captureMethod
  );

  existing.versions.push(newVersion);
  existing.currentVersion = newVersion.version;
  existing.updatedAt = new Date().toISOString();

  // Merge metadata if provided
  if (newData.metadata) {
    existing.metadata = {
      ...existing.metadata,
      ...newData.metadata,
    };
  }

  await saveVersionedPrompt(existing);

  logger.info(`Added new version ${newVersion.version} to prompt ${promptId}`);
  return existing;
}

/**
 * Replace current version content (creates new version)
 */
async function replaceCurrentVersion(
  promptId: string,
  newContent: string,
  newData: Partial<VersionedPrompt>
): Promise<VersionedPrompt> {
  // Same as add version, but could mark old as deprecated
  return await addAsNewVersion(promptId, newContent, newData);
}

/**
 * Merge similar prompts into one
 */
export async function mergeSimilarPrompts(
  sourcePromptId: string,
  targetPromptId: string
): Promise<VersionedPrompt> {
  const source = await getVersionedPrompt(sourcePromptId);
  const target = await getVersionedPrompt(targetPromptId);

  if (!source || !target) {
    throw new Error('Source or target prompt not found');
  }

  // Add all versions from source to target
  for (const version of source.versions) {
    // Check if version already exists in target
    const exists = target.versions.some(v => v.hash === version.hash);
    if (!exists) {
      target.versions.push(version);
    }
  }

  // Merge tags
  const allTags = new Set([...source.metadata.tags, ...target.metadata.tags]);
  target.metadata.tags = Array.from(allTags);

  // Update timestamps
  target.updatedAt = new Date().toISOString();

  await saveVersionedPrompt(target);

  logger.info(`Merged prompt ${sourcePromptId} into ${targetPromptId}`);
  return target;
}

/**
 * Calculate duplicate statistics for all prompts
 */
export async function getDuplicateStats(prompts: VersionedPrompt[]): Promise<{
  totalPrompts: number;
  exactDuplicates: number;
  similarPairs: number;
  uniquePrompts: number;
}> {
  const hashes = new Set<string>();
  const contents: string[] = [];

  for (const prompt of prompts) {
    const latest = getLatestVersion(prompt.versions);
    if (latest) {
      hashes.add(latest.hash);
      contents.push(latest.content);
    }
  }

  // Count exact duplicates
  const exactDuplicates = prompts.length - hashes.size;

  // Count similar pairs (this is expensive, so we sample)
  let similarPairs = 0;
  const sampleSize = Math.min(100, contents.length);

  for (let i = 0; i < sampleSize; i++) {
    for (let j = i + 1; j < sampleSize; j++) {
      const similarity = calculateSimilarity(contents[i]!, contents[j]!);
      if (similarity >= DEFAULT_SIMILAR_THRESHOLD && similarity < DEFAULT_DUPLICATE_THRESHOLD) {
        similarPairs++;
      }
    }
  }

  // Extrapolate to full dataset if sampled
  if (contents.length > sampleSize) {
    const ratio = (contents.length * (contents.length - 1)) / (sampleSize * (sampleSize - 1));
    similarPairs = Math.round(similarPairs * ratio);
  }

  return {
    totalPrompts: prompts.length,
    exactDuplicates,
    similarPairs,
    uniquePrompts: hashes.size,
  };
}

logger.debug('Deduplication utilities initialized');
