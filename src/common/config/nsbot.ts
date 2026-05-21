/**
 * @license
 * Copyright 2025 NutstoreBot (nutstorebot.com)
 * SPDX-License-Identifier: Apache-2.0
 */

export const NSBOT_ONLY_MODE = true;
export const NSBOT_CUSTOM_AGENT_ID = 'nsbot';
export const NSBOT_AGENT_NAME = 'NSBot';
export const NSBOT_BACKEND = 'custom';
export const NSBOT_ACP_ARGS = ['--acp'] as const;
export const NSBOT_AGENT_TYPE = 'pi';
export const NSBOT_DEBUG = 'false';
export const NSBOT_LOGIN_WITH_NUTSTORE = '1';
export const NSBOT_AUTH_METHOD_ID = 'LOGIN_WITH_NUTSTORE';
export const NSBOT_LLM_GATEWAY_BASE_URL = 'https://llm-gateway-demo.jianguoyun.net.cn';
export const NSBOT_DB_RELATIVE_PATH = '.nsbot/acp.sqlite';

export function isNsbotCustomAgent(customAgentId?: string): boolean {
  return customAgentId === NSBOT_CUSTOM_AGENT_ID;
}
