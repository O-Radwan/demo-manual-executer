# USSD Bundle Opt-In Test Setup

## Overview

This directory contains a complete, reproducible test suite for the USSD Bundle Opt-In workflow. The test has been validated and can be run on different devices with consistent behavior.

## Test Flow

The test follows an 8-step menu-driven USSD workflow:

```
1. Login to USSD Open Code Tool
2. Navigate to USSD SC Open Code Tool
3. Enter MSISDN: 201030215313 → Send
4. Select Option 1 (Plus69) → Send
5. Select Option 4 (Extreme packages) → Send
6. Select Option 3 (specific package) → Send
7. Select Option 1 (confirm subscription) → Send
8. Verify subscription confirmation
```

## Key Files

### Core Test Runners

- **`run-bundle-test.js`** - Original test runner with all steps and helper functions
  - Uses chromium browser in headed mode
  - Ignores SSL/HTTPS certificate errors
  - Implements smart send button detection
  - Outputs screenshots to: `executions/execu_<timestamp>/browser-sessions/run-*/screenshots/`

- **`run-agentex-test.js`** - AgenTeX-compatible test runner (latest version)
  - Identical logic to run-bundle-test.js
  - Uses AgenTeX execution directory structure
  - Recommended for consistent behavior across devices

### Test Specifications

- **`test/suite1/bundle-opt-in-workflow.md`** - Human-readable test specification
  - Documents all 8 steps with expected behavior
  - Includes wait times and verification points
  - Serves as reference documentation

### Configuration Files

- **`.env`** - Environment variables (DO NOT COMMIT)
  - `USSD_USER` - USSD login username
  - `USSD_PASSWORD` - USSD login password
  - `USSD_SHORTCODE` - USSD short code
  - Required for all test runs

- **`config/project.json`** - AgenTeX project configuration
  ```json
  {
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

- **`config/environments/dev.json`** - Development environment configuration
  - `portalUrl`: Target USSD portal URL
  - `defaults`: Shared test data

## Running the Tests

### Quick Start (Recommended for Cross-Device Consistency)

```bash
cd D:\jjjj
node run-agentex-test.js
```

This will:
1. Launch Chromium browser in headed mode
2. Execute all 8 steps
3. Capture screenshots at each step
4. Output results to: `executions/execu_<timestamp>/`

### Alternative Test Runners

```bash
# Original test runner
node run-bundle-test.js

# Full autonomous test
node run-autonomous-test.js

# Browser-testing skill integration
node run-agentex-test.js
```

## Critical Implementation Details

### Send Button Detection Strategy

The send button is detected using multiple fallback strategies to handle different DOM structures:

```javascript
// Strategy 1: Look for button with "Send" text
const buttons = await frame.locator('button').all();
if (text && text.includes('Send')) { click button }

// Strategy 2: Look for green-colored button
if (computed_color is green) { click button }

// Strategy 3: Try div[onclick] elements
const divs = await frame.locator('div[onclick]').all();
if (visible) { click div }

// Strategy 4: Use Enter key
await input.press('Enter');
```

**On this system**: The send button is detected as `div[onclick]` (Strategy 3).

### Input Field Detection

Always find EDITABLE input fields (not readonly):

```javascript
const isReadonly = await input.evaluate(el => el.readOnly);
if (isVisible && !isReadonly) { use this input }
```

This avoids selecting readonly fields like "initiator-name" on the form.

### Frame/Iframe Handling

The USSD dialog is embedded in an iframe. The test:
1. Checks main page for input fields
2. Falls back to searching all frames
3. Maintains the frame reference for button clicking
4. Ensures input and send button are in the same frame

## Expected Behavior

### Success Indicators

✅ All 8 steps complete without errors
✅ Each step produces a screenshot
✅ USSD responses show expected menu options
✅ Subscription confirmation is processed
✅ Success message displayed (if applicable)

### Output Structure

```
executions/
└── execu_2026-12-04_12-22-53/
    ├── report.md                          # Human-readable report
    ├── run-summary.json                   # Machine-readable results
    └── browser-sessions/
        └── run-122253-9051/
            ├── logs/
            │   ├── console.log
            │   └── error.txt (if applicable)
            └── screenshots/
                ├── 01-login-page.png
                ├── 02-logged-in.png
                ├── 03-ussd-sc-tool.png
                ├── 04-msisdn-sent.png
                ├── 05-option-1.png
                ├── 06-option-4.png
                ├── 07-option-3.png
                └── 08-confirmation.png
```

## Cross-Device Consistency

### Prerequisites for All Devices

1. **Node.js** v24+ installed
   ```bash
   node --version  # Must be v24.11.0 or similar
   ```

2. **Playwright** installed
   ```bash
   npm install playwright
   ```

3. **Environment Variables** in `.env`
   ```
   USSD_USER=<username>
   USSD_PASSWORD=<password>
   USSD_SHORTCODE=<shortcode>
   ```

4. **Config Files** must be present:
   - `config/project.json`
   - `config/environments/dev.json`

### Device-Specific Adjustments

If you need to change browser settings for a specific device:

1. Edit `config/project.json` and modify:
   ```json
   "playwright": {
     "browser": "firefox",    // or "webkit", "msedge"
     "mode": "headless",      // or "headed" for debugging
     "workers": 2,            // increase for more parallelism
     "timeout": 60000         // increase for slow networks
   }
   ```

2. Or pass flags directly when running:
   ```bash
   # Device-specific example (modify script to accept args)
   PLAYWRIGHT_BROWSER=firefox node run-agentex-test.js
   ```

## Troubleshooting

### Send Button Not Clicked

If the test fails at send button clicking:

1. **Check which strategy works**: The debug output shows "→ Send div found, clicking..." 
2. **If div[onclick] fails**: Try running with `mode: "headless"` and inspect the page
3. **Last resort**: Enable visual debugging by keeping browser open (already set to headed mode)

### Input Field Not Found

If input fields can't be found:

1. **Verify frame is accessible**: Check that iframe is not cross-origin
2. **Clear readonly detection**: The test filters out readonly fields
3. **Check USSD response**: Ensure previous step sent data successfully (check screenshots)

### SSL/HTTPS Certificate Issues

Already configured to ignore:
- `--ignore-certificate-errors` in launch args
- `ignoreHTTPSErrors: true` in browser context

If still failing, verify:
- `config/project.json` has these settings
- Target URL uses HTTPS
- Certificate is not completely invalid

## Maintenance

### Updating Test Steps

To modify the test flow:

1. Edit `test/suite1/bundle-opt-in-workflow.md` - this is the source of truth
2. Update corresponding `run-bundle-test.js` or `run-agentex-test.js`
3. Keep both in sync to maintain documentation

### Adding New Test Cases

1. Create a new markdown file in `test/suite1/`
2. Create corresponding JavaScript runner
3. Test locally before committing

### Version Control

**Always commit:**
- `test/suite1/bundle-opt-in-workflow.md` - spec file
- `run-bundle-test.js` - primary test runner
- `run-agentex-test.js` - AgenTeX runner
- `config/project.json` - configuration
- `config/environments/dev.json` - environment setup

**Never commit:**
- `.env` - contains credentials
- `executions/` - temporary test artifacts
- `node_modules/` - dependencies

## References

### Browser Automation

- Playwright Documentation: https://playwright.dev/
- Selector Strategies: https://playwright.dev/docs/locators
- Wait Strategies: https://playwright.dev/docs/actionability

### USSD Protocol

- Target System: USSD Open Code Tool on 172.21.36.115
- Short Code: 4058
- Menu Options: Dynamic based on subscriber state

### AgenTeX

- Browser Testing Skill: `agentex-copilot:browser-testing`
- Run Structure: `executions/execu_<timestamp>/`
- Session Format: `browser-sessions/run-<id>/`

---

**Last Updated**: 2026-12-04  
**Test Status**: ✅ All 8 steps passing  
**Consistency**: Ready for cross-device deployment
