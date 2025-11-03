/**
 * Tests for diff algorithm and similarity detection
 */

import { describe, it, expect } from 'vitest';
import {
  levenshteinDistance,
  calculateSimilarity,
  diff,
  determineChangeType,
  compareTexts,
  getDiffSummary,
} from '@/utils/diff';

describe('Diff Algorithm', () => {
  describe('levenshteinDistance', () => {
    it('should return 0 for identical strings', () => {
      expect(levenshteinDistance('hello', 'hello')).toBe(0);
    });

    it('should calculate distance for different strings', () => {
      expect(levenshteinDistance('kitten', 'sitting')).toBe(3);
    });

    it('should handle empty strings', () => {
      expect(levenshteinDistance('', '')).toBe(0);
      expect(levenshteinDistance('hello', '')).toBe(5);
      expect(levenshteinDistance('', 'world')).toBe(5);
    });

    it('should handle single character differences', () => {
      expect(levenshteinDistance('cat', 'bat')).toBe(1);
      expect(levenshteinDistance('cat', 'cats')).toBe(1);
    });
  });

  describe('calculateSimilarity', () => {
    it('should return 100 for identical strings', () => {
      expect(calculateSimilarity('hello world', 'hello world')).toBe(100);
    });

    it('should return 0 for completely different strings of same length', () => {
      const result = calculateSimilarity('aaaa', 'bbbb');
      expect(result).toBe(0);
    });

    it('should calculate similarity correctly', () => {
      const result = calculateSimilarity('hello', 'hallo');
      expect(result).toBeGreaterThan(70);
      expect(result).toBeLessThan(100);
    });

    it('should handle very similar strings', () => {
      const original = 'Write a TypeScript function';
      const modified = 'Write a TypeScript async function';
      const similarity = calculateSimilarity(original, modified);
      expect(similarity).toBeGreaterThan(80);
    });

    it('should handle major rewrites', () => {
      const original = 'Write a function';
      const modified = 'Create a complete application with database';
      const similarity = calculateSimilarity(original, modified);
      expect(similarity).toBeLessThan(50);
    });
  });

  describe('determineChangeType', () => {
    it('should detect major changes', () => {
      expect(determineChangeType(20)).toBe('major');
      expect(determineChangeType(29)).toBe('major');
    });

    it('should detect minor changes', () => {
      expect(determineChangeType(30)).toBe('minor');
      expect(determineChangeType(54)).toBe('minor');
    });

    it('should detect patch changes', () => {
      expect(determineChangeType(55)).toBe('patch');
      expect(determineChangeType(95)).toBe('patch');
      expect(determineChangeType(100)).toBe('patch');
    });
  });

  describe('diff', () => {
    it('should find no differences for identical text', () => {
      const chunks = diff('hello world', 'hello world');
      expect(chunks.every(c => c.operation === 'equal')).toBe(true);
    });

    it('should detect additions', () => {
      const chunks = diff('hello', 'hello world');
      const hasAddition = chunks.some(c => c.operation === 'add');
      expect(hasAddition).toBe(true);
    });

    it('should detect deletions', () => {
      const chunks = diff('hello world', 'hello');
      const hasDeletion = chunks.some(c => c.operation === 'remove');
      expect(hasDeletion).toBe(true);
    });

    it('should handle multiple changes', () => {
      const chunks = diff('the quick brown fox', 'the slow brown dog');
      expect(chunks.length).toBeGreaterThan(1);
      expect(chunks.some(c => c.operation === 'add')).toBe(true);
      expect(chunks.some(c => c.operation === 'remove')).toBe(true);
      expect(chunks.some(c => c.operation === 'equal')).toBe(true);
    });
  });

  describe('compareTexts', () => {
    it('should return complete diff result', () => {
      const result = compareTexts(
        'hello world',
        'hello beautiful world',
        'test-id',
        '1.0.0',
        '1.1.0'
      );

      expect(result.promptId).toBe('test-id');
      expect(result.version1).toBe('1.0.0');
      expect(result.version2).toBe('1.1.0');
      expect(result.chunks).toBeDefined();
      expect(result.stats).toBeDefined();
      expect(result.stats.similarity).toBeGreaterThan(0);
      expect(result.timestamp).toBeDefined();
    });

    it('should calculate accurate statistics', () => {
      const result = compareTexts(
        'original',
        'modified',
        'test-id',
        '1.0.0',
        '2.0.0'
      );

      expect(result.stats.additions).toBeGreaterThan(0);
      expect(result.stats.deletions).toBeGreaterThan(0);
      expect(result.stats.changes).toBeGreaterThan(0);
    });
  });

  describe('getDiffSummary', () => {
    it('should generate human-readable summary', () => {
      const result = compareTexts(
        'hello',
        'hello world',
        'test-id',
        '1.0.0',
        '1.1.0'
      );

      const summary = getDiffSummary(result);
      expect(summary).toContain('similar');
      expect(summary.length).toBeGreaterThan(0);
    });

    it('should handle no changes', () => {
      const result = compareTexts(
        'same',
        'same',
        'test-id',
        '1.0.0',
        '1.0.0'
      );

      const summary = getDiffSummary(result);
      expect(summary).toContain('No changes');
    });
  });
});
