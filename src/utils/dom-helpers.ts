/**
 * DOM manipulation and query helpers
 */

import { logger } from './logger';

/**
 * Safely query selector with multiple fallback selectors
 */
export function queryElement<T extends Element = Element>(
  selectors: string[],
  root: Document | Element = document
): T | null {
  for (const selector of selectors) {
    try {
      const element = root.querySelector<T>(selector);
      if (element) {
        logger.debug(`Found element with selector: ${selector}`);
        return element;
      }
    } catch (error) {
      logger.warn(`Invalid selector: ${selector}`, error);
    }
  }

  logger.debug(`No element found for selectors:`, selectors);
  return null;
}

/**
 * Safely query all elements with multiple fallback selectors
 */
export function queryElements<T extends Element = Element>(
  selectors: string[],
  root: Document | Element = document
): T[] {
  for (const selector of selectors) {
    try {
      const elements = Array.from(root.querySelectorAll<T>(selector));
      if (elements.length > 0) {
        logger.debug(`Found ${elements.length} elements with selector: ${selector}`);
        return elements;
      }
    } catch (error) {
      logger.warn(`Invalid selector: ${selector}`, error);
    }
  }

  logger.debug(`No elements found for selectors:`, selectors);
  return [];
}

/**
 * Get text content from contenteditable or textarea element
 */
export function getInputValue(element: Element): string {
  if (element instanceof HTMLTextAreaElement || element instanceof HTMLInputElement) {
    return element.value;
  }

  if (element.hasAttribute('contenteditable')) {
    return element.textContent?.trim() || '';
  }

  return '';
}

/**
 * Wait for an element to appear in the DOM
 */
export function waitForElement<T extends Element = Element>(
  selectors: string[],
  timeout = 5000,
  root: Document | Element = document
): Promise<T | null> {
  return new Promise((resolve) => {
    const element = queryElement<T>(selectors, root);
    if (element) {
      resolve(element);
      return;
    }

    const observer = new MutationObserver(() => {
      const element = queryElement<T>(selectors, root);
      if (element) {
        observer.disconnect();
        resolve(element);
      }
    });

    observer.observe(root instanceof Document ? root.body : root, {
      childList: true,
      subtree: true,
    });

    setTimeout(() => {
      observer.disconnect();
      resolve(null);
    }, timeout);
  });
}

/**
 * Check if element is visible
 */
export function isElementVisible(element: Element): boolean {
  if (!(element instanceof HTMLElement)) return false;

  const style = window.getComputedStyle(element);
  return (
    style.display !== 'none' &&
    style.visibility !== 'hidden' &&
    style.opacity !== '0' &&
    element.offsetWidth > 0 &&
    element.offsetHeight > 0
  );
}

/**
 * Debounce function
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;

  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

/**
 * Throttle function
 */
export function throttle<T extends (...args: unknown[]) => unknown>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;

  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}
