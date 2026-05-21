/**
 * @license
 * Copyright 2025 NutstoreBot (nutstorebot.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { accessSync, constants, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {
  NSBOT_ACP_ARGS,
  NSBOT_AGENT_TYPE,
  NSBOT_DB_RELATIVE_PATH,
  NSBOT_DEBUG,
  NSBOT_LOGIN_WITH_NUTSTORE,
  NSBOT_LLM_GATEWAY_BASE_URL,
} from '@/common/config/nsbot';

export type NsbotLaunchConfig = {
  cliPath: string;
  acpArgs: string[];
  env: Record<string, string>;
};

function isExecutable(filePath: string): boolean {
  try {
    if (!existsSync(filePath)) return false;
    accessSync(filePath, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

function findNsbotOnPath(): string | null {
  try {
    const cmd = process.platform === 'win32' ? 'where nsbot' : 'which nsbot';
    const output = execSync(cmd, { encoding: 'utf-8', timeout: 3000 }).trim();
    const first = output.split(/\r?\n/).find(Boolean)?.trim();
    if (first && isExecutable(first)) return first;
  } catch {
    // ignore
  }
  return null;
}

function getNsbotBinaryName(): string {
  return process.platform === 'win32' ? 'nsbot.exe' : 'nsbot';
}

function getCandidatePaths(): string[] {
  const runtimeKey = `${process.platform}-${process.arch}`;
  const binaryName = getNsbotBinaryName();
  const resourcesPath = (process as NodeJS.Process & { resourcesPath?: string }).resourcesPath;
  const candidates: Array<string | null | undefined> = [
    resourcesPath ? path.join(resourcesPath, 'bundled-nsbot', runtimeKey, binaryName) : null,
    path.resolve(process.cwd(), 'resources', 'bundled-nsbot', runtimeKey, binaryName),
    path.resolve(process.cwd(), 'bin', binaryName),
    path.resolve(process.cwd(), 'bin', `nsbot-${runtimeKey}`),
    path.resolve(process.cwd(), `nsbot-${runtimeKey}`, 'bin', binaryName),
    path.resolve(process.cwd(), `nsbot-${runtimeKey}`, binaryName),
  ];

  return Array.from(new Set(candidates.filter((candidate): candidate is string => Boolean(candidate))));
}

export function resolveNsbotCliPath(): string | null {
  for (const candidate of getCandidatePaths()) {
    if (isExecutable(candidate)) {
      return candidate;
    }
  }

  return findNsbotOnPath();
}

export function getNsbotLaunchConfig(): NsbotLaunchConfig | null {
  const cliPath = resolveNsbotCliPath();
  if (!cliPath) return null;

  return {
    cliPath,
    acpArgs: [...NSBOT_ACP_ARGS],
    env: {
      NSBOT_DB_PATH: path.join(os.homedir(), NSBOT_DB_RELATIVE_PATH),
      NSBOT_AGENT_TYPE: NSBOT_AGENT_TYPE,
      NSBOT_DEBUG: NSBOT_DEBUG,
      // NSBot only supports browser OAuth via Nutstore login.
      LOGIN_WITH_NUTSTORE: NSBOT_LOGIN_WITH_NUTSTORE,
      // Test-stage gateway endpoint for Nutstore browser auth flow.
      LLM_GATEWAY_BASE_URL: NSBOT_LLM_GATEWAY_BASE_URL,
    },
  };
}
