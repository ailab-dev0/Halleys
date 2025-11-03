/**
 * Tests for version control manager
 */

import { describe, it, expect } from 'vitest';
import {
  parseVersion,
  formatVersion,
  incrementVersion,
  compareVersions,
  isValidVersion,
  suggestNextVersion,
} from '@/version-control/version-manager';

describe('Version Manager', () => {
  describe('parseVersion', () => {
    it('should parse valid semantic versions', () => {
      expect(parseVersion('1.2.3')).toEqual({ major: 1, minor: 2, patch: 3 });
      expect(parseVersion('0.0.1')).toEqual({ major: 0, minor: 0, patch: 1 });
      expect(parseVersion('10.20.30')).toEqual({ major: 10, minor: 20, patch: 30 });
    });

    it('should handle incomplete versions', () => {
      expect(parseVersion('1.2')).toEqual({ major: 1, minor: 2, patch: 0 });
      expect(parseVersion('1')).toEqual({ major: 1, minor: 0, patch: 0 });
    });
  });

  describe('formatVersion', () => {
    it('should format version correctly', () => {
      expect(formatVersion(1, 2, 3)).toBe('1.2.3');
      expect(formatVersion(0, 0, 1)).toBe('0.0.1');
      expect(formatVersion(10, 20, 30)).toBe('10.20.30');
    });
  });

  describe('incrementVersion', () => {
    it('should increment major version', () => {
      expect(incrementVersion('1.2.3', 'major')).toBe('2.0.0');
      expect(incrementVersion('0.9.5', 'major')).toBe('1.0.0');
    });

    it('should increment minor version', () => {
      expect(incrementVersion('1.2.3', 'minor')).toBe('1.3.0');
      expect(incrementVersion('1.9.5', 'minor')).toBe('1.10.0');
    });

    it('should increment patch version', () => {
      expect(incrementVersion('1.2.3', 'patch')).toBe('1.2.4');
      expect(incrementVersion('1.2.9', 'patch')).toBe('1.2.10');
    });
  });

  describe('compareVersions', () => {
    it('should compare versions correctly', () => {
      expect(compareVersions('1.0.0', '2.0.0')).toBeLessThan(0);
      expect(compareVersions('2.0.0', '1.0.0')).toBeGreaterThan(0);
      expect(compareVersions('1.0.0', '1.0.0')).toBe(0);
    });

    it('should handle minor version differences', () => {
      expect(compareVersions('1.1.0', '1.2.0')).toBeLessThan(0);
      expect(compareVersions('1.2.0', '1.1.0')).toBeGreaterThan(0);
    });

    it('should handle patch version differences', () => {
      expect(compareVersions('1.0.1', '1.0.2')).toBeLessThan(0);
      expect(compareVersions('1.0.2', '1.0.1')).toBeGreaterThan(0);
    });

    it('should sort versions correctly', () => {
      const versions = ['2.0.0', '1.0.0', '1.5.0', '1.0.5'];
      const sorted = versions.sort(compareVersions);
      expect(sorted).toEqual(['1.0.0', '1.0.5', '1.5.0', '2.0.0']);
    });
  });

  describe('isValidVersion', () => {
    it('should validate correct versions', () => {
      expect(isValidVersion('1.0.0')).toBe(true);
      expect(isValidVersion('10.20.30')).toBe(true);
      expect(isValidVersion('0.0.1')).toBe(true);
    });

    it('should reject invalid versions', () => {
      expect(isValidVersion('1.0')).toBe(false);
      expect(isValidVersion('1')).toBe(false);
      expect(isValidVersion('v1.0.0')).toBe(false);
      expect(isValidVersion('1.0.0-beta')).toBe(false);
    });
  });

  describe('suggestNextVersion', () => {
    it('should suggest patch for minor changes', () => {
      const result = suggestNextVersion(
        '1.0.0',
        'Write a function',
        'Write a function that works'
      );

      expect(result.changeType).toBe('patch');
      expect(result.version).toBe('1.0.1');
      expect(result.similarity).toBeGreaterThan(55); // Adjusted for character-level similarity
    });

    it('should suggest minor for moderate changes', () => {
      const result = suggestNextVersion(
        '1.0.0',
        'Write a function',
        'Write a complete function with error handling'
      );

      expect(result.changeType).toBe('minor');
      expect(result.version).toBe('1.1.0');
      expect(result.similarity).toBeGreaterThan(30); // Adjusted for character-level similarity
      expect(result.similarity).toBeLessThan(55);
    });

    it('should suggest major for significant changes', () => {
      const result = suggestNextVersion(
        '1.0.0',
        'Write a simple function',
        'Create a complete application with database, API, and frontend'
      );

      expect(result.changeType).toBe('major');
      expect(result.version).toBe('2.0.0');
      expect(result.similarity).toBeLessThan(50);
    });
  });
});
