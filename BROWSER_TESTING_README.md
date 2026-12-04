# Browser Testing Setup - CCATL Omnia

## Overview

This project now has a fully configured browser testing environment with centralized SSL/TLS certificate handling. All test scripts can inherit the global configuration without duplicating security settings.

## Quick Start

### Run the Bundle Opt-In Workflow Test

```bash
cd D:\jjjj
node bundle-test.js
```

This will:
1. ✅ Log into USSD Open Code Tool
2. ✅ Navigate to Network Browser
3. ✅ Filter for service 4058
4. ✅ View service details
5. ✅ Click Test button for USSD test
6. ✅ Execute USSD workflow (menu options 4 → 3 → 1)
7. ✅ Verify subscription success message

## Configuration

### SSL/TLS Certificate Handling

All browser instances automatically ignore SSL certificate errors. This is configured in three places:

**1. Global Playwright Config** (`playwright.config.js`)
```javascript
use: {
  ignoreHTTPSErrors: true,
  launchOptions: {
    args: ['--ignore-certificate-errors'],
  }
}
```

**2. Project Config** (`config/project.json`)
```json
"playwright": {
  "ignoreHTTPSErrors": true,
  "launchArgs": ["--ignore-certificate-errors"]
}
```

**3. BrowserTestHelper Module** (`scripts/BrowserTestHelper.js`)
- Automatically loads configuration from project.json
- Applies settings to all browser instances
- No manual configuration needed in test scripts

### Environment Variables

The following variables are required in `.env`:

```bash
USSD_USER=test
USSD_PASSWORD=Test123456
USSD_SHORTCODE=4058
CCAT_MSISIDN=201030215313
```

## Project Structure

```
D:\jjjj\
├── config/
│   └── project.json ← Playwright and test configuration
├── scripts/
│   └── BrowserTestHelper.js ← Reusable browser initialization module
├── test/
│   └── suite1/
│       └── bundle-opt-in-workflow.md ← Test specification
├── executions/ ← Test run results (created at runtime)
│   └── execu_*/
│       ├── browser-sessions/
│       │   └── run-*/
│       │       ├── screenshots/ ← Test screenshots
│       │       └── logs/ ← Test logs
│       └── bugs/ ← Defect evidence
├── playwright.config.js ← Global Playwright configuration
├── bundle-test.js ← Main test script
├── .env ← Environment variables (gitignored)
└── package.json
```

## Writing New Test Scripts

### Using BrowserTestHelper

```javascript
const BrowserTestHelper = require('./scripts/BrowserTestHelper');

async function myTest() {
  // Initialize browser with global SSL configuration
  const browserHelper = new BrowserTestHelper('.');
  const page = await browserHelper.initialize();
  
  try {
    // Your test code here
    await page.goto('https://my-app.com');
    
    // Screenshots are automatically saved
    await page.screenshot({ path: 'test.png' });
    
  } finally {
    // Always close the browser
    await browserHelper.close();
  }
}

myTest().catch(console.error);
```

### Configuration Access

Access project configuration from your test:

```javascript
const browserHelper = new BrowserTestHelper('.');
const config = browserHelper.getConfig();

console.log(config.browser);        // 'chromium'
console.log(config.mode);           // 'headed'
console.log(config.ignoreHTTPSErrors); // true
```

## Test Scenarios

### Bundle Opt-In Workflow

**File:** `test/suite1/bundle-opt-in-workflow.md`

**Steps:**
1. Navigate to USSD Open Code Tool
2. Log in with credentials
3. Navigate to Network Browser
4. Search for short code 4058
5. View service details
6. **Click Test button** ← User request implemented
7. Enter MSISDN and send request
8. Select menu option 4
9. Select menu option 3
10. Confirm subscription (option 1)

**Expected Result:**
```
بنجاح تم الاشتراك في اكستريم نت 30ج 1100MB
```

## Test Results

After running a test, results are saved to:

```
executions/execu_YYYY-MM-DD_HH-MM-SS/
├── report.md ← Detailed test report
├── run-summary.json ← Test results JSON
├── browser-sessions/
│   └── run-*/
│       ├── screenshots/
│       │   ├── s1-login-success.png
│       │   ├── s2-network-browser.png
│       │   ├── s3-filter-4058.png
│       │   ├── s4-service-details.png
│       │   ├── s5-test-page.png
│       │   └── s6-subscription-result.png
│       └── logs/
│           └── defects.md
└── bugs/
    └── screenshots/ ← Defect evidence
```

## Browser Options

The project is configured to use **Chromium in headed mode**, but you can change this in `config/project.json`:

```json
"playwright": {
  "browser": "chromium",    // chromium, firefox, webkit, chrome, msedge
  "mode": "headed",         // headed, headless
  "persistent": false,      // true for persistent profile
  "dashboard": true         // true to generate HTML report
}
```

## Troubleshooting

### SSL Certificate Errors

If you still see SSL certificate errors, verify:

1. ✅ `.env` file exists and is not gitignored
2. ✅ `config/project.json` has `ignoreHTTPSErrors: true`
3. ✅ Browser is launched with `--ignore-certificate-errors`

All these are automatically handled by `BrowserTestHelper`.

### Input Fields Not Found

If the test can't find input fields:

1. Check the screenshot in `executions/execu_*/browser-sessions/*/screenshots/`
2. Update selectors in the test script based on actual HTML structure
3. Use browser DevTools to inspect element selectors

### Test Timeout

If tests are timing out:

1. Increase `waitForTimeout()` values in test script
2. Check if the application is responding
3. Verify network connectivity to `https://172.21.36.115/`

## Debugging

Enable detailed logging by adding console statements:

```javascript
const page = await browserHelper.initialize();

page.on('console', msg => console.log('PAGE LOG:', msg.text()));
page.on('pageerror', error => console.log('PAGE ERROR:', error));
```

## Documentation

- 📄 `SSL_CONFIGURATION_SETUP.md` - Detailed SSL configuration explanation
- 📄 `TASK_COMPLETION_SUMMARY.md` - Summary of changes made
- 📄 `test/suite1/bundle-opt-in-workflow.md` - Test specification

## Support

For issues or questions:
1. Check the test screenshots in the execution folder
2. Review defect logs in `bugs/` folder
3. Verify environment variables in `.env`
4. Check browser console logs in execution logs
