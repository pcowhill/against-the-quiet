import { defineConfig } from '@playwright/test'
const production = !!process.env.PRODUCTION
const base = production ? 'http://127.0.0.1:4174/against-the-quiet/' : 'http://127.0.0.1:5174/'
export default defineConfig({
  testDir: './tests',
  testMatch: '*.browser.ts',
  timeout: 100000,
  workers: 1,
  webServer: {
    command: production
      ? 'BASE_PATH=/against-the-quiet/ npm run preview -- --host 127.0.0.1 --port 4174 --strictPort'
      : 'npm run dev -- --host 127.0.0.1 --port 5174 --strictPort',
    url: base,
    reuseExistingServer: true,
  },
  use: {
    baseURL: base,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] },
  },
})
