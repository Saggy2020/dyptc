import path from 'path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts', 'tests/api/**/*.test.ts', 'tests/components/**/*.test.tsx'],
    setupFiles: ['tests/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'lcov'],
      include: [
        'src/lib/trust/**/*.ts',
        'src/lib/qr/**/*.ts',
        'src/lib/ai/**/*.ts',
        'src/lib/services/**/*.ts',
        'src/lib/security/**/*.ts',
        'src/lib/auth/session.ts',
        'src/lib/utils.ts',
        'src/lib/env.ts',
        'src/lib/errors.ts',
        'src/lib/logger.ts',
        'src/constants/**/*.ts',
        'src/features/discovery/**/*.{ts,tsx}',
        'src/schemas/**/*.ts',
        'src/i18n/config.ts',
        'src/components/kaamsetu/worker-preview-card.tsx',
        'src/components/kaamsetu/language-switcher.tsx',
        'src/components/kaamsetu/accessibility-controls.tsx',
        'src/components/kaamsetu/worker-qr-card.tsx',
        'src/components/kaamsetu/post-job-form.tsx',
        'src/components/kaamsetu/trust-badges.tsx',
        'src/components/kaamsetu/discover-client.tsx',
        'src/app/error.tsx',
        'src/app/api/health/route.ts',
        'src/app/api/auth/**/*.ts',
        'src/app/api/ai/**/*.ts',
        'src/app/api/jobs/**/*.ts',
        'src/app/api/applications/**/*.ts',
        'src/app/api/reviews/**/*.ts',
        'src/app/api/verifications/route.ts',
        'src/app/api/reports/route.ts',
        'src/app/api/workers/**/*.ts',
        'src/app/api/admin/**/*.ts',
      ],
      thresholds: {
        lines: 85,
        functions: 85,
        branches: 85,
        statements: 85,
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
});
