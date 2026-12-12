import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';

// Single Mobile1x brand theme: neutral base with the navy brand accent.
export const mobile1xTheme = defineTheme({
    name: 'mobile1x',
    extends: neutralTheme,
    color: { accent: '#1e3a8a' },
    typography: { body: { family: 'Inter', fallbacks: 'system-ui, sans-serif' } },
});
