// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { Book, BookConfig } from '@/types/book';
import { DEFAULT_AI_SETTINGS } from '@/services/ai/constants';
import { DEFAULT_READSETTINGS, DEFAULT_SYSTEM_SETTINGS } from '@/services/constants';
import { getDefaultViewSettings } from '@/services/settingsService';
import { useBookDataStore, type BookData } from '@/store/bookDataStore';
import { useReaderStore, type ViewState } from '@/store/readerStore';
import { useSettingsStore } from '@/store/settingsStore';

vi.mock('@/context/EnvContext', () => ({
  useEnv: () => ({ envConfig: {}, appService: { isMobile: false } }),
}));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ user: null, token: null }) }));
vi.mock('@/hooks/useTranslation', () => ({ useTranslation: () => (s: string) => s }));
vi.mock('@/hooks/useResponsiveSize', () => ({ useResponsiveSize: () => 1 }));
vi.mock('@/components/command-palette', () => ({ useCommandPalette: () => ({ open: vi.fn() }) }));
vi.mock('@/services/environment', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/environment')>()),
  getCommandPaletteShortcut: () => 'Ctrl+K',
}));
vi.mock('@/services/commandRegistry', () => ({ getSettingsItemPanel: () => undefined }));

vi.mock('@/components/settings/FontPanel', () => ({ default: () => null }));
vi.mock('@/components/settings/LayoutPanel', () => ({ default: () => null }));
vi.mock('@/components/settings/ThemePanel', () => ({ default: () => null }));
vi.mock('@/components/settings/IntegrationsPanel', () => ({ default: () => null }));
vi.mock('@/components/settings/ControlPanel', () => ({ default: () => null }));
vi.mock('@/components/settings/LangPanel', () => ({ default: () => null }));
vi.mock('@/components/settings/MiscPanel', () => ({ default: () => null }));
vi.mock('@/components/settings/AIPanel', () => ({ default: () => null }));
vi.mock('@/components/settings/TTSPanel', () => ({ default: () => null }));
vi.mock('@/components/settings/DialogMenu', () => ({ default: () => null }));

import SettingsDialog from '@/components/settings/SettingsDialog';

const defaults = getDefaultViewSettings({} as Parameters<typeof getDefaultViewSettings>[0]);

describe('AI Assistant tab in production', () => {
  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'production');
    useSettingsStore.setState({
      settings: {
        ...DEFAULT_SYSTEM_SETTINGS,
        globalReadSettings: DEFAULT_READSETTINGS,
        globalViewSettings: defaults,
        aiSettings: DEFAULT_AI_SETTINGS,
      } as never,
    });
    const id = 'book';
    const config = { updatedAt: 1, viewSettings: { ...defaults } } as BookConfig;
    useBookDataStore.setState({
      booksData: {
        [id]: { id, book: { hash: id, format: 'EPUB' } as Book, config } as BookData,
      },
    });
    useReaderStore.setState({
      bookKeys: [`${id}-1`],
      viewStates: {
        [`${id}-1`]: {
          key: `${id}-1`,
          isPrimary: true,
          viewSettings: { ...defaults },
        } as ViewState,
      },
    });
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  test('the AI Assistant tab is offered in a production build', () => {
    render(<SettingsDialog bookKey='book-1' />);

    expect(screen.queryAllByText('AI Assistant').length).toBeGreaterThan(0);
  });
});
