/**
 * Vitest setup file
 */

import { vi } from 'vitest';

// Mock Chrome API
const chromeMock = {
  runtime: {
    sendMessage: vi.fn(),
    onMessage: {
      addListener: vi.fn(),
    },
    onInstalled: {
      addListener: vi.fn(),
    },
    getManifest: vi.fn(() => ({
      version: '0.1.0',
      name: 'Halleys - AI Prompt Manager',
    })),
  },
  storage: {
    local: {
      get: vi.fn(),
      set: vi.fn(),
      remove: vi.fn(),
      clear: vi.fn(),
      getBytesInUse: vi.fn(() => Promise.resolve(0)),
    },
    sync: {
      get: vi.fn(),
      set: vi.fn(),
      remove: vi.fn(),
      clear: vi.fn(),
    },
  },
  tabs: {
    onUpdated: {
      addListener: vi.fn(),
    },
    onActivated: {
      addListener: vi.fn(),
    },
    get: vi.fn(),
  },
  action: {
    setBadgeText: vi.fn(),
    setBadgeBackgroundColor: vi.fn(),
  },
};

// @ts-expect-error - Mocking chrome global
global.chrome = chromeMock;

// Mock IndexedDB if needed
if (typeof indexedDB === 'undefined') {
  // @ts-expect-error - Basic IndexedDB mock
  global.indexedDB = {
    open: vi.fn(),
    deleteDatabase: vi.fn(),
  };
}
