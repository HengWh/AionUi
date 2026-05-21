/**
 * @license
 * Copyright 2025 NutstoreBot (nutstorebot.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGet = vi.hoisted(() => vi.fn());
const mockGetNsbotLaunchConfig = vi.hoisted(() => vi.fn());

vi.mock('@process/utils/initStorage', () => ({
  ProcessConfig: { get: mockGet },
}));

vi.mock('@process/agent/nsbotResolver', () => ({
  getNsbotLaunchConfig: mockGetNsbotLaunchConfig,
}));

vi.mock('@process/extensions', () => ({
  ExtensionRegistry: {
    getInstance: vi.fn(() => ({
      getAcpAdapters: vi.fn(() => []),
    })),
  },
}));

import AcpAgentManager from '../../src/process/task/AcpAgentManager';

function callResolveCustomAgentCliConfig(data: { customAgentId?: string; cliPath?: string }) {
  const proto = AcpAgentManager.prototype as unknown as {
    resolveCustomAgentCliConfig: (input: { customAgentId?: string; cliPath?: string }) => Promise<{
      cliPath?: string;
      customArgs?: string[];
      customEnv?: Record<string, string>;
    }>;
  };
  return proto.resolveCustomAgentCliConfig.call({}, data);
}

describe('AcpAgentManager custom agent CLI config resolution', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('uses built-in NSBot launch config when customAgentId is nsbot', async () => {
    mockGetNsbotLaunchConfig.mockReturnValue({
      cliPath: '/tmp/nsbot',
      acpArgs: ['--acp'],
      env: {
        NSBOT_DB_PATH: '/tmp/acp.sqlite',
        NSBOT_AGENT_TYPE: 'pi',
        NSBOT_DEBUG: 'false',
      },
    });

    const result = await callResolveCustomAgentCliConfig({ customAgentId: 'nsbot' });

    expect(result).toEqual({
      cliPath: '/tmp/nsbot',
      customArgs: ['--acp'],
      customEnv: {
        NSBOT_DB_PATH: '/tmp/acp.sqlite',
        NSBOT_AGENT_TYPE: 'pi',
        NSBOT_DEBUG: 'false',
      },
    });
    expect(mockGet).not.toHaveBeenCalledWith('assistants');
    expect(mockGet).not.toHaveBeenCalledWith('acp.customAgents');
  });

  it('reads regular custom agent launch settings from acp.customAgents', async () => {
    mockGetNsbotLaunchConfig.mockReturnValue(null);
    mockGet.mockImplementation(async (key: string) => {
      if (key === 'acp.customAgents') {
        return [
          {
            id: 'custom-agent-1',
            name: 'Custom Agent',
            defaultCliPath: '/tmp/custom-agent',
            acpArgs: ['--stdio'],
            env: { FOO: 'bar' },
          },
        ];
      }
      if (key === 'assistants') return [];
      return undefined;
    });

    const result = await callResolveCustomAgentCliConfig({ customAgentId: 'custom-agent-1' });

    expect(result).toEqual({
      cliPath: '/tmp/custom-agent',
      customArgs: ['--stdio'],
      customEnv: { FOO: 'bar' },
    });
  });

  it('falls back to assistants for historical custom agent records', async () => {
    mockGetNsbotLaunchConfig.mockReturnValue(null);
    mockGet.mockImplementation(async (key: string) => {
      if (key === 'acp.customAgents') return [];
      if (key === 'assistants') {
        return [
          {
            id: 'legacy-custom',
            name: 'Legacy Custom',
            defaultCliPath: '/tmp/legacy-custom',
            acpArgs: ['--acp'],
            env: { LEGACY: '1' },
          },
        ];
      }
      return undefined;
    });

    const result = await callResolveCustomAgentCliConfig({ customAgentId: 'legacy-custom' });

    expect(result).toEqual({
      cliPath: '/tmp/legacy-custom',
      customArgs: ['--acp'],
      customEnv: { LEGACY: '1' },
    });
  });
});
