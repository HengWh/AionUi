/**
 * @license
 * Copyright 2025 NutstoreBot (nutstorebot.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { chmodSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockExecSync = vi.hoisted(() => vi.fn());

vi.mock('node:child_process', async () => {
  const actual = await vi.importActual<typeof import('node:child_process')>('node:child_process');
  return {
    ...actual,
    execSync: mockExecSync,
  };
});

import { getNsbotLaunchConfig, resolveNsbotCliPath } from '@process/agent/nsbotResolver';

function getBinaryName(): string {
  return process.platform === 'win32' ? 'nsbot.exe' : 'nsbot';
}

function createExecutable(filePath: string): void {
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, '#!/bin/sh\nexit 0\n', 'utf-8');
  chmodSync(filePath, 0o755);
}

function setResourcesPath(resourcesPath: string | undefined): void {
  Object.defineProperty(process, 'resourcesPath', {
    value: resourcesPath,
    configurable: true,
    writable: true,
  });
}

describe('nsbotResolver', () => {
  const originalResourcesPath = process.resourcesPath;
  let tempRoots: string[] = [];

  beforeEach(() => {
    tempRoots = [];
    mockExecSync.mockImplementation(() => {
      throw new Error('nsbot not found on PATH');
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    setResourcesPath(originalResourcesPath);
    for (const tempRoot of tempRoots) {
      rmSync(tempRoot, { recursive: true, force: true });
    }
    tempRoots = [];
  });

  function makeTempRoot(): string {
    const tempRoot = path.join(os.tmpdir(), `nutstorebot-nsbot-${randomUUID()}`);
    mkdirSync(tempRoot, { recursive: true });
    tempRoots.push(tempRoot);
    return tempRoot;
  }

  it('prefers the packaged bundled binary when it is available', () => {
    const runtimeKey = `${process.platform}-${process.arch}`;
    const packagedRoot = makeTempRoot();
    const devRoot = makeTempRoot();
    const packagedNsbot = path.join(packagedRoot, 'bundled-nsbot', runtimeKey, getBinaryName());
    const devNsbot = path.join(devRoot, 'resources', 'bundled-nsbot', runtimeKey, getBinaryName());
    createExecutable(packagedNsbot);
    createExecutable(devNsbot);
    setResourcesPath(packagedRoot);
    vi.spyOn(process, 'cwd').mockReturnValue(devRoot);

    expect(resolveNsbotCliPath()).toBe(packagedNsbot);
  });

  it('resolves the repository bundled binary in development mode', () => {
    const runtimeKey = `${process.platform}-${process.arch}`;
    const devRoot = makeTempRoot();
    const devNsbot = path.join(devRoot, 'resources', 'bundled-nsbot', runtimeKey, getBinaryName());
    createExecutable(devNsbot);
    setResourcesPath(undefined);
    vi.spyOn(process, 'cwd').mockReturnValue(devRoot);

    expect(resolveNsbotCliPath()).toBe(devNsbot);
  });

  it('resolves an extracted nsbot platform archive in development mode', () => {
    const runtimeKey = `${process.platform}-${process.arch}`;
    const devRoot = makeTempRoot();
    const archiveNsbot = path.join(devRoot, `nsbot-${runtimeKey}`, 'bin', getBinaryName());
    createExecutable(archiveNsbot);
    setResourcesPath(undefined);
    vi.spyOn(process, 'cwd').mockReturnValue(devRoot);

    expect(resolveNsbotCliPath()).toBe(archiveNsbot);
  });

  it('returns null when no bundled binary exists and PATH lookup fails', () => {
    const devRoot = makeTempRoot();
    setResourcesPath(undefined);
    vi.spyOn(process, 'cwd').mockReturnValue(devRoot);

    expect(resolveNsbotCliPath()).toBeNull();
  });

  it('injects LOGIN_WITH_NUTSTORE=1 into NSBot launch env', () => {
    const runtimeKey = `${process.platform}-${process.arch}`;
    const devRoot = makeTempRoot();
    const devNsbot = path.join(devRoot, 'resources', 'bundled-nsbot', runtimeKey, getBinaryName());
    createExecutable(devNsbot);
    setResourcesPath(undefined);
    vi.spyOn(process, 'cwd').mockReturnValue(devRoot);

    const launchConfig = getNsbotLaunchConfig();
    expect(launchConfig).not.toBeNull();
    expect(launchConfig?.env.LOGIN_WITH_NUTSTORE).toBe('1');
    expect(launchConfig?.env.LLM_GATEWAY_BASE_URL).toBe('https://llm-gateway-demo.jianguoyun.net.cn');
  });
});
