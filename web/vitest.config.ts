import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['**/*.test.{ts,tsx}'],
    exclude: ['node_modules', '.next'],
    coverage: {
      include: ['app/**/*.{ts,tsx}', 'components/**/*.{ts,tsx}'],
      thresholds: { lines: 80 },
      reporter: ['text-summary', 'lcov'],
    },
  },
});
