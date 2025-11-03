/**
 * Version Control Manager
 * Handles semantic versioning, version history, and version operations
 */

import type {
  VersionedPrompt,
  PromptVersion,
  ChangeType,
  DiffResult,
  PromptVersionMetadata,
  RollbackRequest,
} from '@/types/phase2';
import type { Platform, CaptureMethod } from '@/types';
import { VersionError } from '@/types/phase2';
import { logger } from '@/utils/logger';
import {
  calculateSimilarity,
  determineChangeType,
  compareTexts,
  generateHash,
} from '@/utils/diff';

/**
 * Parse semantic version string
 */
export function parseVersion(version: string): { major: number; minor: number; patch: number; } {
  const parts = version.split('.');
  return {
    major: parseInt(parts[0] || '0', 10),
    minor: parseInt(parts[1] || '0', 10),
    patch: parseInt(parts[2] || '0', 10),
  };
}

/**
 * Format version object to string
 */
export function formatVersion(major: number, minor: number, patch: number): string {
  return `${major}.${minor}.${patch}`;
}

/**
 * Increment version based on change type
 */
export function incrementVersion(currentVersion: string, changeType: ChangeType): string {
  const { major, minor, patch } = parseVersion(currentVersion);

  switch (changeType) {
    case 'major':
      return formatVersion(major + 1, 0, 0);
    case 'minor':
      return formatVersion(major, minor + 1, 0);
    case 'patch':
      return formatVersion(major, minor, patch + 1);
    default:
      throw new VersionError(`Invalid change type: ${changeType}`);
  }
}

/**
 * Compare version strings
 * Returns: -1 if v1 < v2, 0 if equal, 1 if v1 > v2
 */
export function compareVersions(v1: string, v2: string): number {
  const ver1 = parseVersion(v1);
  const ver2 = parseVersion(v2);

  if (ver1.major !== ver2.major) return ver1.major - ver2.major;
  if (ver1.minor !== ver2.minor) return ver1.minor - ver2.minor;
  return ver1.patch - ver2.patch;
}

/**
 * Get latest version from version list
 */
export function getLatestVersion(versions: PromptVersion[]): PromptVersion | null {
  if (versions.length === 0) return null;

  return versions.reduce((latest, current) => {
    return compareVersions(current.version, latest.version) > 0 ? current : latest;
  });
}

/**
 * Create initial version (1.0.0)
 */
export async function createInitialVersion(
  content: string,
  platform: Platform,
  captureMethod: CaptureMethod,
  metadata: Partial<PromptVersionMetadata> = {}
): Promise<PromptVersion> {
  const hash = await generateHash(content);

  return {
    version: '1.0.0',
    content,
    platform,
    timestamp: new Date().toISOString(),
    changeType: 'major',
    metadata: {
      responseReceived: false,
      ...metadata,
    },
    hash,
    captureMethod,
  };
}

/**
 * Create new version from existing prompt
 */
export async function createNewVersion(
  existingPrompt: VersionedPrompt,
  newContent: string,
  platform: Platform,
  captureMethod: CaptureMethod,
  metadata: Partial<PromptVersionMetadata> = {},
  manualChangeType?: ChangeType
): Promise<PromptVersion> {
  const latestVersion = getLatestVersion(existingPrompt.versions);

  if (!latestVersion) {
    throw new VersionError('No existing versions found');
  }

  // Calculate similarity and determine change type
  const similarity = calculateSimilarity(latestVersion.content, newContent);
  const autoChangeType = determineChangeType(similarity);
  const changeType = manualChangeType || autoChangeType;

  // Generate new version number
  const newVersionNumber = incrementVersion(latestVersion.version, changeType);

  // Generate hash
  const hash = await generateHash(newContent);

  // Calculate diff stats
  const diffResult = compareTexts(
    latestVersion.content,
    newContent,
    existingPrompt.promptId,
    latestVersion.version,
    newVersionNumber
  );

  return {
    version: newVersionNumber,
    content: newContent,
    platform,
    timestamp: new Date().toISOString(),
    parentVersion: latestVersion.version,
    changeType,
    metadata: {
      responseReceived: false,
      ...metadata,
    },
    hash,
    diffStats: diffResult.stats,
    captureMethod,
  };
}

/**
 * Get version by version number
 */
export function getVersion(
  prompt: VersionedPrompt,
  versionNumber: string
): PromptVersion | null {
  return prompt.versions.find(v => v.version === versionNumber) || null;
}

/**
 * Get all versions sorted by version number
 */
export function getVersionsSorted(
  prompt: VersionedPrompt,
  order: 'asc' | 'desc' = 'desc'
): PromptVersion[] {
  const sorted = [...prompt.versions].sort((a, b) => compareVersions(a.version, b.version));
  return order === 'desc' ? sorted.reverse() : sorted;
}

/**
 * Get version history (versions with parent relationships)
 */
export function getVersionTree(prompt: VersionedPrompt): Map<string, PromptVersion[]> {
  const tree = new Map<string, PromptVersion[]>();

  for (const version of prompt.versions) {
    const parent = version.parentVersion || 'root';
    const children = tree.get(parent) || [];
    children.push(version);
    tree.set(parent, children);
  }

  return tree;
}

/**
 * Rollback to specific version
 * Creates new version with content from target version
 */
export async function rollbackToVersion(
  prompt: VersionedPrompt,
  targetVersion: string,
  platform: Platform,
  captureMethod: CaptureMethod = 'auto'
): Promise<PromptVersion> {
  const target = getVersion(prompt, targetVersion);

  if (!target) {
    throw new VersionError(`Version ${targetVersion} not found`);
  }

  const latest = getLatestVersion(prompt.versions);
  if (!latest) {
    throw new VersionError('No latest version found');
  }

  // Create new version with content from target
  const hash = await generateHash(target.content);

  return {
    version: incrementVersion(latest.version, 'patch'),
    content: target.content,
    platform,
    timestamp: new Date().toISOString(),
    parentVersion: latest.version,
    changeType: 'patch',
    metadata: {
      responseReceived: false,
      // Note: This is a rollback from target version
    },
    hash,
    diffStats: {
      additions: 0,
      deletions: 0,
      changes: 0,
    },
    captureMethod,
  };
}

/**
 * Compare two versions
 */
export function compareVersionsInPrompt(
  prompt: VersionedPrompt,
  version1: string,
  version2: string
): DiffResult {
  const v1 = getVersion(prompt, version1);
  const v2 = getVersion(prompt, version2);

  if (!v1 || !v2) {
    throw new VersionError('One or both versions not found');
  }

  return compareTexts(
    v1.content,
    v2.content,
    prompt.promptId,
    version1,
    version2
  );
}

/**
 * Get version statistics for a prompt
 */
export function getVersionStats(prompt: VersionedPrompt): {
  totalVersions: number;
  latestVersion: string;
  firstVersion: string;
  changeTypes: Record<ChangeType, number>;
  platforms: Record<Platform, number>;
  averageSimilarity: number;
} {
  const changeTypes: Record<ChangeType, number> = {
    major: 0,
    minor: 0,
    patch: 0,
  };

  const platforms: Record<Platform, number> = {
    claude: 0,
    chatgpt: 0,
    gemini: 0,
    grok: 0,
  };

  let totalSimilarity = 0;
  let similarityCount = 0;

  for (const version of prompt.versions) {
    changeTypes[version.changeType]++;
    platforms[version.platform]++;

    if (version.diffStats) {
      totalSimilarity += version.diffStats.similarity;
      similarityCount++;
    }
  }

  const sorted = getVersionsSorted(prompt, 'asc');

  return {
    totalVersions: prompt.versions.length,
    latestVersion: sorted[sorted.length - 1]?.version || '1.0.0',
    firstVersion: sorted[0]?.version || '1.0.0',
    changeTypes,
    platforms,
    averageSimilarity: similarityCount > 0 ? totalSimilarity / similarityCount : 0,
  };
}

/**
 * Validate version number format
 */
export function isValidVersion(version: string): boolean {
  const regex = /^\d+\.\d+\.\d+$/;
  return regex.test(version);
}

/**
 * Get next suggested version based on content similarity
 */
export function suggestNextVersion(
  currentVersion: string,
  oldContent: string,
  newContent: string
): { version: string; changeType: ChangeType; similarity: number } {
  const similarity = calculateSimilarity(oldContent, newContent);
  const changeType = determineChangeType(similarity);
  const version = incrementVersion(currentVersion, changeType);

  return { version, changeType, similarity };
}

logger.debug('Version manager initialized');
