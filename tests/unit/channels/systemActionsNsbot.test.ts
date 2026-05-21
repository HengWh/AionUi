/**
 * @license
 * Copyright 2025 NutstoreBot (nutstorebot.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockProcessConfigGet = vi.hoisted(() => vi.fn());
const mockCreateConversation = vi.hoisted(() => vi.fn());
const mockCreateSessionWithConversation = vi.hoisted(() => vi.fn());
const mockGetSession = vi.hoisted(() => vi.fn());
const mockClearSession = vi.hoisted(() => vi.fn());
const mockCreateAgentSelectionKeyboard = vi.hoisted(() => vi.fn(() => ({ inline_keyboard: [] })));
const mockGetDetectedAgents = vi.hoisted(() => vi.fn(() => []));

vi.mock('@process/utils/initStorage', () => ({
  ProcessConfig: { get: mockProcessConfigGet },
}));

vi.mock('@/process/services/conversationServiceSingleton', () => ({
  conversationServiceSingleton: {
    createConversation: mockCreateConversation,
  },
}));

vi.mock('@process/channels/core/ChannelManager', () => ({
  getChannelManager: vi.fn(() => ({
    getSessionManager: () => ({
      getSession: mockGetSession,
      createSessionWithConversation: mockCreateSessionWithConversation,
      clearSession: mockClearSession,
    }),
  })),
}));

vi.mock('@process/channels/agent/ChannelMessageService', () => ({
  getChannelMessageService: vi.fn(() => ({
    clearContext: vi.fn(),
  })),
}));

vi.mock('@/process/task/workerTaskManagerSingleton', () => ({
  workerTaskManager: {
    kill: vi.fn(),
  },
}));

vi.mock('@process/channels/plugins/telegram/TelegramKeyboards', () => ({
  createAgentSelectionKeyboard: mockCreateAgentSelectionKeyboard,
  createHelpKeyboard: vi.fn(),
  createMainMenuKeyboard: vi.fn(() => ({ inline_keyboard: [] })),
  createSessionControlKeyboard: vi.fn(),
}));

vi.mock('@process/channels/plugins/lark/LarkCards', () => ({
  createAgentSelectionCard: vi.fn(),
  createFeaturesCard: vi.fn(),
  createHelpCard: vi.fn(),
  createMainMenuCard: vi.fn(),
  createPairingGuideCard: vi.fn(),
  createSessionStatusCard: vi.fn(),
  createSettingsCard: vi.fn(),
  createTipsCard: vi.fn(),
}));

vi.mock('@process/channels/plugins/dingtalk/DingTalkCards', () => ({
  createAgentSelectionCard: vi.fn(),
  createFeaturesCard: vi.fn(),
  createHelpCard: vi.fn(),
  createMainMenuCard: vi.fn(),
  createPairingGuideCard: vi.fn(),
  createSessionStatusCard: vi.fn(),
  createSettingsCard: vi.fn(),
  createTipsCard: vi.fn(),
}));

vi.mock('@process/agent/AgentRegistry', () => ({
  agentRegistry: {
    getDetectedAgents: mockGetDetectedAgents,
  },
}));

import { handleAgentShow, handleSessionNew } from '../../../src/process/channels/actions/SystemActions';

describe('SystemActions NSBot defaults', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockProcessConfigGet.mockResolvedValue(undefined);
    mockCreateConversation.mockResolvedValue({ id: 'conv-1' });
    mockCreateSessionWithConversation.mockResolvedValue({
      id: 'session-1',
      conversationId: 'conv-1',
      agentType: 'acp',
    });
    mockGetSession.mockReturnValue(null);
    mockGetDetectedAgents.mockReturnValue([
      {
        id: 'custom:nsbot',
        name: 'NSBot',
        kind: 'acp',
        available: true,
        backend: 'custom',
        customAgentId: 'nsbot',
      },
    ]);
  });

  it('handleSessionNew defaults channel conversation to custom/nsbot', async () => {
    const context = {
      platform: 'telegram',
      chatId: 'chat-1',
      channelUser: { id: 'user-1' },
    } as any;

    await handleSessionNew(context);

    expect(mockCreateConversation).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'acp',
        extra: expect.objectContaining({
          backend: 'custom',
          customAgentId: 'nsbot',
          agentName: 'NSBot',
        }),
      })
    );
  });

  it('handleAgentShow exposes only one selectable agent (NSBot/acp)', async () => {
    const context = {
      platform: 'telegram',
      chatId: 'chat-1',
      channelUser: { id: 'user-1' },
    } as any;

    await handleAgentShow(context);

    expect(mockCreateAgentSelectionKeyboard).toHaveBeenCalledTimes(1);
    const args = mockCreateAgentSelectionKeyboard.mock.calls[0];
    expect(args[0]).toEqual([{ type: 'acp', emoji: '🤖', name: 'NSBot' }]);
  });
});
