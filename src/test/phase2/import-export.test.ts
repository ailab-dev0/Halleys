/**
 * Tests for import/export functionality
 */

import { describe, it, expect } from 'vitest';
import { exportToCSV } from '@/import-export/csv-exporter';
import { exportToMarkdown } from '@/import-export/markdown-exporter';
import type { VersionedPrompt } from '@/types/phase2';

// Mock prompt data
const mockPrompt: VersionedPrompt = {
  promptId: 'test-123',
  currentVersion: '1.0.0',
  metadata: {
    title: 'Test Prompt',
    description: 'A test prompt',
    tags: ['test', 'example'],
    category: 'coding',
    isFavorite: true,
    isArchived: false,
  },
  versions: [
    {
      version: '1.0.0',
      content: 'Write a TypeScript function',
      platform: 'claude',
      timestamp: '2025-11-03T12:00:00Z',
      changeType: 'major',
      metadata: {
        responseReceived: false,
      },
      hash: 'abc123',
      captureMethod: 'submit',
    },
  ],
  createdAt: '2025-11-03T12:00:00Z',
  updatedAt: '2025-11-03T12:00:00Z',
};

describe('Import/Export', () => {
  describe('CSV Export', () => {
    it('should export prompts to CSV format', () => {
      const blob = exportToCSV([mockPrompt]);
      expect(blob.type).toBe('text/csv');
      expect(blob.size).toBeGreaterThan(0);
    });

    it('should include CSV headers', async () => {
      const blob = exportToCSV([mockPrompt]);
      const text = await blob.text();

      expect(text).toContain('id,title,content,platform');
      expect(text).toContain('test-123');
      expect(text).toContain('Test Prompt');
    });

    it('should escape CSV special characters', async () => {
      const prompt = {
        ...mockPrompt,
        metadata: {
          ...mockPrompt.metadata,
          title: 'Title with, comma and "quotes"',
        },
      };

      const blob = exportToCSV([prompt]);
      const text = await blob.text();

      // Should be wrapped in quotes and quotes escaped
      expect(text).toContain('""quotes""');
    });

    it('should handle multiple prompts', () => {
      const prompts = [mockPrompt, { ...mockPrompt, promptId: 'test-456' }];
      const blob = exportToCSV(prompts);
      expect(blob.size).toBeGreaterThan(0);
    });
  });

  describe('Markdown Export', () => {
    it('should export prompts to Markdown format', () => {
      const blob = exportToMarkdown([mockPrompt]);
      expect(blob.type).toBe('text/markdown');
      expect(blob.size).toBeGreaterThan(0);
    });

    it('should include headers and metadata', async () => {
      const blob = exportToMarkdown([mockPrompt]);
      const text = await blob.text();

      expect(text).toContain('# Halleys Prompt Export');
      expect(text).toContain('## Coding Prompts');
      expect(text).toContain('### Test Prompt');
      expect(text).toContain('**Platform**: claude');
      expect(text).toContain('Write a TypeScript function');
    });

    it('should group by category', async () => {
      const prompts = [
        mockPrompt,
        {
          ...mockPrompt,
          promptId: 'test-456',
          metadata: { ...mockPrompt.metadata, category: 'writing' as const },
        },
      ];

      const blob = exportToMarkdown(prompts);
      const text = await blob.text();

      expect(text).toContain('## Coding Prompts');
      expect(text).toContain('## Writing Prompts');
    });

    it('should include version history when requested', async () => {
      const prompt = {
        ...mockPrompt,
        versions: [
          ...mockPrompt.versions,
          {
            version: '1.1.0',
            content: 'Updated function',
            platform: 'claude' as const,
            timestamp: '2025-11-03T13:00:00Z',
            changeType: 'minor' as const,
            metadata: { responseReceived: false },
            hash: 'def456',
            captureMethod: 'submit' as const,
          },
        ],
      };

      const blob = exportToMarkdown([prompt], true);
      const text = await blob.text();

      expect(text).toContain('Version History');
      expect(text).toContain('1.0.0');
      expect(text).toContain('1.1.0');
    });

    it('should handle favorite indicators', async () => {
      const blob = exportToMarkdown([mockPrompt]);
      const text = await blob.text();
      expect(text).toContain('⭐ Favorite');
    });
  });
});
