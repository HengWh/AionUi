import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockDetectBuiltinAgents = vi.fn(async () => []);
const mockDetectExtensionAgents = vi.fn(async () => []);
const mockDetectCustomAgents = vi.fn(async () => []);
const mockClearEnvCache = vi.fn();
const mockIsCliAvailable = vi.fn(() => false);

vi.mock('@process/agent/acp/AcpDetector', () => ({
  acpDetector: {
    detectBuiltinAgents: (...args: unknown[]) => mockDetectBuiltinAgents(...args),
    detectExtensionAgents: (...args: unknown[]) => mockDetectExtensionAgents(...args),
    detectCustomAgents: (...args: unknown[]) => mockDetectCustomAgents(...args),
    clearEnvCache: (...args: unknown[]) => mockClearEnvCache(...args),
    isCliAvailable: (...args: unknown[]) => mockIsCliAvailable(...args),
  },
}));

vi.mock('@process/services/database', () => ({
  getDatabase: vi.fn().mockResolvedValue({ getRemoteAgents: vi.fn(() => []) }),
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

describe('AgentRegistry (NSBot only)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDetectBuiltinAgents.mockResolvedValue([]);
    mockDetectExtensionAgents.mockResolvedValue([]);
    mockDetectCustomAgents.mockResolvedValue([]);
  });

  it('returns NSBot as the only detected agent by default', async () => {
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

  it('still returns only NSBot when builtin/extension/custom detectors return other agents', async () => {
    mockDetectBuiltinAgents.mockResolvedValue([
      { id: 'claude', name: 'Claude', kind: 'acp', available: true, backend: 'claude', cliPath: 'claude' },
    ]);
    mockDetectExtensionAgents.mockResolvedValue([
      { id: 'qwen', name: 'Qwen', kind: 'acp', available: true, backend: 'qwen', cliPath: 'qwen' },
    ]);
    mockDetectCustomAgents.mockResolvedValue([
      {
        id: 'custom:other',
        name: 'Other',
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
});
