import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Tests use their own database, so your demo data stays as it is.
    env: { POSTGRES_DB: 'hotel_booking_test' },
    globalSetup: './test/create-test-database.ts',
    fileParallelism: false,
  },
});
