import { defineConfig } from "vitest/config"

const testDatabaseUrl = process.env.TEST_DATABASE_URL

export default defineConfig({
  resolve: { alias: { "@": import.meta.dirname } },
  test: {
    // Tests truncate tables, so they must never see the app's own database.
    env: {
      POSTGRES_PRISMA_URL: testDatabaseUrl ?? "postgres://test-database-url-is-not-set",
      NEXTAUTH_SECRET: "test-secret",
      ABLY_API_KEY: "",
    },
  },
})
