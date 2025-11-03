/**
 * Platform configurations for detection and interaction
 */

import type { Platform, PlatformConfig } from '@/types';

/**
 * Claude platform configuration
 */
const claudeConfig: PlatformConfig = {
  name: 'claude',
  urlPatterns: [
    /^https:\/\/claude\.ai\/chat\/.*/,
    /^https:\/\/claude\.ai\/project\/.*/,
  ],
  selectors: {
    inputField: [
      'div[contenteditable="true"][data-testid="chat-input"]',
      'div[contenteditable="true"].ProseMirror',
      'div[contenteditable="true"]',
      'textarea.chat-input',
    ],
    submitButton: [
      'button[aria-label="Send Message"]',
      'button[type="submit"]',
      'button.send-button',
    ],
    conversationContainer: [
      'div[data-testid="conversation"]',
      'div.conversation-container',
      'main',
    ],
    messageElements: [
      'div[data-testid="user-message"]',
      'div.user-message',
    ],
  },
  badgeColor: '#CC9B7A',
  displayName: 'Claude',
};

/**
 * ChatGPT platform configuration
 */
const chatgptConfig: PlatformConfig = {
  name: 'chatgpt',
  urlPatterns: [
    /^https:\/\/chat\.openai\.com\/.*/,
    /^https:\/\/chatgpt\.com\/.*/,
  ],
  selectors: {
    inputField: [
      '#prompt-textarea',
      'textarea[data-id="root"]',
      'div[contenteditable="true"]',
      'textarea',
    ],
    submitButton: [
      'button[data-testid="send-button"]',
      'button[aria-label="Send prompt"]',
      'button[type="submit"]',
    ],
    conversationContainer: [
      'div[role="presentation"]',
      'main',
      '.conversation',
    ],
    messageElements: [
      'div[data-message-author-role="user"]',
      '.user-message',
    ],
  },
  badgeColor: '#10A37F',
  displayName: 'ChatGPT',
};

/**
 * Gemini platform configuration
 */
const geminiConfig: PlatformConfig = {
  name: 'gemini',
  urlPatterns: [
    /^https:\/\/gemini\.google\.com\/.*/,
    /^https:\/\/gemini\.google\.com\/app\/.*/,
  ],
  selectors: {
    inputField: [
      'rich-textarea[aria-label*="prompt"]',
      'div[contenteditable="true"][role="textbox"]',
      'textarea[aria-label="Enter a prompt here"]',
      'div[contenteditable="true"]',
    ],
    submitButton: [
      'button[aria-label*="Send"]',
      'button[mattooltip*="Send"]',
      'button[type="submit"]',
    ],
    conversationContainer: [
      'div.conversation-container',
      'main',
    ],
    messageElements: [
      'message-content[message-author="user"]',
      '.user-query',
    ],
  },
  badgeColor: '#8E75FF',
  displayName: 'Gemini',
};

/**
 * Grok platform configuration
 */
const grokConfig: PlatformConfig = {
  name: 'grok',
  urlPatterns: [
    /^https:\/\/x\.com\/i\/grok.*/,
  ],
  selectors: {
    inputField: [
      'div[contenteditable="true"][data-testid="grok-input"]',
      'div[contenteditable="true"][role="textbox"]',
      'textarea[placeholder*="Ask"]',
      'div[contenteditable="true"]',
    ],
    submitButton: [
      'button[data-testid="grok-send"]',
      'button[aria-label="Send"]',
      'button[type="submit"]',
    ],
    conversationContainer: [
      'div[data-testid="grok-conversation"]',
      'main',
    ],
    messageElements: [
      'div[data-testid="grok-user-message"]',
      '.user-message',
    ],
  },
  badgeColor: '#1DA1F2',
  displayName: 'Grok',
};

/**
 * All platform configurations indexed by platform name
 */
export const PLATFORM_CONFIGS: Record<Platform, PlatformConfig> = {
  claude: claudeConfig,
  chatgpt: chatgptConfig,
  gemini: geminiConfig,
  grok: grokConfig,
};

/**
 * Array of all platform configs for iteration
 */
export const ALL_PLATFORMS = Object.values(PLATFORM_CONFIGS);
