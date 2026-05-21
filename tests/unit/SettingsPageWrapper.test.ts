import { describe, it, expect } from 'vitest';
import { getBuiltinSettingsNavItems } from '@/renderer/pages/settings/components/SettingsPageWrapper';

const t = (key: string, options?: { defaultValue?: string }) => {
  const labels: Record<string, string> = {
    'settings.assistants': 'Assistants',
    'settings.capabilities': 'Capabilities',
    'settings.system': 'System',
  };

  return labels[key] ?? options?.defaultValue ?? key;
};

describe('getBuiltinSettingsNavItems', () => {
  it('returns mobile settings tabs in the same order as desktop sider', () => {
    const items = getBuiltinSettingsNavItems(false, t);

    expect(items.map((item) => item.id)).toEqual(['system', 'assistants', 'capabilities']);

    expect(items.map((item) => item.label)).toEqual(['System', 'Assistants', 'Capabilities']);
  });

  it('keeps the system route stable for mobile and desktop nav variants', () => {
    expect(getBuiltinSettingsNavItems(false, t).find((item) => item.id === 'system')?.path).toBe('system');
    expect(getBuiltinSettingsNavItems(true, t).find((item) => item.id === 'system')?.path).toBe('system');
  });
});
