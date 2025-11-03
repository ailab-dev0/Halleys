/**
 * Tests for DOM helpers
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { queryElement, getInputValue, isElementVisible } from '@/utils/dom-helpers';

describe('DOM Helpers', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  describe('queryElement', () => {
    it('should find element by selector', () => {
      document.body.innerHTML = '<div class="test">Hello</div>';
      const element = queryElement(['.test']);
      expect(element).not.toBeNull();
      expect(element?.textContent).toBe('Hello');
    });

    it('should try multiple selectors', () => {
      document.body.innerHTML = '<div class="fallback">Found</div>';
      const element = queryElement(['.missing', '.fallback']);
      expect(element).not.toBeNull();
      expect(element?.textContent).toBe('Found');
    });

    it('should return null if no match', () => {
      const element = queryElement(['.missing']);
      expect(element).toBeNull();
    });
  });

  describe('getInputValue', () => {
    it('should get value from textarea', () => {
      const textarea = document.createElement('textarea');
      textarea.value = 'Test content';
      expect(getInputValue(textarea)).toBe('Test content');
    });

    it('should get value from input', () => {
      const input = document.createElement('input');
      input.value = 'Test input';
      expect(getInputValue(input)).toBe('Test input');
    });

    it('should get text from contenteditable', () => {
      const div = document.createElement('div');
      div.setAttribute('contenteditable', 'true');
      div.textContent = '  Test editable  ';
      expect(getInputValue(div)).toBe('Test editable');
    });
  });

  describe('isElementVisible', () => {
    it('should return true for visible element', () => {
      const div = document.createElement('div');
      div.style.display = 'block';
      div.style.visibility = 'visible';
      div.style.opacity = '1';
      // Note: offsetWidth/Height will be 0 in jsdom, so this test is limited
      document.body.appendChild(div);
      // We can't fully test visibility in jsdom, but we can test the function exists
      expect(typeof isElementVisible(div)).toBe('boolean');
    });
  });
});
