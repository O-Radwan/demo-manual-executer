// @ts-check
const { defineConfig, devices } = require('@playwright/test');

/**
 * @see https://playwright.dev/docs/test-configuration
 */
module.exports = defineConfig({
  testDir: './test',
  
  // Global settings for SSL/TLS certificate handling
  use: {
    // Ignore HTTPS errors globally for all browsers
    ignoreHTTPSErrors: true,
    
    // Set viewport and other default options
    viewport: { width: 1280, height: 720 },
  },

  webServer: {
    command: 'npm run start',
    reuseExistingServer: !process.env.CI,
  },

  // Configure browser launch options
  projects: [
    {
      name: 'chromium',
      use: { 
        ...devices['Desktop Chrome'],
        // Additional chromium-specific settings
        ignoreHTTPSErrors: true,
        launchOptions: {
          args: ['--ignore-certificate-errors'],
        },
      },
    },
    {
      name: 'firefox',
      use: { 
        ...devices['Desktop Firefox'],
        ignoreHTTPSErrors: true,
      },
    },
    {
      name: 'webkit',
      use: { 
        ...devices['Desktop Safari'],
        ignoreHTTPSErrors: true,
      },
    },
  ],
});
