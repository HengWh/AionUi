/**
 * @license
 * Copyright 2025 NutstoreBot (nutstorebot.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import LocalAgents from '../../src/renderer/pages/settings/AgentSettings/LocalAgents';

const mockGetAvailableAgents = vi.hoisted(() => vi.fn());

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('../../src/common', () => ({
  ipcBridge: {
    acpConversation: {
      getAvailableAgents: { invoke: mockGetAvailableAgents },
    },
  },
}));

vi.mock('swr', () => ({
  default: vi.fn((_key: string, fetcher: () => Promise<unknown>) => {
    void fetcher();
    return { data: [{ backend: 'custom', name: 'NSBot', customAgentId: 'nsbot' }] };
  }),
}));

describe('LocalAgents (NSBot only)', () => {
  it('renders only NSBot in detected agents area', () => {
    mockGetAvailableAgents.mockResolvedValue({
      success: true,
      data: [{ backend: 'custom', name: 'NSBot', customAgentId: 'nsbot' }],
    });

    render(<LocalAgents />);

    expect(screen.getAllByText('settings.agentManagement.detected').length).toBeGreaterThan(0);
    expect(screen.getByText('NSBot')).toBeTruthy();
    expect(screen.queryByText('Gemini CLI')).toBeNull();
    expect(screen.queryByText('Aion CLI')).toBeNull();
  });
});
