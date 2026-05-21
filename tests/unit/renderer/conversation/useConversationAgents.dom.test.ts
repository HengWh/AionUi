/**
 * @license
 * Copyright 2025 NutstoreBot (nutstorebot.com)
 * SPDX-License-Identifier: Apache-2.0
 */

// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useConversationAgents } from '../../../../src/renderer/pages/conversation/hooks/useConversationAgents';

const swrData = vi.hoisted(() => ({
  store: new Map<string, unknown>(),
  reset() {
    this.store.clear();
  },
}));

vi.mock('swr', () => ({
  default: (key: string) => ({
    data: swrData.store.get(key),
    isLoading: false,
    error: undefined,
    mutate: vi.fn(),
  }),
  mutate: vi.fn(),
}));

vi.mock('../../../../src/common', () => ({
  ipcBridge: {
    acpConversation: {
      getAvailableAgents: { invoke: vi.fn() },
    },
  },
}));

vi.mock('../../../../src/common/config/storage', () => ({
  ConfigStorage: { get: vi.fn() },
}));

describe('useConversationAgents (NSBot-only mode)', () => {
  beforeEach(() => {
    swrData.reset();
  });

  it('returns CLI agents and suppresses preset assistants', () => {
    swrData.store.set('agents.detected', [{ backend: 'custom', name: 'NSBot', customAgentId: 'nsbot' }]);
    swrData.store.set('assistants.presets', [
      { id: 'preset-1', name: 'Preset', isPreset: true, enabled: true, presetAgentType: 'claude' },
    ]);

    const { result } = renderHook(() => useConversationAgents());

    expect(result.current.cliAgents).toEqual([{ backend: 'custom', name: 'NSBot', customAgentId: 'nsbot' }]);
    expect(result.current.presetAssistants).toEqual([]);
  });
});
