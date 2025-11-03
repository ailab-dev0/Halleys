/**
 * Diff algorithm implementation (Myers diff)
 * Used for comparing prompt versions and detecting changes
 */

import type { DiffChunk, DiffOperation, DiffResult } from '@/types/phase2';
import { logger } from './logger';

/**
 * Calculate Levenshtein distance between two strings
 * Used for similarity calculation
 */
export function levenshteinDistance(str1: string, str2: string): number {
  const len1 = str1.length;
  const len2 = str2.length;

  // Create matrix
  const matrix: number[][] = Array(len1 + 1)
    .fill(null)
    .map(() => Array(len2 + 1).fill(0));

  // Initialize first column and row
  for (let i = 0; i <= len1; i++) {
    matrix[i]![0] = i;
  }
  for (let j = 0; j <= len2; j++) {
    matrix[0]![j] = j;
  }

  // Fill matrix
  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[i]![j] = Math.min(
        matrix[i - 1]![j]! + 1,      // deletion
        matrix[i]![j - 1]! + 1,      // insertion
        matrix[i - 1]![j - 1]! + cost // substitution
      );
    }
  }

  return matrix[len1]![len2]!;
}

/**
 * Calculate similarity percentage between two strings
 * Returns 0-100
 */
export function calculateSimilarity(str1: string, str2: string): number {
  if (str1 === str2) return 100;
  if (!str1 || !str2) return 0;

  const distance = levenshteinDistance(str1, str2);
  const maxLength = Math.max(str1.length, str2.length);

  if (maxLength === 0) return 100;

  const similarity = ((maxLength - distance) / maxLength) * 100;
  return Math.round(similarity * 100) / 100; // Round to 2 decimal places
}

/**
 * Simple diff implementation based on longest common subsequence
 * More efficient than full Myers diff for our use case
 */
export function diff(text1: string, text2: string): DiffChunk[] {
  const words1 = splitIntoWords(text1);
  const words2 = splitIntoWords(text2);

  const lcs = longestCommonSubsequence(words1, words2);
  const chunks: DiffChunk[] = [];

  let i = 0, j = 0, pos = 0;

  while (i < words1.length || j < words2.length) {
    // Check if current words are in LCS
    if (i < words1.length && j < words2.length && words1[i] === words2[j] && lcs.includes(i)) {
      // Equal
      chunks.push({
        operation: 'equal',
        text: words1[i]!,
        position: pos,
      });
      pos += words1[i]!.length;
      i++;
      j++;
    } else if (j < words2.length && (!lcs.includes(i) || words1[i] !== words2[j])) {
      // Addition
      chunks.push({
        operation: 'add',
        text: words2[j]!,
        position: pos,
      });
      pos += words2[j]!.length;
      j++;
    } else if (i < words1.length) {
      // Deletion
      chunks.push({
        operation: 'remove',
        text: words1[i]!,
        position: pos,
      });
      i++;
    }
  }

  return mergeConsecutiveChunks(chunks);
}

/**
 * Split text into words (preserving whitespace)
 */
function splitIntoWords(text: string): string[] {
  // Split on word boundaries while preserving whitespace and punctuation
  return text.match(/\S+|\s+/g) || [];
}

/**
 * Find longest common subsequence indices
 */
function longestCommonSubsequence(arr1: string[], arr2: string[]): number[] {
  const m = arr1.length;
  const n = arr2.length;

  // Create LCS matrix
  const dp: number[][] = Array(m + 1)
    .fill(null)
    .map(() => Array(n + 1).fill(0));

  // Fill matrix
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (arr1[i - 1] === arr2[j - 1]) {
        dp[i]![j] = dp[i - 1]![j - 1]! + 1;
      } else {
        dp[i]![j] = Math.max(dp[i - 1]![j]!, dp[i]![j - 1]!);
      }
    }
  }

  // Backtrack to find actual sequence indices
  const indices: number[] = [];
  let i = m, j = n;

  while (i > 0 && j > 0) {
    if (arr1[i - 1] === arr2[j - 1]) {
      indices.unshift(i - 1);
      i--;
      j--;
    } else if (dp[i - 1]![j]! > dp[i]![j - 1]!) {
      i--;
    } else {
      j--;
    }
  }

  return indices;
}

/**
 * Merge consecutive chunks of the same operation
 */
function mergeConsecutiveChunks(chunks: DiffChunk[]): DiffChunk[] {
  if (chunks.length === 0) return [];

  const merged: DiffChunk[] = [];
  let current = chunks[0]!;

  for (let i = 1; i < chunks.length; i++) {
    const chunk = chunks[i]!;

    if (chunk.operation === current.operation) {
      // Merge consecutive chunks of same operation
      current = {
        ...current,
        text: current.text + chunk.text,
      };
    } else {
      merged.push(current);
      current = chunk;
    }
  }

  merged.push(current);
  return merged;
}

/**
 * Calculate diff statistics
 */
export function calculateDiffStats(chunks: DiffChunk[]): {
  additions: number;
  deletions: number;
  changes: number;
} {
  let additions = 0;
  let deletions = 0;

  for (const chunk of chunks) {
    if (chunk.operation === 'add') {
      additions += chunk.text.length;
    } else if (chunk.operation === 'remove') {
      deletions += chunk.text.length;
    }
  }

  const changes = additions + deletions;

  return { additions, deletions, changes };
}

/**
 * Compare two text strings and return full diff result
 */
export function compareTexts(
  text1: string,
  text2: string,
  promptId: string,
  version1: string,
  version2: string
): DiffResult {
  const chunks = diff(text1, text2);
  const stats = calculateDiffStats(chunks);
  const similarity = calculateSimilarity(text1, text2);

  return {
    promptId,
    version1,
    version2,
    chunks,
    stats: {
      ...stats,
      similarity,
    },
    timestamp: new Date().toISOString(),
  };
}

/**
 * Generate SHA-256 hash of text
 * Used for deduplication
 */
export async function generateHash(text: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

/**
 * Determine change type based on similarity
 * < 30% = major, 30-55% = minor, >= 55% = patch
 */
export function determineChangeType(similarity: number): 'major' | 'minor' | 'patch' {
  if (similarity < 30) return 'major';
  if (similarity < 55) return 'minor';
  return 'patch';
}

/**
 * Apply a diff to reconstruct text
 * Useful for validation and testing
 */
export function applyDiff(originalText: string, chunks: DiffChunk[]): string {
  let result = '';
  let originalPos = 0;

  for (const chunk of chunks) {
    if (chunk.operation === 'equal' || chunk.operation === 'remove') {
      // Skip removed text
      if (chunk.operation === 'equal') {
        result += chunk.text;
      }
      originalPos += chunk.text.length;
    }

    if (chunk.operation === 'add') {
      result += chunk.text;
    }
  }

  return result;
}

/**
 * Get human-readable diff summary
 */
export function getDiffSummary(diffResult: DiffResult): string {
  const { stats } = diffResult;

  if (stats.changes === 0) {
    return 'No changes';
  }

  const parts: string[] = [];

  if (stats.additions > 0) {
    parts.push(`+${stats.additions} additions`);
  }

  if (stats.deletions > 0) {
    parts.push(`-${stats.deletions} deletions`);
  }

  parts.push(`${stats.similarity.toFixed(1)}% similar`);

  return parts.join(', ');
}

logger.debug('Diff utilities initialized');
