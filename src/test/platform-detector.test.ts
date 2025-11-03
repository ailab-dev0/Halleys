/**
 * Tests for platform detection
 */

import { describe, it, expect } from 'vitest';
import { detectPlatform, getPlatformConfig, isSupportedPlatform } from '@/platform/platform-detector';

describe('Platform Detection', () => {
  describe('detectPlatform', () => {
    it('should detect Claude platform', () => {
      expect(detectPlatform('https://claude.ai/chat/abc123')).toBe('claude');
      expect(detectPlatform('https://claude.ai/project/xyz789')).toBe('claude');
    });

    it('should detect ChatGPT platform', () => {
      expect(detectPlatform('https://chat.openai.com/c/abc123')).toBe('chatgpt');
      expect(detectPlatform('https://chatgpt.com/c/xyz789')).toBe('chatgpt');
    });

    it('should detect Gemini platform', () => {
      expect(detectPlatform('https://gemini.google.com/')).toBe('gemini');
      expect(detectPlatform('https://gemini.google.com/app/abc123')).toBe('gemini');
    });

    it('should detect Grok platform', () => {
      expect(detectPlatform('https://x.com/i/grok')).toBe('grok');
    });

    it('should return null for unsupported platforms', () => {
      expect(detectPlatform('https://example.com')).toBeNull();
      expect(detectPlatform('https://google.com')).toBeNull();
    });
  });

  describe('getPlatformConfig', () => {
    it('should return config for Claude', () => {
      const config = getPlatformConfig('claude');
      expect(config.name).toBe('claude');
      expect(config.displayName).toBe('Claude');
      expect(config.badgeColor).toBe('#CC9B7A');
    });

    it('should return config for ChatGPT', () => {
      const config = getPlatformConfig('chatgpt');
      expect(config.name).toBe('chatgpt');
      expect(config.displayName).toBe('ChatGPT');
    });

    it('should return config for Gemini', () => {
      const config = getPlatformConfig('gemini');
      expect(config.name).toBe('gemini');
      expect(config.displayName).toBe('Gemini');
    });

    it('should return config for Grok', () => {
      const config = getPlatformConfig('grok');
      expect(config.name).toBe('grok');
      expect(config.displayName).toBe('Grok');
    });

    it('should have required selector fields', () => {
      const config = getPlatformConfig('claude');
      expect(config.selectors.inputField).toBeInstanceOf(Array);
      expect(config.selectors.submitButton).toBeInstanceOf(Array);
      expect(config.selectors.conversationContainer).toBeInstanceOf(Array);
      expect(config.selectors.messageElements).toBeInstanceOf(Array);
    });
  });

  describe('isSupportedPlatform', () => {
    it('should return true for supported platforms', () => {
      expect(isSupportedPlatform('https://claude.ai/chat/test')).toBe(true);
      expect(isSupportedPlatform('https://chatgpt.com/')).toBe(true);
      expect(isSupportedPlatform('https://gemini.google.com/')).toBe(true);
      expect(isSupportedPlatform('https://x.com/i/grok')).toBe(true);
    });

    it('should return false for unsupported platforms', () => {
      expect(isSupportedPlatform('https://example.com')).toBe(false);
      expect(isSupportedPlatform('https://facebook.com')).toBe(false);
    });
  });
});
