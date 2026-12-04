# SSL/TLS Certificate Configuration for Browser Testing

## Overview
This document outlines how SSL/TLS certificate errors are now handled globally in the project, eliminating the need to recreate browser instances with error handling every time a test script is written.

## Changes Made

### 1. **Playwright Configuration File** (`playwright.config.js`)
- **Location:** Project root
- **Purpose:** Provides global Playwright configuration for all browser instances
- **Key Settings:**
  - `ignoreHTTPSErrors: true` - Globally ignore HTTPS certificate errors
  - `launchOptions.args: ['--ignore-certificate-errors']` - Browser launch arguments
  - Configured for all browser types: Chromium, Firefox, WebKit

### 2. **Project Configuration Update** (`config/project.json`)
- **Location:** `config/project.json`
- **New Fields:**
  ```json
  "playwright": {
    "ignoreHTTPSErrors": true,
    "launchArgs": ["--ignore-certificate-errors"]
  }
  ```
- **Purpose:** Allows project-level configuration that all test scripts can reference

### 3. **Browser Test Helper Module** (`scripts/BrowserTestHelper.js`)
- **Location:** `scripts/BrowserTestHelper.js`
- **Purpose:** Centralized browser initialization module that respects project configuration
- **Features:**
  - Loads configuration from `config/project.json` automatically
  - Handles browser launch with global SSL settings
  - Supports multiple browser types (Chromium, Firefox, WebKit, Safari, Edge)
  - Provides clean API for browser/page/context management

### 4. **Test Spec Update** (`test/suite1/bundle-opt-in-workflow.md`)
- **Updates:**
  - Separated steps: Step 5 (View), Step 6 (Test), Steps 7-10 (USSD flow)
  - Clarified Step 6 to focus on clicking the "Test" button for the USSD service
  - Better organized workflow with clearer verification points

## Usage

### For Writing New Test Scripts

Instead of manually configuring SSL errors in every test script:

```javascript
// ❌ OLD WAY - Manual configuration in every script
const browser = await chromium.launch({
  headless: false,
  args: ['--ignore-certificate-errors'],
  ignoreHTTPSErrors: true
});

const context = await browser.newContext({
  ignoreHTTPSErrors: true
});
```

**Use the new BrowserTestHelper:**

```javascript
// ✅ NEW WAY - Uses global project configuration
const BrowserTestHelper = require('./scripts/BrowserTestHelper');

const browserHelper = new BrowserTestHelper('.');
const page = await browserHelper.initialize();

// SSL errors are automatically handled based on config/project.json
```

### Configuration Resolution Order

1. **Explicit project.json** → Loads from `config/project.json`
2. **Defaults** → Uses hardcoded defaults if no config file found
3. **Runtime overrides** → Can be customized per test if needed

## Benefits

✅ **DRY Principle** - No need to repeat SSL configuration in every test script
✅ **Centralized Management** - Change SSL settings in one place for all tests
✅ **Consistency** - All test scripts use the same configuration automatically
✅ **Maintainability** - Easy to modify browser settings across the project
✅ **Reusability** - Helper module can be used in any test script

## Test Files

- **bundle-test.js** - Main test script using BrowserTestHelper
- **browser_test_improved.js** - Alternative implementation
- **debug-service-details.js** - Debugging utility script

## Running Tests

```bash
cd D:\jjjj

# Run the main bundle opt-in test
node bundle-test.js

# Configuration will be automatically loaded from:
# - config/project.json (Playwright settings)
# - .env (Environment variables)
# - playwright.config.js (Global Playwright config)
```

## Project Configuration File

Located at: `config/project.json`

```json
{
  "name": "ccatOmnia",
  "defaultEnvironment": "dev",
  "playwright": {
    "browser": "chromium",
    "mode": "headed",
    "persistent": false,
    "dashboard": true,
    "workers": 1,
    "ignoreHTTPSErrors": true,
    "launchArgs": ["--ignore-certificate-errors"]
  }
}
```

## SSL Certificate Handling

For the target URL `https://172.21.36.115/occontrolpanel/`:
- Self-signed certificates are accepted
- HTTPS errors are ignored
- Tests can proceed without manual certificate approval

This is configured at three levels:
1. **Browser launch arguments** - `--ignore-certificate-errors`
2. **Context options** - `ignoreHTTPSErrors: true`
3. **Project configuration** - Stored in config file for reference

## Future Maintenance

To update SSL/TLS settings across all test scripts:
1. Edit `config/project.json` - `playwright.ignoreHTTPSErrors` and `launchArgs`
2. Update `playwright.config.js` if Playwright test framework is used
3. All test scripts using `BrowserTestHelper` will automatically use the new settings

No need to modify individual test scripts!
