/**
 * Base content script class with common functionality
 */

import { v4 as uuidv4 } from 'uuid';
import type { CapturedPrompt, PlatformConfig, CaptureMethod } from '@/types';
import { logger } from '@/utils/logger';
import { withErrorBoundary } from '@/utils/error-boundary';
import { queryElement, getInputValue, debounce } from '@/utils/dom-helpers';

export abstract class BaseContentScript {
  protected config: PlatformConfig;
  protected inputElement: Element | null = null;
  protected submitButton: Element | null = null;
  protected isCapturing = false;
  protected observer: MutationObserver | null = null;

  constructor(config: PlatformConfig) {
    this.config = config;
    logger.info(`Initializing content script for ${config.displayName}`);
  }

  /**
   * Initialize the content script
   */
  async initialize(): Promise<void> {
    await this.detectElements();
    this.setupEventListeners();
    this.setupMutationObserver();
    this.notifyPlatformDetected();

    logger.info(`${this.config.displayName} content script initialized`);
  }

  /**
   * Detect input and submit elements
   */
  protected async detectElements(): Promise<void> {
    this.inputElement = queryElement(this.config.selectors.inputField);
    this.submitButton = queryElement(this.config.selectors.submitButton);

    if (!this.inputElement) {
      logger.warn(`Input element not found for ${this.config.displayName}`);
    }

    if (!this.submitButton) {
      logger.warn(`Submit button not found for ${this.config.displayName}`);
    }
  }

  /**
   * Setup event listeners for capturing prompts
   */
  protected setupEventListeners(): void {
    // Listen for form submissions
    if (this.submitButton) {
      this.submitButton.addEventListener('click', this.handleSubmit.bind(this));
    }

    // Listen for Enter key in input field
    if (this.inputElement) {
      this.inputElement.addEventListener('keydown', this.handleKeyDown.bind(this));
    }

    // Listen for Ctrl+Enter shortcut
    document.addEventListener('keydown', this.handleShortcut.bind(this));

    logger.debug('Event listeners setup complete');
  }

  /**
   * Setup MutationObserver for dynamic content
   */
  protected setupMutationObserver(): void {
    this.observer = new MutationObserver(
      debounce(() => {
        // Re-detect elements if they were lost
        if (!this.inputElement || !this.submitButton) {
          void this.detectElements();
        }
      }, 1000)
    );

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    logger.debug('MutationObserver setup complete');
  }

  /**
   * Handle submit button click
   */
  protected handleSubmit = withErrorBoundary(
    async (_event: Event): Promise<void> => {
      await this.capturePrompt('submit');
    },
    undefined,
    'handleSubmit'
  );

  /**
   * Handle keydown events in input field
   */
  protected handleKeyDown = withErrorBoundary(
    async (event: Event): Promise<void> => {
      const keyEvent = event as KeyboardEvent;

      // Capture on Enter (without Shift, which is for newlines)
      if (keyEvent.key === 'Enter' && !keyEvent.shiftKey) {
        // Small delay to ensure the form processes the input
        setTimeout(() => {
          void this.capturePrompt('submit');
        }, 100);
      }
    },
    undefined,
    'handleKeyDown'
  );

  /**
   * Handle keyboard shortcuts
   */
  protected handleShortcut = withErrorBoundary(
    async (event: KeyboardEvent): Promise<void> => {
      // Ctrl+Enter or Cmd+Enter
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        await this.capturePrompt('shortcut');
      }
    },
    undefined,
    'handleShortcut'
  );

  /**
   * Capture the current prompt
   */
  protected async capturePrompt(method: CaptureMethod): Promise<void> {
    if (this.isCapturing) {
      logger.debug('Already capturing, skipping');
      return;
    }

    this.isCapturing = true;

    try {
      // Re-detect input element in case it changed
      if (!this.inputElement) {
        await this.detectElements();
      }

      if (!this.inputElement) {
        logger.warn('Cannot capture: input element not found');
        return;
      }

      const content = getInputValue(this.inputElement).trim();

      if (!content) {
        logger.debug('Empty prompt, not capturing');
        return;
      }

      const prompt: CapturedPrompt = {
        id: uuidv4(),
        content,
        platform: this.config.name,
        timestamp: new Date().toISOString(),
        url: window.location.href,
        captureMethod: method,
      };

      // Send to background script for storage
      await this.sendPromptToBackground(prompt);

      logger.info(`Captured prompt (${method}): ${content.substring(0, 50)}...`);
    } catch (error) {
      logger.error('Failed to capture prompt:', error);
    } finally {
      // Reset capture flag after a short delay
      setTimeout(() => {
        this.isCapturing = false;
      }, 500);
    }
  }

  /**
   * Send captured prompt to background script
   */
  protected async sendPromptToBackground(prompt: CapturedPrompt): Promise<void> {
    try {
      await chrome.runtime.sendMessage({
        type: 'PROMPT_CAPTURED',
        prompt,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      logger.error('Failed to send prompt to background:', error);
    }
  }

  /**
   * Notify background script that platform was detected
   */
  protected notifyPlatformDetected(): void {
    chrome.runtime.sendMessage({
      type: 'PLATFORM_DETECTED',
      platform: this.config.name,
      url: window.location.href,
      timestamp: new Date().toISOString(),
    }).catch((error) => {
      logger.error('Failed to notify platform detection:', error);
    });
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    if (this.observer) {
      this.observer.disconnect();
    }

    if (this.submitButton) {
      this.submitButton.removeEventListener('click', this.handleSubmit);
    }

    if (this.inputElement) {
      this.inputElement.removeEventListener('keydown', this.handleKeyDown);
    }

    document.removeEventListener('keydown', this.handleShortcut);

    logger.info(`${this.config.displayName} content script cleaned up`);
  }
}
