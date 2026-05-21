/**
 * @license
 * Copyright 2025 NutstoreBot (nutstorebot.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { ipcBridge } from '@/common';
import { ConfigStorage } from '@/common/config/storage';
import { NSBOT_BACKEND, NSBOT_ONLY_MODE } from '@/common/config/nsbot';
import type { AcpBackendConfig } from '../types';
import { DETECTED_AGENTS_SWR_KEY } from '@/renderer/utils/model/agentTypes';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { mutate } from 'swr';

type UseCustomAgentsLoaderOptions = {
  availableCustomAgentIds: Set<string>;
};

type UseCustomAgentsLoaderResult = {
  customAgents: AcpBackendConfig[];
  customAgentAvatarMap: Map<string, string | undefined>;
  refreshCustomAgents: () => Promise<void>;
};

/**
 * Hook that loads custom agents from ConfigStorage and ipcBridge.
 * Handles both user-created custom agents and extension-contributed assistants.
 */
export const useCustomAgentsLoader = ({
  availableCustomAgentIds,
}: UseCustomAgentsLoaderOptions): UseCustomAgentsLoaderResult => {
  const [customAgents, setCustomAgents] = useState<AcpBackendConfig[]>([]);

  const customAgentAvatarMap = useMemo(() => {
    return new Map(customAgents.map((agent) => [agent.id, agent.avatar]));
  }, [customAgents]);

  const loadCustomAgents = useCallback(async () => {
    try {
      const [presetAssistants, userCustomAgents, extAssistants] = await Promise.all([
        ConfigStorage.get('assistants'),
        ConfigStorage.get('acp.customAgents'),
        ipcBridge.extensions.getAssistants.invoke().catch(() => [] as Record<string, unknown>[]),
      ]);
      const enabledPresetAssistants: AcpBackendConfig[] = [];
      for (const assistant of (presetAssistants || []) as AcpBackendConfig[]) {
        if (!assistant.isPreset || assistant.enabled === false) continue;
        if (NSBOT_ONLY_MODE && assistant.presetAgentType !== NSBOT_BACKEND) {
          enabledPresetAssistants.push({ ...assistant, presetAgentType: NSBOT_BACKEND });
          continue;
        }
        enabledPresetAssistants.push(assistant);
      }
      const list: AcpBackendConfig[] = [
        ...enabledPresetAssistants,
        ...((userCustomAgents || []) as AcpBackendConfig[]).filter((a) => availableCustomAgentIds.has(a.id)),
      ];
      for (const ext of extAssistants) {
        const id = typeof ext.id === 'string' ? ext.id : '';
        if (!id || list.some((a) => a.id === id)) continue;
        list.push({
          id,
          name: typeof ext.name === 'string' ? ext.name : id,
          nameI18n: ext.nameI18n as Record<string, string> | undefined,
          avatar: typeof ext.avatar === 'string' ? ext.avatar : undefined,
          isPreset: true,
          enabled: true,
          presetAgentType: NSBOT_ONLY_MODE
            ? NSBOT_BACKEND
            : typeof ext.presetAgentType === 'string'
              ? ext.presetAgentType
              : undefined,
          context: typeof ext.context === 'string' ? ext.context : undefined,
          contextI18n: ext.contextI18n as Record<string, string> | undefined,
          enabledSkills: Array.isArray(ext.enabledSkills) ? (ext.enabledSkills as string[]) : undefined,
          prompts: Array.isArray(ext.prompts) ? (ext.prompts as string[]) : undefined,
          promptsI18n: ext.promptsI18n as Record<string, string[]> | undefined,
        } as AcpBackendConfig);
      }
      setCustomAgents(list);
    } catch (error) {
      console.error('Failed to load custom agents:', error);
    }
  }, [availableCustomAgentIds]);

  // Initial load
  useEffect(() => {
    void loadCustomAgents();
  }, [loadCustomAgents]);

  const refreshCustomAgents = useCallback(async () => {
    try {
      await ipcBridge.acpConversation.refreshCustomAgents.invoke();
      await mutate(DETECTED_AGENTS_SWR_KEY);
    } catch (error) {
      console.error('Failed to refresh custom agents:', error);
    }
    // Re-read ConfigStorage so UI reflects any changes (e.g. presetAgentType switch)
    await loadCustomAgents();
  }, [loadCustomAgents]);

  useEffect(() => {
    void refreshCustomAgents();
  }, [refreshCustomAgents]);

  return {
    customAgents,
    customAgentAvatarMap,
    refreshCustomAgents,
  };
};
