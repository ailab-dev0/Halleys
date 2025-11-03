/**
 * Tests for metadata extraction system
 */

import { describe, it, expect } from 'vitest';
import {
  generateTitle,
  categorizePrompt,
  detectPromptType,
  detectProgrammingLanguages,
  extractKeywords,
  extractMetadata,
} from '@/metadata/extractor';

describe('Metadata Extractor', () => {
  describe('generateTitle', () => {
    it('should generate title from first line', () => {
      const content = 'Write a TypeScript function\nTo handle user authentication';
      const title = generateTitle(content);
      expect(title).toBe('Write a TypeScript function');
    });

    it('should truncate long titles intelligently', () => {
      const content = 'This is a very long prompt that goes on and on and should be truncated at a word boundary';
      const title = generateTitle(content);
      expect(title.length).toBeLessThanOrEqual(63); // 60 + "..."
      expect(title).toContain('...');
    });

    it('should handle empty content', () => {
      const title = generateTitle('');
      expect(title).toBe('Untitled Prompt');
    });

    it('should use first sentence if no newline', () => {
      const content = 'Create a function. Then test it. Finally deploy.';
      const title = generateTitle(content);
      expect(title).toBe('Create a function');
    });
  });

  describe('categorizePrompt', () => {
    it('should detect coding prompts', () => {
      const content = 'Write a JavaScript function to parse JSON';
      expect(categorizePrompt(content)).toBe('coding');
    });

    it('should detect coding with code blocks', () => {
      const content = 'Here is my code:\n```python\ndef hello():\n  pass\n```';
      expect(categorizePrompt(content)).toBe('coding');
    });

    it('should detect writing prompts', () => {
      const content = 'Write an essay about climate change';
      expect(categorizePrompt(content)).toBe('writing');
    });

    it('should detect analysis prompts', () => {
      const content = 'Analyze the performance of this algorithm';
      expect(categorizePrompt(content)).toBe('analysis');
    });

    it('should detect creative prompts', () => {
      const content = 'Brainstorm creative ideas for a new product';
      expect(categorizePrompt(content)).toBe('creative');
    });

    it('should detect technical prompts', () => {
      const content = 'Design a system architecture for microservices';
      expect(categorizePrompt(content)).toBe('technical');
    });

    it('should detect academic prompts', () => {
      const content = 'Help me with my research paper on quantum computing';
      expect(categorizePrompt(content)).toBe('academic');
    });

    it('should detect business prompts', () => {
      const content = 'Create a marketing strategy for our product launch';
      expect(categorizePrompt(content)).toBe('business');
    });

    it('should default to other for unclear prompts', () => {
      const content = 'Hello there';
      expect(categorizePrompt(content)).toBe('conversation');
    });
  });

  describe('detectPromptType', () => {
    it('should detect questions', () => {
      expect(detectPromptType('How do I create a React component?')).toBe('question');
      expect(detectPromptType('What is TypeScript?')).toBe('question');
      expect(detectPromptType('Can you explain async/await')).toBe('question');
    });

    it('should detect instructions', () => {
      expect(detectPromptType('Create a function to sort an array')).toBe('instruction');
      expect(detectPromptType('Write a program that calculates fibonacci')).toBe('instruction');
      expect(detectPromptType('Build a REST API')).toBe('instruction');
    });

    it('should detect conversation', () => {
      expect(detectPromptType('Let\'s chat about programming')).toBe('conversation');
      expect(detectPromptType('Discuss the benefits of TypeScript')).toBe('conversation');
    });

    it('should prioritize question marks', () => {
      expect(detectPromptType('Create a function?')).toBe('question');
    });
  });

  describe('detectProgrammingLanguages', () => {
    it('should detect JavaScript', () => {
      const content = 'Write a JavaScript function using const and let';
      const languages = detectProgrammingLanguages(content);
      expect(languages).toContain('javascript');
    });

    it('should detect TypeScript', () => {
      const content = 'Create a TypeScript interface with type definitions';
      const languages = detectProgrammingLanguages(content);
      expect(languages).toContain('typescript');
    });

    it('should detect Python', () => {
      const content = 'Write a Python script using pandas and numpy';
      const languages = detectProgrammingLanguages(content);
      expect(languages).toContain('python');
    });

    it('should detect multiple languages', () => {
      const content = 'Compare JavaScript and Python for data analysis';
      const languages = detectProgrammingLanguages(content);
      expect(languages.length).toBeGreaterThan(1);
    });

    it('should require multiple keyword matches', () => {
      const content = 'I like JavaScript'; // Only 1 keyword
      const languages = detectProgrammingLanguages(content);
      expect(languages).toHaveLength(0);
    });
  });

  describe('extractKeywords', () => {
    it('should extract keywords', () => {
      const content = 'Create a React component with TypeScript for user authentication';
      const keywords = extractKeywords(content, 5);

      expect(keywords.length).toBeLessThanOrEqual(5);
      expect(keywords).toContain('react');
      expect(keywords).toContain('typescript');
      expect(keywords).toContain('authentication');
    });

    it('should filter stop words', () => {
      const content = 'the and a for with that this';
      const keywords = extractKeywords(content);
      expect(keywords).toHaveLength(0);
    });

    it('should filter short words', () => {
      const content = 'big cat dog fox';
      const keywords = extractKeywords(content);
      expect(keywords).not.toContain('big');
      expect(keywords).not.toContain('cat');
      expect(keywords).not.toContain('dog');
      expect(keywords).not.toContain('fox');
    });

    it('should sort by frequency', () => {
      const content = 'react react react typescript typescript python';
      const keywords = extractKeywords(content, 3);
      expect(keywords[0]).toBe('react'); // Most frequent first
    });
  });

  describe('extractMetadata', () => {
    it('should extract complete metadata for coding prompt', () => {
      const content = 'Write a TypeScript React component for user authentication';
      const metadata = extractMetadata(content, 'claude');

      expect(metadata.suggestedTitle).toBeTruthy();
      expect(metadata.suggestedCategory).toBe('coding');
      expect(metadata.promptType).toBe('instruction');
      expect(metadata.keywords.length).toBeGreaterThan(0);
      expect(metadata.suggestedTags.length).toBeGreaterThan(0);
    });

    it('should suggest relevant tags', () => {
      const content = 'Debug this Python code with errors';
      const metadata = extractMetadata(content, 'chatgpt');

      const tagNames = metadata.suggestedTags.map(t => t.tag);
      expect(tagNames).toContain('python');
      expect(tagNames).toContain('debugging');
    });

    it('should detect detected languages', () => {
      const content = 'Write a Python function using pandas for data analysis';
      const metadata = extractMetadata(content, 'claude');

      expect(metadata.detectedLanguages).toContain('python');
    });
  });
});
