/**
 * @license
 * Copyright 2025 NutstoreBot (nutstorebot.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockDetectBuiltinAgents = vi.fn(async () => []);
const mockDetectExtensionAgents = vi.fn(async () => []);
const mockDetectCustomAgents = vi.fn(async () => []);
const mockIsCliAvailable = vi.fn(() => false);
const mockGetRemoteAgents = vi.fn(() => []);

vi.mock('@process/agent/acp/AcpDetector', () => ({
  acpDetector: {
    detectBuiltinAgents: (...args: unknown[]) => mockDetectBuiltinAgents(...args),
    detectExtensionAgents: (...args: unknown[]) => mockDetectExtensionAgents(...args),
    detectCustomAgents: (...args: unknown[]) => mockDetectCustomAgents(...args),
    clearEnvCache: vi.fn(),
    isCliAvailable: (...args: unknown[]) => mockIsCliAvailable(...args),
  },
}));

vi.mock('@process/services/database', () => ({
  getDatabase: vi.fn().mockResolvedValue({
    getRemoteAgents: (...args: unknown[]) => mockGetRemoteAgents(...args),
  }),
}));

vi.mock('@process/agent/nsbotResolver', () => ({
  getNsbotLaunchConfig: vi.fn(() => ({
    cliPath: '/tmp/nsbot',
    acpArgs: ['--acp'],
    env: {},
  })),
}));

async function createFreshRegistry() {
  vi.resetModules();
  const mod = await import('@process/agent/AgentRegistry');
  return mod.agentRegistry;
}

describe('AgentRegistry.deduplicate (NSBot-only mode)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDetectBuiltinAgents.mockResolvedValue([]);
    mockDetectExtensionAgents.mockResolvedValue([]);
    mockDetectCustomAgents.mockResolvedValue([]);
    mockGetRemoteAgents.mockReturnValue([]);
  });

  it('keeps only NSBot even when duplicate custom backends exist', async () => {
    mockDetectCustomAgents.mockResolvedValue([
      {
        id: 'custom:nsbot',
        name: 'Custom NSBot',
        kind: 'acp',
        available: true,
        backend: 'custom',
        customAgentId: 'nsbot',
        cliPath: '/tmp/custom-nsbot',
      },
      {
        id: 'custom:other',
        name: 'Other Custom',
        kind: 'acp',
        available: true,
        backend: 'custom',
        customAgentId: 'other',
        cliPath: '/tmp/other',
      },
    ]);

    const registry = await createFreshRegistry();
    await registry.initialize();
    const agents = registry.getDetectedAgents();

    expect(agents).toHaveLength(1);
    expect(agents[0]).toMatchObject({
      backend: 'custom',
      customAgentId: 'nsbot',
      name: 'NSBot',
    });
  });

  it('refreshAll still keeps only NSBot', async () => {
    mockDetectBuiltinAgents.mockResolvedValue([
      { id: 'claude', name: 'Claude', kind: 'acp', available: true, backend: 'claude', cliPath: 'claude' },
    ]);

    const registry = await createFreshRegistry();
    await registry.initialize();
    await registry.refreshAll();

    const agents = registry.getDetectedAgents();
    expect(agents).toHaveLength(1);
    expect(agents[0]).toMatchObject({
      backend: 'custom',
      customAgentId: 'nsbot',
      name: 'NSBot',
    });
  });
});
