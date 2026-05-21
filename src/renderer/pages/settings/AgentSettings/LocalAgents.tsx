/**
 * @license
 * Copyright 2025 NutstoreBot (nutstorebot.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { ipcBridge } from '@/common';
import { Typography } from '@arco-design/web-react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import AgentCard from './AgentCard';
import { NSBOT_AGENT_NAME, NSBOT_BACKEND, NSBOT_CUSTOM_AGENT_ID } from '@/common/config/nsbot';

const LocalAgents: React.FC = () => {
  const { t } = useTranslation();

  const { data: detectedAgents } = useSWR('acp.agents.available.settings', async () => {
    const result = await ipcBridge.acpConversation.getAvailableAgents.invoke();
    if (!result.success || !result.data) return [];
    return result.data.filter(
      (agent) => agent.backend === NSBOT_BACKEND && agent.customAgentId === NSBOT_CUSTOM_AGENT_ID
    );
  });

  const nsbotAgent = detectedAgents?.[0] || {
    backend: NSBOT_BACKEND,
    name: NSBOT_AGENT_NAME,
    customAgentId: NSBOT_CUSTOM_AGENT_ID,
  };

  return (
    <div className='flex flex-col gap-8px py-16px'>
      <div className='px-16px text-12px text-t-secondary'>{t('settings.agentManagement.localAgentsDescription')}</div>

      <div className='px-16px mt-8px'>
        <Typography.Text className='text-12px font-medium text-t-secondary mb-4px block'>
          {t('settings.agentManagement.detected')}
        </Typography.Text>
      </div>

      <div className='grid grid-cols-2 gap-10px px-16px md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'>
        <AgentCard type='detected' agent={nsbotAgent} settingsDisabled variant='grid' />
      </div>
    </div>
  );
};

export default LocalAgents;
