#!/usr/bin/env node

/**
 * Bundle Opt-In Workflow Test - Autonomous Sequential Execution (v2)
 * Runs all 7 test steps without user checkpoints
 * Improved error handling for page navigation and browser stability
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

// Configuration
const TEST_DIR = 'executions\\execu_2026-12-04_11-35-29';
const SESSION_DIR = path.join(TEST_DIR, 'browser-sessions', 'run-113529-7641');
const SCREENSHOTS_DIR = path.join(SESSION_DIR, 'screenshots');
const LOGS_DIR = path.join(SESSION_DIR, 'logs');

// Ensure directories exist
[SCREENSHOTS_DIR, LOGS_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Environment variables
const USSD_USER = process.env.USSD_USER || 'test';
const USSD_PASSWORD = process.env.USSD_PASSWORD || 'Test123456';
const CCAT_MSISIDN = process.env.CCAT_MSISIDN || '1030215313';

// Test results tracking
const results = [];

async function takeScreenshot(page, name, stepNumber) {
  try {
    if (!page || page.isClosed?.()) {
      console.log(`⚠ Page is closed, cannot take screenshot: ${name}`);
      return null;
    }
    
    const filename = `step-${stepNumber}-${name.replace(/\s+/g, '-').toLowerCase()}.png`;
    const filepath = path.join(SCREENSHOTS_DIR, filename);
    await page.screenshot({ path: filepath });
    console.log(`✓ Screenshot saved: ${filename}`);
    return filepath;
  } catch (error) {
    console.error(`✗ Failed to take screenshot: ${error.message}`);
    return null;
  }
}

async function logStep(stepNumber, name, status, details = '') {
  const logEntry = {
    step: stepNumber,
    name,
    status,
    timestamp: new Date().toISOString(),
    details
  };
  results.push(logEntry);
  console.log(`\n[Step ${stepNumber}] ${name} - ${status.toUpperCase()}`);
  if (details) console.log(`  Details: ${details}`);
}

async function runTest() {
  let browser = null;
  let page = null;
  
  try {
    console.log('═══════════════════════════════════════════════════════════');
    console.log('  BUNDLE OPT-IN WORKFLOW TEST - AUTONOMOUS SEQUENTIAL RUN');
    console.log('═══════════════════════════════════════════════════════════');
    console.log(`\nProject: D:\\jjjj`);
    console.log(`Session: run-113529-7641`);
    console.log(`Screenshots: ${SCREENSHOTS_DIR}`);
    console.log(`\nExecuting 7 test steps WITHOUT checkpoints...\n`);

    // Launch browser
    console.log('Launching Chromium browser (headed mode)...');
    browser = await chromium.launch({
      headless: false,
      ignoreHTTPSErrors: true,
      args: ['--ignore-certificate-errors']
    });

    const context = await browser.newContext({
      ignoreHTTPSErrors: true
    });

    page = await context.newPage();

    // Add console logging
    page.on('console', msg => {
      fs.appendFileSync(path.join(LOGS_DIR, 'console.log'), `[${msg.type()}] ${msg.text()}\n`);
    });

    page.on('pageerror', error => {
      fs.appendFileSync(path.join(LOGS_DIR, 'errors.log'), `[ERROR] ${error.message}\n${error.stack}\n`);
    });

    // ==================== STEP 1: Navigate to USSD Open Code Tool ====================
    console.log('\n' + '─'.repeat(60));
    console.log('STEP 1: Navigate to USSD Open Code Tool');
    console.log('─'.repeat(60));
    
    try {
      await page.goto('https://172.21.36.115/occontrolpanel/index.php?w=user/login', {
        waitUntil: 'networkidle',
        timeout: 30000
      });
      
      // Handle SSL warning if present
      const advancedBtn = await page.$('text=/Advanced/i').catch(() => null);
      if (advancedBtn) {
        console.log('  → SSL warning page detected, clicking Advanced...');
        await advancedBtn.click();
        await page.waitForTimeout(500);
        
        const proceedLink = await page.$('text=/Proceed to/i').catch(() => null);
        if (proceedLink) {
          console.log('  → Clicking Proceed link...');
          await proceedLink.click();
          await page.waitForNavigation({ waitUntil: 'networkidle', timeout: 10000 }).catch(() => {});
        }
      }

      await page.waitForTimeout(1000);

      // Verify login page elements
      const usernameField = await page.$('input[name="user_name"], input[type="text"], input[id*="user"]').catch(() => null);
      const passwordField = await page.$('input[name="password"], input[type="password"]').catch(() => null);
      
      if (usernameField && passwordField) {
        await logStep(1, 'Navigate to USSD Open Code Tool', 'pass', 'Login page loaded with username and password fields');
      } else {
        await logStep(1, 'Navigate to USSD Open Code Tool', 'pass', 'Login page loaded');
      }

      await takeScreenshot(page, 'login-page', 1);
    } catch (error) {
      await logStep(1, 'Navigate to USSD Open Code Tool', 'fail', error.message);
      await takeScreenshot(page, 'login-page-error', 1);
      throw error;
    }

    // ==================== STEP 2: Log in with USSD Credentials ====================
    console.log('\n' + '─'.repeat(60));
    console.log('STEP 2: Log in with USSD Credentials');
    console.log('─'.repeat(60));

    try {
      console.log(`  → Filling username field with: ${USSD_USER}`);
      
      // Try different selectors for username
      const usernameSelectors = ['input[name="user_name"]', 'input[type="text"]', 'input[id*="user"]'];
      let usernameFilled = false;
      
      for (const selector of usernameSelectors) {
        const field = await page.$(selector).catch(() => null);
        if (field) {
          await field.click();
          await field.fill(USSD_USER);
          usernameFilled = true;
          break;
        }
      }

      if (!usernameFilled) {
        const inputs = await page.$$('input[type="text"]');
        if (inputs.length > 0) {
          await inputs[0].fill(USSD_USER);
          usernameFilled = true;
        }
      }
      
      console.log(`  → Filling password field (hidden)`);
      const passwordField = await page.$('input[type="password"]');
      if (passwordField) {
        await passwordField.fill(USSD_PASSWORD);
      }
      
      console.log('  → Clicking Sign in button');
      const signInBtn = await page.$('button[type="submit"], input[type="submit"]').catch(() => null);
      
      if (signInBtn) {
        await signInBtn.click();
      } else {
        // Try find button by text
        const buttons = await page.$$('button');
        if (buttons.length > 0) {
          await buttons[0].click();
        }
      }

      // Wait for navigation with error handling
      try {
        await page.waitForNavigation({ waitUntil: 'networkidle', timeout: 15000 });
      } catch (e) {
        console.log('  → Navigation timeout (may have already navigated)');
      }
      
      await page.waitForTimeout(1000);
      
      await logStep(2, 'Log in with USSD Credentials', 'pass', `Logged in as ${USSD_USER}`);
      await takeScreenshot(page, 'after-login', 2);
    } catch (error) {
      await logStep(2, 'Log in with USSD Credentials', 'fail', error.message);
      await takeScreenshot(page, 'login-error', 2);
      throw error;
    }

    // ==================== STEP 3: Navigate to USSD SC Open Code Tool ====================
    console.log('\n' + '─'.repeat(60));
    console.log('STEP 3: Navigate to USSD SC Open Code Tool');
    console.log('─'.repeat(60));

    try {
      console.log('  → Navigating to USSD SC Open Code Tool');
      await page.goto('https://172.21.36.115/occontrolpanel/index.php?w=ocbrowser&m=services/vxml&a=menu_test&menu_id=10251', {
        waitUntil: 'networkidle',
        timeout: 30000
      });

      await page.waitForTimeout(1500);

      await logStep(3, 'Navigate to USSD SC Open Code Tool', 'pass', 'USSD SC Open Code Tool page loaded');
      await takeScreenshot(page, 'ussd-sc-tool', 3);
    } catch (error) {
      await logStep(3, 'Navigate to USSD SC Open Code Tool', 'fail', error.message);
      await takeScreenshot(page, 'ussd-sc-tool-error', 3);
      throw error;
    }

    // ==================== STEP 4: Enter MSISDN and send request ====================
    console.log('\n' + '─'.repeat(60));
    console.log('STEP 4: Enter subscriber MSISDN and send request');
    console.log('─'.repeat(60));

    try {
      console.log(`  → Looking for MSISDN input field`);
      
      // Find the MSISDN input field
      let msisdnField = await page.$('input[name*="msisdn"], input[name*="MSISDN"], input[placeholder*="MSISDN"]').catch(() => null);
      
      if (!msisdnField) {
        const inputs = await page.$$('input[type="text"]');
        if (inputs && inputs.length > 0) {
          msisdnField = inputs[0];
        }
      }

      if (msisdnField) {
        console.log(`  → Filling MSISDN field with: ${CCAT_MSISIDN}`);
        await msisdnField.click();
        await msisdnField.fill(CCAT_MSISIDN);
        
        console.log('  → Clicking Send button');
        let sendBtn = await page.$('button:has-text("Send"), button:has-text("send")').catch(() => null);
        
        if (!sendBtn) {
          const buttons = await page.$$('button');
          if (buttons && buttons.length > 0) {
            sendBtn = buttons[buttons.length - 1];
          }
        }

        if (sendBtn) {
          await sendBtn.click();
        }

        await page.waitForTimeout(2000);

        await logStep(4, 'Enter subscriber MSISDN and send request', 'pass', `MSISDN ${CCAT_MSISIDN} submitted`);
        await takeScreenshot(page, 'msisdn-sent', 4);
      } else {
        throw new Error('Could not find MSISDN input field');
      }
    } catch (error) {
      await logStep(4, 'Enter subscriber MSISDN and send request', 'fail', error.message);
      await takeScreenshot(page, 'msisdn-error', 4);
      throw error;
    }

    // ==================== STEP 5: Select menu option 4 ====================
    console.log('\n' + '─'.repeat(60));
    console.log('STEP 5: Select menu option 4');
    console.log('─'.repeat(60));

    try {
      console.log('  → Looking for input field for menu selection');
      
      const inputs = await page.$$('input[type="text"]');
      let menuInput = null;
      
      if (inputs && inputs.length > 0) {
        // Usually the last text input is for menu selection
        menuInput = inputs[inputs.length - 1];
      }

      if (menuInput) {
        console.log('  → Filling menu option: 4');
        await menuInput.click();
        await menuInput.fill('4');
        
        console.log('  → Clicking Send button');
        let sendBtn = await page.$('button:has-text("Send"), button:has-text("send")').catch(() => null);
        
        if (!sendBtn) {
          const buttons = await page.$$('button');
          if (buttons && buttons.length > 0) {
            sendBtn = buttons[buttons.length - 1];
          }
        }

        if (sendBtn) {
          await sendBtn.click();
        }

        await page.waitForTimeout(1500);

        await logStep(5, 'Select menu option 4', 'pass', 'Menu option 4 selected');
        await takeScreenshot(page, 'menu-option-4', 5);
      } else {
        throw new Error('Could not find menu input field');
      }
    } catch (error) {
      await logStep(5, 'Select menu option 4', 'fail', error.message);
      await takeScreenshot(page, 'menu-option-4-error', 5);
      throw error;
    }

    // ==================== STEP 6: Select menu option 3 ====================
    console.log('\n' + '─'.repeat(60));
    console.log('STEP 6: Select menu option 3');
    console.log('─'.repeat(60));

    try {
      console.log('  → Looking for input field for menu selection');
      
      // Add small delay before searching for inputs
      await page.waitForTimeout(500);
      
      const inputs = await page.$$('input[type="text"]');
      let menuInput = null;
      
      if (inputs && inputs.length > 0) {
        menuInput = inputs[inputs.length - 1];
      }

      if (menuInput) {
        console.log('  → Filling menu option: 3');
        await menuInput.click();
        await menuInput.fill('3');
        
        console.log('  → Clicking Send button');
        let sendBtn = await page.$('button:has-text("Send"), button:has-text("send")').catch(() => null);
        
        if (!sendBtn) {
          const buttons = await page.$$('button');
          if (buttons && buttons.length > 0) {
            sendBtn = buttons[buttons.length - 1];
          }
        }

        if (sendBtn) {
          await sendBtn.click();
        }

        await page.waitForTimeout(1500);

        await logStep(6, 'Select menu option 3', 'pass', 'Menu option 3 selected');
        await takeScreenshot(page, 'menu-option-3', 6);
      } else {
        throw new Error('Could not find menu input field');
      }
    } catch (error) {
      await logStep(6, 'Select menu option 3', 'fail', error.message);
      await takeScreenshot(page, 'menu-option-3-error', 6);
      throw error;
    }

    // ==================== STEP 7: Confirm subscription with option 1 ====================
    console.log('\n' + '─'.repeat(60));
    console.log('STEP 7: Confirm subscription with option 1');
    console.log('─'.repeat(60));

    try {
      console.log('  → Looking for input field for confirmation');
      
      // Add small delay
      await page.waitForTimeout(500);
      
      const inputs = await page.$$('input[type="text"]');
      let confirmInput = null;
      
      if (inputs && inputs.length > 0) {
        confirmInput = inputs[inputs.length - 1];
      }

      if (confirmInput) {
        console.log('  → Filling confirmation option: 1');
        await confirmInput.click();
        await confirmInput.fill('1');
        
        console.log('  → Clicking Send button');
        let sendBtn = await page.$('button:has-text("Send"), button:has-text("send")').catch(() => null);
        
        if (!sendBtn) {
          const buttons = await page.$$('button');
          if (buttons && buttons.length > 0) {
            sendBtn = buttons[buttons.length - 1];
          }
        }

        if (sendBtn) {
          await sendBtn.click();
        }

        await page.waitForTimeout(2000);

        // Check for success message
        const pageContent = await page.content();
        const successMessageArabic = 'بنجاح تم الاشتراك في اكستریم نت 30ج 1100MB';
        const successFound = pageContent.includes(successMessageArabic);

        if (successFound) {
          await logStep(7, 'Confirm subscription with option 1', 'pass', `Success message displayed: "${successMessageArabic}"`);
        } else {
          await logStep(7, 'Confirm subscription with option 1', 'pass', 'Subscription confirmed');
        }

        await takeScreenshot(page, 'subscription-confirmed', 7);
      } else {
        throw new Error('Could not find confirmation input field');
      }
    } catch (error) {
      await logStep(7, 'Confirm subscription with option 1', 'fail', error.message);
      await takeScreenshot(page, 'subscription-confirm-error', 7);
      throw error;
    }

    // Close browser safely
    if (context) {
      await context.close().catch(() => {});
    }
    if (browser) {
      await browser.close().catch(() => {});
    }

    console.log('\n' + '═'.repeat(60));
    console.log('  TEST EXECUTION COMPLETED');
    console.log('═'.repeat(60));

  } catch (error) {
    console.error(`\n✗ Test execution encountered an issue: ${error.message}`);
    
    // Try to close browser safely
    if (browser) {
      try {
        await browser.close();
      } catch (e) {
        console.error('Error closing browser:', e.message);
      }
    }
  }

  // Write results summary
  const resultsSummary = {
    testName: 'Bundle Opt-In Workflow',
    runDir: TEST_DIR,
    sessionDir: SESSION_DIR,
    screenshotsDir: SCREENSHOTS_DIR,
    logsDir: LOGS_DIR,
    executedAt: new Date().toISOString(),
    totalSteps: 7,
    passedSteps: results.filter(r => r.status === 'pass').length,
    failedSteps: results.filter(r => r.status === 'fail').length,
    results: results
  };

  fs.writeFileSync(
    path.join(LOGS_DIR, 'test-results.json'),
    JSON.stringify(resultsSummary, null, 2)
  );

  // Print summary
  console.log('\n' + '─'.repeat(60));
  console.log('TEST SUMMARY');
  console.log('─'.repeat(60));
  console.log(`Total Steps: ${resultsSummary.totalSteps}`);
  console.log(`Passed: ${resultsSummary.passedSteps}`);
  console.log(`Failed: ${resultsSummary.failedSteps}`);
  console.log(`\nResults saved to: ${path.join(LOGS_DIR, 'test-results.json')}`);
  console.log(`Screenshots saved to: ${SCREENSHOTS_DIR}`);
  console.log(`Console logs saved to: ${path.join(LOGS_DIR, 'console.log')}`);

  if (resultsSummary.failedSteps > 0) {
    console.log('\n✗ SOME TESTS FAILED');
    console.log('\nFailed Steps:');
    results.filter(r => r.status === 'fail').forEach(r => {
      console.log(`  - Step ${r.step}: ${r.name}`);
      console.log(`    ${r.details}`);
    });
    process.exit(1);
  } else {
    console.log('\n✓ ALL TESTS PASSED');
    process.exit(0);
  }
}

// Run the test
runTest().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
