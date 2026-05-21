/**
 * @license
 * Copyright 2025 NutstoreBot (nutstorebot.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { getPlatformServices } from '@/common/platform';

/**
 * Returns baseName unchanged in release builds, or baseName + '-dev' in dev builds.
 * When NUTSTOREBOT_MULTI_INSTANCE=1, appends '-2' to isolate the second dev instance.
 * Used to isolate symlink and directory names between environments.
 *
 * @example
 * getEnvAwareName('.nutstorebot')        // release → '.nutstorebot',        dev → '.nutstorebot-dev'
 * getEnvAwareName('.nutstorebot-config') // release → '.nutstorebot-config', dev → '.nutstorebot-config-dev'
 * // with NUTSTOREBOT_MULTI_INSTANCE=1:  dev → '.nutstorebot-dev-2'
 */
export function getEnvAwareName(baseName: string): string {
  if (getPlatformServices().paths.isPackaged() === true) return baseName;
  const suffix = process.env.NUTSTOREBOT_MULTI_INSTANCE === '1' ? '-dev-2' : '-dev';
  return `${baseName}${suffix}`;
}
