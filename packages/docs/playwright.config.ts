import { defineConfig, devices } from "@playwright/test";

// Device checks against the docs specimens — real layout in a real engine,
// which jsdom cannot give. Touch devices run on WebKit with their own
// descriptor, so `(hover: none)` and the device width are what Safari sees.
//
//   pnpm --filter docs exec playwright install webkit   (once)
//   pnpm --filter docs test:e2e
const PORT = Number(process.env.DOCS_E2E_PORT) || 3290;

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  use: { baseURL: `http://localhost:${PORT}` },
  webServer: {
    command: "vite",
    env: { DOCS_PORT: String(PORT) },
    url: `http://localhost:${PORT}/components/profile-card`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [
    {
      name: "iPad Pro 11",
      use: { ...devices["iPad Pro 11"], browserName: "webkit" },
      testIgnore: /dropdown-exit|dialog-motion|component-sidebar/,
    },
    {
      name: "iPhone 15",
      use: { ...devices["iPhone 15"], browserName: "webkit" },
      testIgnore: /dropdown-exit|dialog-motion|component-sidebar/,
    },
    // Motion checks: a desktop pointer in both engines the app ships to.
    {
      name: "Desktop Chrome",
      use: { ...devices["Desktop Chrome"] },
      testMatch:
        /chat-turns|chat-composer-resources|chat-copy-status|dropdown-exit|dialog-motion|split-button|component-sidebar|loading-guide|tab-overflow|panel-tabs|list-selection|drawer-branches|checkbox|collection-compact|preview-stack|progress-rail|compact-tree-list|status-stack-icon|log-viewer|virtual-list-external|panel-patterns|waterfall/,
    },
    {
      name: "Desktop Safari",
      use: { ...devices["Desktop Safari"] },
      testMatch:
        /chat-turns|chat-composer-resources|chat-copy-status|dropdown-exit|dialog-motion|split-button|component-sidebar|loading-guide|tab-overflow|panel-tabs|drawer-branches|collection-compact|preview-stack|progress-rail|compact-tree-list|status-stack-icon|log-viewer|virtual-list-external|panel-patterns|waterfall/,
    },
  ],
});
